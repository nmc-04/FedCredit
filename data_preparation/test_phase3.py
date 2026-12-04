"""Focused Phase 3 tests that do not mutate benchmark artifacts."""

from __future__ import annotations

import importlib.util
import json
import tempfile
import unittest
from pathlib import Path

import joblib
import numpy as np
from sklearn.datasets import make_classification

from data_preparation.model_registry import ModelRegistryError, registry_as_dict, resolve_model, validate_parameters
from data_preparation.training import TrainingError, _evaluate, _load_estimator, dependency_status, train_bank_model, verify_persisted_training_result


ROOT = Path(__file__).resolve().parents[1]


class ProbabilityModel:
    def predict(self, X):
        return (X[:, 0] >= 0.5).astype(int)

    def predict_proba(self, X):
        positive = np.clip(X[:, 0], 0.01, 0.99)
        return np.column_stack([1 - positive, positive])


class Phase3RegistryTests(unittest.TestCase):
    def test_required_dataset_mapping_is_canonical(self):
        mapping = {item["dataset_id"]: item["implementation_class"] for item in registry_as_dict()}
        self.assertEqual(mapping["german"], "lightgbm.LGBMClassifier")
        self.assertEqual(mapping["taiwan"], "lightgbm.LGBMClassifier")
        self.assertEqual(mapping["home_credit"], "lightgbm.LGBMClassifier")
        self.assertEqual(mapping["lending_club"], "xgboost.XGBClassifier")

    def test_aliases_resolve_without_changing_the_required_model(self):
        self.assertEqual(resolve_model("german_credit").model_key, "lightgbm")
        self.assertEqual(resolve_model("lendingclub").model_key, "xgboost")

    def test_unsupported_hyperparameter_is_rejected(self):
        with self.assertRaises(ModelRegistryError):
            validate_parameters(resolve_model("home_credit"), {"classifier": "random_forest"})

    def test_dependency_status_is_explicit(self):
        status = dependency_status("home_credit")
        self.assertIn("ready", status)
        self.assertEqual(status["model"]["implementation_class"], "lightgbm.LGBMClassifier")


class Phase3MetricTests(unittest.TestCase):
    def test_metrics_are_calculated_from_predictions(self):
        X = np.array([[0.9], [0.8], [0.2], [0.1]], dtype=float)
        y = np.array([1, 1, 0, 0])
        metrics = _evaluate(ProbabilityModel(), X, y)
        self.assertEqual(metrics["prediction_rows"], 4)
        self.assertEqual(metrics["confusion_matrix"], [[2, 0], [0, 2]])
        self.assertEqual(metrics["accuracy"], 1.0)
        self.assertEqual(metrics["f1"], 1.0)
        self.assertIsNotNone(metrics["roc_auc"])
        self.assertIsNotNone(metrics["pr_auc"])


class Phase3EstimatorArtifactTests(unittest.TestCase):
    def test_lending_club_xgboost_fit_save_reload_predictions(self):
        if importlib.util.find_spec("xgboost") is None:
            self.skipTest("XGBoost is not installed in this environment.")
        import xgboost

        self.assertEqual(xgboost.__version__, "2.1.4")
        spec = resolve_model("lending_club")
        parameters = validate_parameters(spec, None)
        X, y = make_classification(
            n_samples=160,
            n_features=8,
            n_informative=4,
            n_redundant=1,
            weights=[0.7, 0.3],
            random_state=42,
        )
        model = _load_estimator(spec, parameters)
        model.fit(X, y)
        predictions = model.predict(X)
        probabilities = model.predict_proba(X)

        with tempfile.TemporaryDirectory(dir=ROOT, ignore_cleanup_errors=True) as directory:
            artifact = Path(directory) / "model.joblib"
            joblib.dump(model, artifact)
            restored = joblib.load(artifact)
            self.assertTrue(np.array_equal(predictions, restored.predict(X)))
            self.assertTrue(np.allclose(probabilities, restored.predict_proba(X)))

    def test_missing_phase2_pointer_is_rejected(self):
        with tempfile.TemporaryDirectory(dir=ROOT, ignore_cleanup_errors=True) as directory:
            root = Path(directory)
            manifest_dir = root / "data_preparation" / "output"
            manifest_dir.mkdir(parents=True)
            (manifest_dir / "manifest.json").write_text(json.dumps({
                "clients": [{"client_id": "bank-2", "source_key": "taiwan"}],
            }), encoding="utf-8")
            with self.assertRaisesRegex(TrainingError, "Required artifact is missing"):
                train_bank_model(root, "bank-2", "taiwan", "missing-phase2-pointer")


class Phase3ExecutionGuardTests(unittest.TestCase):
    def test_missing_required_dependency_does_not_fallback(self):
        if importlib.util.find_spec("lightgbm") is not None:
            self.skipTest("LightGBM is installed in this environment; this guard is for the unavailable-dependency path.")
        with self.assertRaises(TrainingError):
            train_bank_model(ROOT, "bank-4", "home_credit", "phase3-missing-dependency-test")

    def test_registry_does_not_create_model_artifacts_by_itself(self):
        model_root = ROOT / "data_preparation" / "models"
        before = sorted(str(path.relative_to(model_root)) for path in model_root.rglob("*") if path.is_file()) if model_root.exists() else []
        self.assertTrue(resolve_model("home_credit").model_key)
        after = sorted(str(path.relative_to(model_root)) for path in model_root.rglob("*") if path.is_file()) if model_root.exists() else []
        self.assertEqual(before, after)


class Phase3JobStoreTests(unittest.TestCase):
    def test_training_job_status_transitions_persist(self):
        from backend.service import JobStore

        with tempfile.TemporaryDirectory(dir=ROOT, ignore_cleanup_errors=True) as directory:
            store = JobStore(Path(directory))
            created = store.create_training("bank-2", "taiwan", "taiwan_label_skew", {"parameters": {}}, "phase2-run")
            self.assertEqual(created["status"], "queued")
            running = store.update(created["job_id"], status="running", stage="fitting_model")
            self.assertEqual(running["status"], "running")
            failed = store.update(created["job_id"], status="failed", stage="failed", error="synthetic test failure")
            self.assertEqual(failed["status"], "failed")
            self.assertEqual(store.get(created["job_id"])["error"], "synthetic test failure")


class Phase3StatusVerificationTests(unittest.TestCase):
    def _fixture(self, root: Path, *, bank_id="bank-3", dataset_id="taiwan", status="completed", artifact_verified=True, artifact_contents=b"model"):
        run_id = "job-3"
        artifact_path = root / "data_preparation" / "models" / "runs" / run_id / bank_id / "model.joblib"
        artifact_path.parent.mkdir(parents=True, exist_ok=True)
        artifact_path.write_bytes(artifact_contents)
        import hashlib

        report = {
            "job_id": run_id,
            "status": "completed",
            "bank_id": bank_id,
            "dataset_id": dataset_id,
            "model": {"implementation_class": "lightgbm.LGBMClassifier"},
            "artifact": {
                "path": str(artifact_path.relative_to(root)).replace("/", "\\"),
                "size_bytes": artifact_path.stat().st_size,
                "sha256": hashlib.sha256(artifact_contents).hexdigest(),
                "verified": artifact_verified,
            },
        }
        job = {
            "job_id": run_id,
            "bank_id": bank_id,
            "dataset_id": dataset_id,
            "status": status,
            "stage": "completed" if status == "completed" else "failed",
            "report_available": status == "completed",
            "artifact_verified": artifact_verified if status == "completed" else False,
            "report": report if status == "completed" else None,
        }
        jobs = root / "data_preparation" / "training_jobs"
        jobs.mkdir(parents=True, exist_ok=True)
        (jobs / f"{run_id}.json").write_text(json.dumps(job), encoding="utf-8")
        pointer = {"job_id": run_id, "bank_id": bank_id, "dataset_id": dataset_id, "report": report}
        return pointer

    def test_phase2_ready_report_without_job_is_not_training_completion(self):
        with tempfile.TemporaryDirectory(dir=ROOT, ignore_cleanup_errors=True) as directory:
            root = Path(directory)
            pointer = {"job_id": "phase2-only", "bank_id": "bank-3", "dataset_id": "taiwan", "report": {"status": "completed", "phase3_ready": True}}
            job, report, error = verify_persisted_training_result(root, "bank-3", "taiwan", pointer)
            self.assertIsNone(job)
            self.assertIsNone(report)
            self.assertIn("no persisted training job", error)

    def test_bank_cannot_display_another_banks_result(self):
        with tempfile.TemporaryDirectory(dir=ROOT, ignore_cleanup_errors=True) as directory:
            root = Path(directory)
            pointer = self._fixture(root, bank_id="bank-2", dataset_id="taiwan")
            job, report, error = verify_persisted_training_result(root, "bank-3", "taiwan", pointer)
            self.assertIsNone(job)
            self.assertIsNone(report)
            self.assertIn("different bank", error)

    def test_old_or_mismatched_job_cannot_become_current_success(self):
        with tempfile.TemporaryDirectory(dir=ROOT, ignore_cleanup_errors=True) as directory:
            root = Path(directory)
            pointer = self._fixture(root)
            pointer["report"]["job_id"] = "new-job"
            job, report, error = verify_persisted_training_result(root, "bank-3", "taiwan", pointer)
            self.assertIsNotNone(job)
            self.assertIsNone(report)
            self.assertIn("not bound", error)

    def test_failed_job_cannot_be_completed(self):
        with tempfile.TemporaryDirectory(dir=ROOT, ignore_cleanup_errors=True) as directory:
            root = Path(directory)
            pointer = self._fixture(root, status="failed")
            job, report, error = verify_persisted_training_result(root, "bank-3", "taiwan", pointer)
            self.assertIsNotNone(job)
            self.assertIsNone(report)
            self.assertIn("not completed", error)

    def test_completed_requires_verified_existing_matching_artifact(self):
        with tempfile.TemporaryDirectory(dir=ROOT, ignore_cleanup_errors=True) as directory:
            root = Path(directory)
            pointer = self._fixture(root, artifact_contents=b"model")
            artifact = root / "data_preparation" / "models" / "runs" / "job-3" / "bank-3" / "model.joblib"
            artifact.write_bytes(b"tampered")
            job, report, error = verify_persisted_training_result(root, "bank-3", "taiwan", pointer)
            self.assertIsNotNone(job)
            self.assertIsNone(report)
            self.assertIn("size does not match", error)

    def test_completed_verified_result_is_accepted(self):
        with tempfile.TemporaryDirectory(dir=ROOT, ignore_cleanup_errors=True) as directory:
            root = Path(directory)
            pointer = self._fixture(root)
            job, report, error = verify_persisted_training_result(root, "bank-3", "taiwan", pointer)
            self.assertEqual(job["job_id"], "job-3")
            self.assertEqual(report["job_id"], "job-3")
            self.assertIsNone(error)

    def test_bank5_training_api_exposes_verified_smote_model(self):
        from backend.service import latest_training

        result = latest_training("bank-5", "bank", "bank-5")
        self.assertEqual(result["status"], "completed")
        self.assertTrue(result["report_available"])
        self.assertTrue(result["artifact_verified"])
        self.assertEqual(result["report"]["model"]["implementation_class"], "xgboost.XGBClassifier")
        self.assertEqual(result["report"]["model_comparison"]["persisted_model"], "smote")
        self.assertIn(result["report"]["model_comparison"]["validation_preferred_model"], {"baseline", "smote"})
        self.assertTrue(result["report"]["training"]["holdout_evaluation_performed"])


if __name__ == "__main__":
    unittest.main()
