from datetime import datetime
from decimal import Decimal
from typing import Optional, Literal

from pydantic import BaseModel, ConfigDict, Field


# ==========================================
# COMMON CONFIGURATION
# ==========================================

class ORMBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ==========================================
# 1. BANK SCHEMAS
# ==========================================

class BankCreate(BaseModel):
    bank_name: str
    bank_code: str


class BankResponse(ORMBase):
    bank_id: int
    bank_name: str
    bank_code: str
    status: Optional[str] = None
    created_at: Optional[datetime] = None


# ==========================================
# 2. USER SCHEMAS
# ==========================================

class UserCreate(BaseModel):
    full_name: str
    email: str
    password: str
    role: str = "Researcher"


class UserResponse(ORMBase):
    user_id: int
    full_name: str
    email: str
    role: str
    status: Optional[str] = None


# ==========================================
# 3. PDF DOCUMENT SCHEMAS
# ==========================================

class PDFDocumentCreate(BaseModel):
    bank_id: int
    file_name: str
    file_path: str


class PDFDocumentResponse(ORMBase):
    document_id: int
    bank_id: int
    file_name: str
    file_path: str
    processing_status: Optional[str] = None
    upload_date: Optional[datetime] = None


# ==========================================
# 4. FINANCIAL PARAMETER SCHEMAS
# ==========================================

class FinancialParameterResponse(ORMBase):
    parameter_id: int
    parameter_name: str
    description: Optional[str] = None


# ==========================================
# 5. PDF AUDIT RESULT SCHEMAS
# ==========================================

class PDFAuditResultCreate(BaseModel):
    parameter_id: int
    source_column: Optional[str] = None

    status: Literal[
        "Available",
        "Equivalent",
        "Unavailable",
        "Ambiguous"
    ]

    selected_parameter: Optional[str] = None
    confidence: Optional[float] = Field(
        default=None, ge=0, le=100
    )


class PDFAuditResultResponse(ORMBase):
    result_id: int
    audit_run_id: int
    parameter_id: int
    source_column: Optional[str] = None
    status: str
    selected_parameter: Optional[str] = None
    confidence: Optional[Decimal] = None
    created_at: Optional[datetime] = None


# ==========================================
# 6. PDF AUDIT RUN SCHEMAS
# ==========================================

class PDFAuditRunCreate(BaseModel):
    document_id: int


class PDFAuditRunResponse(ORMBase):
    audit_run_id: int
    document_id: int
    status: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: Optional[datetime] = None


# ==========================================
# 7. DATASET SCHEMAS
# ==========================================

class DatasetCreate(BaseModel):
    bank_id: int = Field(gt=0)
    document_id: Optional[int] = Field(default=None, gt=0)
    dataset_name: str = Field(min_length=1, max_length=255)
    record_count: int = Field(default=0, ge=0)
    feature_count: int = Field(default=0, ge=0)
    dataset_version: str = Field(default="1.0", min_length=1, max_length=50)
    storage_path: Optional[str] = None


class DatasetResponse(ORMBase):
    dataset_id: int
    bank_id: int
    document_id: Optional[int] = None
    dataset_name: str
    record_count: Optional[int] = None
    feature_count: Optional[int] = None
    dataset_version: Optional[str] = None
    storage_path: Optional[str] = None
    preprocessing_status: Optional[str] = None
    created_at: Optional[datetime] = None


# ==========================================
# 8. DATASET FEATURE SCHEMAS
# ==========================================

class DatasetFeatureCreate(BaseModel):
    dataset_id: int = Field(gt=0)
    feature_name: str = Field(min_length=1, max_length=255)
    data_type: Optional[str] = Field(default=None, max_length=100)
    is_selected: bool = True
    is_target: bool = False
    feature_order: Optional[int] = Field(default=None, ge=0)


class DatasetFeatureResponse(ORMBase):
    feature_id: int
    dataset_id: int
    feature_name: str
    data_type: Optional[str] = None
    is_selected: Optional[bool] = None
    is_target: Optional[bool] = None


# ==========================================
# 9. TARGET MAPPING SCHEMAS
# ==========================================

class TargetMappingCreate(BaseModel):
    dataset_id: int = Field(gt=0)
    source_column: str = Field(min_length=1, max_length=255)
    target_name: str = Field(min_length=1, max_length=255)
    mapping_status: str = Field(default="Pending", min_length=1, max_length=30)


class TargetMappingResponse(ORMBase):
    mapping_id: int
    dataset_id: int
    source_column: str
    target_name: str
    mapping_status: Optional[str] = None


# ==========================================
# 10. EXPERIMENT SCHEMAS
# ==========================================

class ExperimentCreate(BaseModel):
    experiment_name: str
    model_name: str
    aggregation_algorithm: str = "FedAvg"
    learning_rate: Optional[Decimal] = None
    local_epochs: Optional[int] = None
    batch_size: Optional[int] = None
    total_rounds: int = Field(gt=0)
    created_by: Optional[int] = None


class ExperimentResponse(ORMBase):
    experiment_id: int
    experiment_name: str
    model_name: str
    aggregation_algorithm: Optional[str] = None
    total_rounds: int
    status: Optional[str] = None
    created_at: Optional[datetime] = None


# ==========================================
# 11. EXPERIMENT BANK SCHEMAS
# ==========================================

class ExperimentBankCreate(BaseModel):
    experiment_id: int
    bank_id: int
    dataset_id: int


# ==========================================
# 12. EXPERIMENT FEATURE SCHEMAS
# ==========================================

class ExperimentFeatureCreate(BaseModel):
    experiment_id: int
    feature_name: str
    data_type: Optional[str] = None
    is_common: bool = False
    is_selected: bool = True
    feature_order: Optional[int] = None
    compatibility_status: str = "Pending"


# ==========================================
# 13. TRAINING ROUND SCHEMAS
# ==========================================

class TrainingRoundCreate(BaseModel):
    experiment_id: int
    round_number: int


class TrainingRoundResponse(ORMBase):
    round_id: int
    experiment_id: int
    round_number: int
    status: Optional[str] = None
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None


# ==========================================
# 14. MODEL METRICS SCHEMAS
# ==========================================

class ModelMetricCreate(BaseModel):
    round_id: int
    bank_id: Optional[int] = None

    model_scope: Literal["Local", "Global"]

    accuracy: Optional[Decimal] = None
    precision_score: Optional[Decimal] = None
    recall_score: Optional[Decimal] = None
    f1_score: Optional[Decimal] = None
    loss: Optional[Decimal] = None


class ModelMetricResponse(ORMBase):
    metric_id: int
    round_id: int
    bank_id: Optional[int] = None
    model_scope: str
    accuracy: Optional[Decimal] = None
    precision_score: Optional[Decimal] = None
    recall_score: Optional[Decimal] = None
    f1_score: Optional[Decimal] = None
    loss: Optional[Decimal] = None
    evaluation_date: Optional[datetime] = None

# ==========================================
# PDF AUDIT SUBMISSION SCHEMAS
# Add these to the bottom of schemas.py
# ==========================================

from typing import List
from pydantic import BaseModel, Field


class PDFAuditSubmission(BaseModel):
    document_id: int
    results: List[PDFAuditResultCreate] = Field(
        min_length=1,
        max_length=15
    )


class PDFAuditSubmissionResponse(BaseModel):
    message: str
    audit_run_id: int
    document_id: int
    total_parameters: int
    status: str
