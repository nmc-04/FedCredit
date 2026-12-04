"""Dataset, feature, and target-mapping API routes."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

try:
    from ..database import get_db
    from ..models import Bank, PDFDocument, Dataset, DatasetFeature, TargetMapping
    from ..schemas import (
        DatasetCreate,
        DatasetResponse,
        DatasetFeatureCreate,
        DatasetFeatureResponse,
        TargetMappingCreate,
        TargetMappingResponse,
    )
except ImportError:  # Supports legacy direct-module imports.
    from database import get_db
    from models import Bank, PDFDocument, Dataset, DatasetFeature, TargetMapping
    from schemas import (
        DatasetCreate,
        DatasetResponse,
        DatasetFeatureCreate,
        DatasetFeatureResponse,
        TargetMappingCreate,
        TargetMappingResponse,
    )

router = APIRouter(prefix="/api/datasets", tags=["Datasets"])


@router.post("/", response_model=DatasetResponse, status_code=status.HTTP_201_CREATED)
def create_dataset(payload: DatasetCreate, db: Session = Depends(get_db)):
    """Create a dataset record for an existing bank."""
    bank = db.query(Bank).filter(Bank.bank_id == payload.bank_id).first()
    if bank is None:
        raise HTTPException(status_code=404, detail="Bank not found.")

    if payload.document_id is not None:
        document = (
            db.query(PDFDocument)
            .filter(PDFDocument.document_id == payload.document_id)
            .first()
        )
        if document is None:
            raise HTTPException(status_code=404, detail="PDF document not found.")
        if document.bank_id != payload.bank_id:
            raise HTTPException(
                status_code=400,
                detail="The PDF document does not belong to the specified bank.",
            )

    dataset = Dataset(**payload.model_dump())
    db.add(dataset)
    try:
        db.commit()
        db.refresh(dataset)
    except Exception:
        db.rollback()
        raise
    return dataset


@router.get("/", response_model=list[DatasetResponse])
def list_datasets(
    bank_id: int | None = None,
    db: Session = Depends(get_db),
):
    """List datasets, optionally filtered by bank."""
    query = db.query(Dataset)
    if bank_id is not None:
        query = query.filter(Dataset.bank_id == bank_id)
    return query.order_by(Dataset.dataset_id.desc()).all()


@router.get("/{dataset_id}", response_model=DatasetResponse)
def get_dataset(dataset_id: int, db: Session = Depends(get_db)):
    """Get one dataset by its ID."""
    dataset = (
        db.query(Dataset)
        .filter(Dataset.dataset_id == dataset_id)
        .first()
    )
    if dataset is None:
        raise HTTPException(status_code=404, detail="Dataset not found.")
    return dataset


@router.post(
    "/features",
    response_model=DatasetFeatureResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_dataset_feature(
    payload: DatasetFeatureCreate,
    db: Session = Depends(get_db),
):
    """Add a feature to a dataset."""
    dataset = (
        db.query(Dataset)
        .filter(Dataset.dataset_id == payload.dataset_id)
        .first()
    )
    if dataset is None:
        raise HTTPException(status_code=404, detail="Dataset not found.")

    feature = DatasetFeature(**payload.model_dump())
    db.add(feature)
    try:
        db.commit()
        db.refresh(feature)
    except Exception:
        db.rollback()
        raise
    return feature


@router.get("/{dataset_id}/features", response_model=list[DatasetFeatureResponse])
def list_dataset_features(dataset_id: int, db: Session = Depends(get_db)):
    """List features belonging to a dataset."""
    dataset = (
        db.query(Dataset)
        .filter(Dataset.dataset_id == dataset_id)
        .first()
    )
    if dataset is None:
        raise HTTPException(status_code=404, detail="Dataset not found.")

    return (
        db.query(DatasetFeature)
        .filter(DatasetFeature.dataset_id == dataset_id)
        .order_by(DatasetFeature.feature_order, DatasetFeature.feature_id)
        .all()
    )


@router.post(
    "/target-mappings",
    response_model=TargetMappingResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_target_mapping(
    payload: TargetMappingCreate,
    db: Session = Depends(get_db),
):
    """Add a target-column mapping to a dataset."""
    dataset = (
        db.query(Dataset)
        .filter(Dataset.dataset_id == payload.dataset_id)
        .first()
    )
    if dataset is None:
        raise HTTPException(status_code=404, detail="Dataset not found.")

    mapping = TargetMapping(**payload.model_dump())
    db.add(mapping)
    try:
        db.commit()
        db.refresh(mapping)
    except Exception:
        db.rollback()
        raise
    return mapping


@router.get(
    "/{dataset_id}/target-mappings",
    response_model=list[TargetMappingResponse],
)
def list_target_mappings(dataset_id: int, db: Session = Depends(get_db)):
    """List target mappings belonging to a dataset."""
    dataset = (
        db.query(Dataset)
        .filter(Dataset.dataset_id == dataset_id)
        .first()
    )
    if dataset is None:
        raise HTTPException(status_code=404, detail="Dataset not found.")

    return (
        db.query(TargetMapping)
        .filter(TargetMapping.dataset_id == dataset_id)
        .order_by(TargetMapping.mapping_id)
        .all()
    )
