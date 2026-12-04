"""FastAPI service for Phase 2 preprocessing and Phase 3 local training."""

from __future__ import annotations

import json
import threading
import time
import uuid
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Any

from fastapi import BackgroundTasks, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from data_preparation.compatibility import build_compatibility_matrix
from data_preparation.imbalance_strategies import StrategyError, get_strategy, strategy_registry
from data_preparation.on_demand import PREPROCESSING_VERSION, preprocess_bank, utc_now
from data_preparation.preprocess import PreparationError
from data_preparation.model_registry import ModelRegistryError, registry_as_dict, resolve_model, validate_parameters
from data_preparation.training import TrainingError, dependency_status, train_bank_model, verify_persisted_training_result


ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "data_preparation"
PHASE1_MANIFEST = DATA_DIR / "output" / "manifest.json"
PROFILES = DATA_DIR / "loan_profiles.json"
JOBS_DIR = DATA_DIR / "jobs"
TRAINING_JOBS_DIR = DATA_DIR / "training_jobs"

app = FastAPI(title="Federated Credit Risk Local Training API", version="3.0.0")

try:
    from .routes.pdf_audit import router as pdf_audit_router
    from .routes.datasets import router as datasets_router
except ImportError:  # Supports launching from the backend directory as well.
    from routes.pdf_audit import router as pdf_audit_router
    from routes.datasets import router as datasets_router

app.include_router(pdf_audit_router)
app.include_router(datasets_router)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


def _read_json(path: Path) -> dict[str, Any]:
    if not path.exists():
        raise HTTPException(status_code=404, detail=f"Required artifact is missing: {path.name}")
    return json.loads(path.read_text(encoding="utf-8"))


def _manifest() -> dict[str, Any]:
    return _read_json(PHASE1_MANIFEST)


def _bank(bank_id: str) -> dict[str, Any]:
    match = next((item for item in _manifest().get("clients", []) if item.get("client_id") == bank_id), None)
    if match is None:
        raise HTTPException(status_code=404, detail="Bank is not present in the trusted Phase 1 manifest.")
    return match


def _role_scope(role: str | None, bank_id: str | None) -> str | None:
    normalized = (role or "admin").lower()
    if normalized == "admin":
        return None
    if normalized != "bank" or not bank_id:
        raise HTTPException(status_code=403, detail="A bank request requires X-Role: bank and X-Bank-Id.")
    _bank(bank_id)
    return bank_id


def _authorized_bank(requested_bank_id: str, role: str | None, header_bank_id: str | None) -> dict[str, Any]:
    scope = _role_scope(role, header_bank_id)
    if scope is not None and scope != requested_bank_id:
        raise HTTPException(status_code=403, detail="A bank can access only its own preprocessing job.")
    return _bank(requested_bank_id)


class PreprocessingRequest(BaseModel):
    dataset_id: str = Field(min_length=1)
    profile: str | None = None


class TrainingRequest(BaseModel):
    dataset_id: str = Field(min_length=1)
    profile: str | None = None
    hyperparameters: dict[str, Any] | None = None


class JobStore:
    def __init__(self, directory: Path):
        self.directory = directory
        self.directory.mkdir(parents=True, exist_ok=True)
        self.lock = threading.RLock()
        for path in self.directory.glob("*.json"):
            try:
                item = json.loads(path.read_text(encoding="utf-8"))
                if item.get("status") in {"queued", "running"}:
                    item.update(status="interrupted", stage="interrupted", completed_at=utc_now(), error="The API process restarted before this job reached a terminal state. Retry the job.")
                    self._write(item)
            except (OSError, json.JSONDecodeError):
                continue

    def _path(self, job_id: str) -> Path:
        if not job_id or Path(job_id).name != job_id or not job_id.replace("-", "").isalnum():
            raise HTTPException(status_code=400, detail="Invalid job identifier.")
        return self.directory / f"{job_id}.json"

    def _write(self, item: dict[str, Any]) -> None:
        path = self._path(item["job_id"])
        temp = path.with_suffix(".tmp")
        temp.write_text(json.dumps(item, indent=2, sort_keys=True) + "\n", encoding="utf-8")
        for attempt in range(5):
            try:
                temp.replace(path)
                break
            except PermissionError:
                if attempt == 4:
                    raise
                time.sleep(0.05 * (attempt + 1))

    def create(self, bank_id: str, dataset_id: str, profile: str | None) -> dict[str, Any]:
        with self.lock:
            for path in self.directory.glob("*.json"):
                try:
                    item = json.loads(path.read_text(encoding="utf-8"))
                except json.JSONDecodeError:
                    continue
                if item.get("bank_id") == bank_id and item.get("dataset_id") == dataset_id and item.get("profile") == profile and item.get("status") in {"queued", "running"}:
                    raise HTTPException(status_code=409, detail={"message": "An identical preprocessing job is already running.", "job_id": item["job_id"]})
            job = {"job_id": str(uuid.uuid4()), "bank_id": bank_id, "dataset_id": dataset_id, "profile": profile, "status": "queued", "stage": "queued", "progress_percent": None, "preprocessing_version": PREPROCESSING_VERSION, "created_at": utc_now(), "started_at": None, "completed_at": None, "error": None, "report_available": False}
            self._write(job)
            return job

    def create_training(self, bank_id: str, dataset_id: str, profile: str | None, model: dict[str, Any], phase2_run_id: str) -> dict[str, Any]:
        with self.lock:
            for path in self.directory.glob("*.json"):
                try:
                    item = json.loads(path.read_text(encoding="utf-8"))
                except json.JSONDecodeError:
                    continue
                if item.get("bank_id") == bank_id and item.get("dataset_id") == dataset_id and item.get("profile") == profile and item.get("status") in {"queued", "running"}:
                    raise HTTPException(status_code=409, detail={"message": "An identical local training job is already running.", "job_id": item["job_id"]})
            job = {
                "job_id": str(uuid.uuid4()), "bank_id": bank_id, "dataset_id": dataset_id, "profile": profile,
                "model": model, "phase2_run_id": phase2_run_id, "status": "queued", "stage": "queued",
                "progress_percent": None, "created_at": utc_now(), "started_at": None, "completed_at": None,
                "error": None, "report_available": False, "artifact_verified": False,
            }
            self._write(job)
            return job

    def get(self, job_id: str) -> dict[str, Any]:
        path = self._path(job_id)
        if not path.exists():
            raise HTTPException(status_code=404, detail="Preprocessing job not found.")
        return json.loads(path.read_text(encoding="utf-8"))

    def update(self, job_id: str, **changes: Any) -> dict[str, Any]:
        with self.lock:
            item = self.get(job_id)
            item.update(changes)
            self._write(item)
            return item


JOBS = JobStore(JOBS_DIR)
TRAINING_JOBS = JobStore(TRAINING_JOBS_DIR)
EXECUTOR = ThreadPoolExecutor(max_workers=2, thread_name_prefix="phase2-preprocess")


def _run_job(job_id: str) -> None:
    item = JOBS.update(job_id, status="running", stage="starting", started_at=utc_now(), error=None)

    def update(stage: str, progress: str | None = None) -> None:
        JOBS.update(job_id, stage=stage, progress_percent=None, status="running")

    try:
        report = preprocess_bank(ROOT, item["bank_id"], item["dataset_id"], item.get("profile"), item["job_id"], update=update)
        JOBS.update(job_id, status="completed", stage="completed", progress_percent=100, completed_at=utc_now(), report_available=True, report=report)
    except (PreparationError, StrategyError, OSError, ValueError) as error:
        JOBS.update(job_id, status="failed", stage="failed", completed_at=utc_now(), error=str(error), report_available=False)


def _run_training_job(job_id: str) -> None:
    item = TRAINING_JOBS.update(job_id, status="running", stage="starting", started_at=utc_now(), error=None)

    def update(stage: str) -> None:
        TRAINING_JOBS.update(job_id, stage=stage, progress_percent=None, status="running")

    try:
        report = train_bank_model(ROOT, item["bank_id"], item["dataset_id"], job_id, item["model"].get("parameters"), update=update)
        TRAINING_JOBS.update(job_id, status="completed", stage="completed", progress_percent=100, completed_at=utc_now(), report_available=True, artifact_verified=True, report=report)
    except (TrainingError, ModelRegistryError, OSError, ValueError) as error:
        TRAINING_JOBS.update(job_id, status="failed", stage="failed", completed_at=utc_now(), error=str(error), report_available=False, artifact_verified=False)


@app.get("/health")
def health() -> dict[str, Any]:
    dependencies = {dataset_id: dependency_status(dataset_id) for dataset_id in ("german", "taiwan", "home_credit", "lending_club")}
    return {"status": "ok", "service": "phase2-preprocessing-and-phase3-training", "model_training": True, "preprocessing_version": PREPROCESSING_VERSION, "training_dependencies": dependencies}


@app.get("/api/v1/phase1/manifest")
def phase1_manifest() -> dict[str, Any]:
    return _manifest()


@app.get("/api/v1/loan-profiles")
def loan_profiles() -> dict[str, Any]:
    return _read_json(PROFILES)


@app.get("/api/v1/imbalance-strategies")
def imbalance_strategies() -> dict[str, Any]:
    return {"strategies": strategy_registry()}


@app.get("/api/v1/dataset-compatibility")
def dataset_compatibility() -> dict[str, Any]:
    phase1 = _manifest()
    matrices = {}
    for source_key, source_info in phase1.get("source_datasets", {}).items():
        source_path = ROOT.parent / Path(source_info["path"])
        if not source_path.exists():
            raise HTTPException(status_code=404, detail=f"Configured source dataset is missing: {source_key}")
        matrix = build_compatibility_matrix(source_path, PROFILES, max_rows=1000)
        matrix.update({"source_row_count": source_info.get("source_rows", matrix["source_row_count"]), "source_row_count_is_sampled": False, "source_key": source_key})
        matrices[source_key] = matrix
    first = next(iter(matrices.values()), {"loan_types": [], "status_definitions": {}})
    return {"datasets": matrices, "loan_types": first["loan_types"], "status_definitions": first["status_definitions"]}


@app.get("/api/v1/preprocessing/status")
def preprocessing_status() -> dict[str, Any]:
    jobs = []
    for path in sorted(JOBS_DIR.glob("*.json")):
        try:
            jobs.append(json.loads(path.read_text(encoding="utf-8")))
        except json.JSONDecodeError:
            continue
    return {"status": "available", "preprocessing_version": PREPROCESSING_VERSION, "model_training_performed": False, "jobs": jobs}


def _validate_start(request: PreprocessingRequest, role: str | None, header_bank_id: str | None) -> tuple[str, dict[str, Any]]:
    scope = _role_scope(role, header_bank_id)
    if scope is None:
        raise HTTPException(status_code=400, detail="Admin must specify a target bank through an authorized admin workflow; bank users start only their assigned job.")
    client = _authorized_bank(scope, "bank", scope)
    if client.get("source_key") != request.dataset_id:
        raise HTTPException(status_code=403, detail="This dataset is not assigned to the authenticated bank.")
    if request.profile and request.profile != client.get("profile"):
        raise HTTPException(status_code=403, detail="This preprocessing profile is not assigned to the authenticated bank.")
    try:
        get_strategy(request.dataset_id)
    except StrategyError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
    return scope, client


@app.post("/api/v1/preprocessing/jobs", status_code=202)
def start_preprocessing(request: PreprocessingRequest, background: BackgroundTasks, x_role: str | None = Header(default=None, alias="X-Role"), x_bank_id: str | None = Header(default=None, alias="X-Bank-Id")) -> dict[str, Any]:
    scope, client = _validate_start(request, x_role, x_bank_id)
    job = JOBS.create(scope, request.dataset_id, request.profile or client.get("profile"))
    EXECUTOR.submit(_run_job, job["job_id"])
    return job


@app.post("/api/v1/preprocessing/run", status_code=202)
def run_preprocessing(request: PreprocessingRequest, background: BackgroundTasks, x_role: str | None = Header(default=None, alias="X-Role"), x_bank_id: str | None = Header(default=None, alias="X-Bank-Id")) -> dict[str, Any]:
    return start_preprocessing(request, background, x_role, x_bank_id)


@app.get("/api/v1/preprocessing/jobs/{job_id}")
def preprocessing_job(job_id: str, x_role: str | None = Header(default=None, alias="X-Role"), x_bank_id: str | None = Header(default=None, alias="X-Bank-Id")) -> dict[str, Any]:
    job = JOBS.get(job_id)
    _authorized_bank(job["bank_id"], x_role, x_bank_id)
    return job


@app.get("/api/v1/preprocessing/latest/{bank_id}")
def latest_preprocessing(bank_id: str, x_role: str | None = Header(default=None, alias="X-Role"), x_bank_id: str | None = Header(default=None, alias="X-Bank-Id")) -> dict[str, Any]:
    _authorized_bank(bank_id, x_role, x_bank_id)
    latest_path = DATA_DIR / "preprocessed" / "latest" / f"{bank_id}.json"
    if not latest_path.exists():
        return {"status": "not_run", "bank_id": bank_id, "phase3_ready": False, "report_available": False, "preprocessing_version": PREPROCESSING_VERSION}
    return json.loads(latest_path.read_text(encoding="utf-8")).get("report", {})


@app.get("/api/v1/preprocessing/banks")
def preprocessing_banks(x_role: str | None = Header(default=None, alias="X-Role"), x_bank_id: str | None = Header(default=None, alias="X-Bank-Id")) -> dict[str, Any]:
    scope = _role_scope(x_role, x_bank_id)
    bank_ids = [scope] if scope else [item["client_id"] for item in _manifest().get("clients", [])]
    summaries = []
    for bank_id in bank_ids:
        latest_path = DATA_DIR / "preprocessed" / "latest" / f"{bank_id}.json"
        if latest_path.exists():
            summaries.append(json.loads(latest_path.read_text(encoding="utf-8")).get("report", {}))
        else:
            client = _bank(bank_id)
            summaries.append({"bank_id": bank_id, "dataset_id": client.get("source_key"), "status": "not_run", "phase3_ready": False, "report_available": False, "imbalance_strategy": {"configured": get_strategy(client.get("source_key")).as_dict()}})
    return {"status": "available", "scope": scope or "all", "banks": summaries, "model_training_performed": False}


@app.get("/api/v1/preprocessing/banks/{bank_id}")
def preprocessing_bank(bank_id: str, x_role: str | None = Header(default=None, alias="X-Role"), x_bank_id: str | None = Header(default=None, alias="X-Bank-Id")) -> dict[str, Any]:
    _authorized_bank(bank_id, x_role, x_bank_id)
    return latest_preprocessing(bank_id, "admin", None)


def _latest_phase2(bank_id: str) -> dict[str, Any]:
    latest_path = DATA_DIR / "preprocessed" / "latest" / f"{bank_id}.json"
    if not latest_path.exists():
        raise HTTPException(status_code=422, detail="Run the bank-local Phase 2 preprocessing job before local training.")
    return json.loads(latest_path.read_text(encoding="utf-8"))


def _validate_training_start(request: TrainingRequest, role: str | None, header_bank_id: str | None) -> tuple[str, dict[str, Any], dict[str, Any], dict[str, Any]]:
    scope = _role_scope(role, header_bank_id)
    if scope is None:
        raise HTTPException(status_code=400, detail="Admin must specify a target bank through an authorized bank workflow; bank users start only their assigned job.")
    client = _authorized_bank(scope, "bank", scope)
    if client.get("source_key") != request.dataset_id:
        raise HTTPException(status_code=403, detail="This dataset is not assigned to the authenticated bank.")
    if request.profile and request.profile != client.get("profile"):
        raise HTTPException(status_code=403, detail="This training profile is not assigned to the authenticated bank.")
    try:
        spec = resolve_model(request.dataset_id)
        parameters = validate_parameters(spec, request.hyperparameters)
    except ModelRegistryError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
    dependency = spec.dependency()
    if not dependency["available"]:
        raise HTTPException(status_code=422, detail=dependency["error"])
    phase2 = _latest_phase2(scope)
    report = phase2.get("report") or {}
    if report.get("status") != "completed" or report.get("phase3_ready") is not True:
        raise HTTPException(status_code=422, detail="The latest Phase 2 run is not complete and Phase 3-ready.")
    return scope, client, {"spec": spec.as_dict(), "parameters": parameters}, report


@app.get("/api/v1/training/registry")
def training_registry() -> dict[str, Any]:
    return {"status": "available", "models": registry_as_dict(), "privacy_or_aggregation": "not_implemented_in_phase3"}


@app.get("/api/v1/training/dependencies")
def training_dependencies() -> dict[str, Any]:
    return {"status": "available", "dependencies": {dataset_id: dependency_status(dataset_id) for dataset_id in ("german", "taiwan", "home_credit", "lending_club")}}


@app.get("/api/v1/training/configuration/{dataset_id}")
def training_configuration(dataset_id: str) -> dict[str, Any]:
    try:
        spec = resolve_model(dataset_id)
    except ModelRegistryError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    return {"status": "available", "configuration": spec.as_dict()}


@app.post("/api/v1/training/jobs", status_code=202)
def start_training(request: TrainingRequest, background: BackgroundTasks, x_role: str | None = Header(default=None, alias="X-Role"), x_bank_id: str | None = Header(default=None, alias="X-Bank-Id")) -> dict[str, Any]:
    scope, client, model, phase2_report = _validate_training_start(request, x_role, x_bank_id)
    job = TRAINING_JOBS.create_training(scope, request.dataset_id, request.profile or client.get("profile"), model, phase2_report["run_id"])
    EXECUTOR.submit(_run_training_job, job["job_id"])
    return job


@app.post("/api/v1/training/run", status_code=202)
def run_training(request: TrainingRequest, background: BackgroundTasks, x_role: str | None = Header(default=None, alias="X-Role"), x_bank_id: str | None = Header(default=None, alias="X-Bank-Id")) -> dict[str, Any]:
    return start_training(request, background, x_role, x_bank_id)


@app.get("/api/v1/training/jobs")
def training_jobs(x_role: str | None = Header(default=None, alias="X-Role"), x_bank_id: str | None = Header(default=None, alias="X-Bank-Id")) -> dict[str, Any]:
    scope = _role_scope(x_role, x_bank_id)
    jobs = []
    for path in sorted(TRAINING_JOBS_DIR.glob("*.json")):
        try:
            item = json.loads(path.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            continue
        if scope is None or item.get("bank_id") == scope:
            jobs.append(item)
    return {"status": "available", "scope": scope or "all", "jobs": jobs}


@app.get("/api/v1/training/jobs/{job_id}")
def training_job(job_id: str, x_role: str | None = Header(default=None, alias="X-Role"), x_bank_id: str | None = Header(default=None, alias="X-Bank-Id")) -> dict[str, Any]:
    job = TRAINING_JOBS.get(job_id)
    _authorized_bank(job["bank_id"], x_role, x_bank_id)
    return job


@app.get("/api/v1/training/latest/{bank_id}")
def latest_training(bank_id: str, x_role: str | None = Header(default=None, alias="X-Role"), x_bank_id: str | None = Header(default=None, alias="X-Bank-Id")) -> dict[str, Any]:
    client = _authorized_bank(bank_id, x_role, x_bank_id)
    latest_path = DATA_DIR / "models" / "latest" / f"{bank_id}.json"
    if not latest_path.exists():
        return {"status": "not_run", "bank_id": bank_id, "report_available": False, "artifact_verified": False}
    pointer = json.loads(latest_path.read_text(encoding="utf-8"))
    job, report, error = verify_persisted_training_result(ROOT, bank_id, client["source_key"], pointer)
    if error:
        response = {
            "status": "unverified",
            "bank_id": bank_id,
            "dataset_id": pointer.get("dataset_id"),
            "job_id": pointer.get("job_id"),
            "report_available": False,
            "artifact_verified": False,
            "error": error,
        }
        if job and job.get("bank_id") == bank_id and job.get("dataset_id") == client["source_key"]:
            response["job"] = job
        return response
    return {
        **pointer,
        "status": "completed",
        "report_available": True,
        "artifact_verified": True,
        "job": job,
        "report": report,
    }


@app.get("/api/v1/training/reports/{job_id}")
def training_report(job_id: str, x_role: str | None = Header(default=None, alias="X-Role"), x_bank_id: str | None = Header(default=None, alias="X-Bank-Id")) -> dict[str, Any]:
    job = TRAINING_JOBS.get(job_id)
    _authorized_bank(job["bank_id"], x_role, x_bank_id)
    if not job.get("report_available"):
        raise HTTPException(status_code=404, detail="Training report is not available for this job.")
    return job.get("report", {})


@app.get("/api/v1/training/artifacts/{bank_id}")
def training_artifacts(bank_id: str, x_role: str | None = Header(default=None, alias="X-Role"), x_bank_id: str | None = Header(default=None, alias="X-Bank-Id")) -> dict[str, Any]:
    _authorized_bank(bank_id, x_role, x_bank_id)
    artifacts = []
    for path in sorted((DATA_DIR / "models" / "runs").glob(f"*/{bank_id}/report.json")):
        try:
            report = json.loads(path.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            continue
        artifacts.append({"job_id": report.get("job_id"), "dataset_id": report.get("dataset_id"), "model": report.get("model"), "artifact": report.get("artifact"), "phase2_run_id": report.get("phase2_run_id"), "status": report.get("status")})
    return {"status": "available", "bank_id": bank_id, "artifacts": artifacts}
