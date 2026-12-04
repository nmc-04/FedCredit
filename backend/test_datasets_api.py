from __future__ import annotations

from uuid import uuid4

import pytest
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from backend.database import engine
from backend.models import Bank, PDFDocument
from backend.routes.datasets import (
    create_dataset,
    create_dataset_feature,
    create_target_mapping,
    get_dataset,
    list_dataset_features,
    list_datasets,
    list_target_mappings,
)
from backend.schemas import DatasetCreate, DatasetFeatureCreate, TargetMappingCreate


class RollbackSession(Session):
    """Make route commits flush into one outer transaction for rollback tests."""

    def commit(self) -> None:
        self.flush()


@pytest.fixture
def dataset_api_client():
    try:
        connection = engine.connect()
    except SQLAlchemyError as error:
        pytest.skip(f"Configured PostgreSQL database is unavailable: {error}")

    transaction = connection.begin()
    session = RollbackSession(bind=connection)

    try:
        yield session
    finally:
        session.close()
        transaction.rollback()
        connection.close()


def _existing_bank_id(session: Session) -> int:
    bank_id = session.execute(text("SELECT bank_id FROM banks ORDER BY bank_id LIMIT 1")).scalar_one_or_none()
    if bank_id is None:
        pytest.fail("The configured database has no test bank record.")
    return int(bank_id)


def test_dataset_api_complete_workflow_uses_transaction_rollback(dataset_api_client):
    session = dataset_api_client
    bank_id = _existing_bank_id(session)
    dataset_name = f"API_TEST_DATASET_{uuid4().hex[:12]}"

    listed = list_datasets(bank_id=bank_id, db=session)
    assert all(item.bank_id == bank_id for item in listed)

    dataset = create_dataset(
        payload=DatasetCreate(
            bank_id=bank_id,
            dataset_name=dataset_name,
            record_count=12,
            feature_count=2,
            dataset_version="test-1.0",
        ),
        db=session,
    )
    dataset_id = dataset.dataset_id
    assert dataset.dataset_name == dataset_name
    assert dataset.bank_id == bank_id

    retrieved = get_dataset(dataset_id=dataset_id, db=session)
    assert retrieved.dataset_id == dataset_id

    for order, name in enumerate(("age", "annual_income"), start=1):
        feature = create_dataset_feature(
            payload=DatasetFeatureCreate(
                dataset_id=dataset_id,
                feature_name=name,
                data_type="numeric",
                is_selected=True,
                is_target=False,
                feature_order=order,
            ),
            db=session,
        )
        assert feature.dataset_id == dataset_id

    features = list_dataset_features(dataset_id=dataset_id, db=session)
    assert [item.feature_name for item in features] == ["age", "annual_income"]

    mapping = create_target_mapping(
        payload=TargetMappingCreate(
            dataset_id=dataset_id,
            source_column="default_status",
            target_name="default",
            mapping_status="Verified",
        ),
        db=session,
    )
    assert mapping.dataset_id == dataset_id

    mappings = list_target_mappings(dataset_id=dataset_id, db=session)
    assert mappings[0].source_column == "default_status"

    filtered = list_datasets(bank_id=bank_id, db=session)
    assert any(item.dataset_id == dataset_id for item in filtered)

    direct = session.execute(
        text("SELECT dataset_name FROM datasets WHERE dataset_id = :dataset_id"),
        {"dataset_id": dataset_id},
    ).scalar_one()
    assert direct == dataset_name


def test_dataset_api_rejects_invalid_references_and_document_bank_mismatch(dataset_api_client):
    session = dataset_api_client
    bank_id = _existing_bank_id(session)

    from fastapi import HTTPException

    with pytest.raises(HTTPException) as invalid_bank:
        create_dataset(payload=DatasetCreate(bank_id=999999999, dataset_name="API_TEST_INVALID_BANK"), db=session)
    assert invalid_bank.value.status_code == 404
    assert invalid_bank.value.detail == "Bank not found."

    with pytest.raises(HTTPException) as invalid_document:
        create_dataset(payload=DatasetCreate(bank_id=bank_id, document_id=999999999, dataset_name="API_TEST_INVALID_DOCUMENT"), db=session)
    assert invalid_document.value.status_code == 404
    assert invalid_document.value.detail == "PDF document not found."

    temporary_bank = Bank(
        bank_name=f"API Test Bank {uuid4().hex[:8]}",
        bank_code=f"API{uuid4().hex[:8].upper()}",
        status="Test",
    )
    session.add(temporary_bank)
    session.flush()
    temporary_document = PDFDocument(
        bank_id=temporary_bank.bank_id,
        file_name="api-test.pdf",
        file_path="api-test.pdf",
        processing_status="Test",
    )
    session.add(temporary_document)
    session.flush()

    with pytest.raises(HTTPException) as mismatched_document:
        create_dataset(
            payload=DatasetCreate(
                bank_id=bank_id,
                document_id=temporary_document.document_id,
                dataset_name="API_TEST_MISMATCHED_DOCUMENT",
            ),
            db=session,
        )
    assert mismatched_document.value.status_code == 400
    assert mismatched_document.value.detail == "The PDF document does not belong to the specified bank."

    with pytest.raises(HTTPException) as invalid_dataset:
        get_dataset(dataset_id=999999999, db=session)
    assert invalid_dataset.value.status_code == 404
    assert invalid_dataset.value.detail == "Dataset not found."

    with pytest.raises(HTTPException) as invalid_feature:
        create_dataset_feature(payload=DatasetFeatureCreate(dataset_id=999999999, feature_name="should_fail"), db=session)
    assert invalid_feature.value.status_code == 404
    assert invalid_feature.value.detail == "Dataset not found."

    with pytest.raises(HTTPException) as invalid_mapping:
        create_target_mapping(payload=TargetMappingCreate(dataset_id=999999999, source_column="target", target_name="default"), db=session)
    assert invalid_mapping.value.status_code == 404
    assert invalid_mapping.value.detail == "Dataset not found."


def test_expected_routers_and_existing_core_routes_are_registered():
    from backend.service import app

    paths = set(app.openapi()["paths"])
    expected = {
        "/api/audit/parameters",
        "/api/audit/runs",
        "/api/datasets/",
        "/api/datasets/{dataset_id}",
        "/api/datasets/features",
        "/api/datasets/{dataset_id}/features",
        "/api/datasets/target-mappings",
        "/api/datasets/{dataset_id}/target-mappings",
        "/health",
        "/api/v1/dataset-compatibility",
        "/api/v1/preprocessing/status",
        "/api/v1/training/registry",
    }
    assert expected.issubset(paths)
    assert len(paths) == len(app.openapi()["paths"])

