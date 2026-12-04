from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    DateTime,
    Boolean,
    Numeric,
    ForeignKey,
    UniqueConstraint
)

from sqlalchemy.sql import func
try:
    from .database import Base
except ImportError:  # Supports legacy direct-module imports.
    from database import Base


# ==========================================
# 1. BANKS
# ==========================================

class Bank(Base):
    __tablename__ = "banks"

    bank_id = Column(Integer, primary_key=True)
    bank_name = Column(String, nullable=False)
    bank_code = Column(String, nullable=False, unique=True)
    status = Column(String)
    created_at = Column(DateTime)


# ==========================================
# 2. USERS
# ==========================================

class User(Base):
    __tablename__ = "users"

    user_id = Column(Integer, primary_key=True)
    full_name = Column(String, nullable=False)
    email = Column(String, nullable=False)
    password_hash = Column(Text, nullable=False)
    role = Column(String, nullable=False)
    status = Column(String)
    created_at = Column(DateTime)


# ==========================================
# 3. BANK USERS
# ==========================================

class BankUser(Base):
    __tablename__ = "bank_users"

    bank_user_id = Column(Integer, primary_key=True)
    bank_id = Column(Integer, ForeignKey("banks.bank_id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.user_id"), nullable=False)
    created_at = Column(DateTime)


# ==========================================
# 4. PDF DOCUMENTS
# ==========================================

class PDFDocument(Base):
    __tablename__ = "pdf_documents"

    document_id = Column(Integer, primary_key=True)
    bank_id = Column(Integer, ForeignKey("banks.bank_id"))
    file_name = Column(String, nullable=False)
    file_path = Column(Text, nullable=False)
    upload_date = Column(DateTime)
    processing_status = Column(String)


# ==========================================
# 5. FINANCIAL PARAMETERS
# ==========================================

class FinancialParameter(Base):
    __tablename__ = "financial_parameters"

    parameter_id = Column(Integer, primary_key=True)
    parameter_name = Column(String, nullable=False)
    description = Column(Text)


# ==========================================
# 6. PDF AUDIT RUNS
# ==========================================

class PDFAuditRun(Base):
    __tablename__ = "pdf_audit_runs"

    audit_run_id = Column(Integer, primary_key=True)
    document_id = Column(
        Integer,
        ForeignKey("pdf_documents.document_id"),
        nullable=False
    )
    status = Column(String)
    started_at = Column(DateTime)
    completed_at = Column(DateTime)
    created_at = Column(DateTime)


# ==========================================
# 7. PDF AUDIT RESULTS
# ==========================================

class PDFAuditResult(Base):
    __tablename__ = "pdf_audit_results"

    result_id = Column(Integer, primary_key=True)
    audit_run_id = Column(
        Integer,
        ForeignKey("pdf_audit_runs.audit_run_id"),
        nullable=False
    )
    parameter_id = Column(
        Integer,
        ForeignKey("financial_parameters.parameter_id"),
        nullable=False
    )
    source_column = Column(String)
    status = Column(String, nullable=False)
    selected_parameter = Column(String)
    confidence = Column(Numeric)
    created_at = Column(DateTime)


# ==========================================
# 8. DATASETS
# ==========================================

class Dataset(Base):
    __tablename__ = "datasets"

    dataset_id = Column(Integer, primary_key=True)
    bank_id = Column(Integer, ForeignKey("banks.bank_id"), nullable=False)
    document_id = Column(Integer, ForeignKey("pdf_documents.document_id"))
    dataset_name = Column(String, nullable=False)
    record_count = Column(Integer)
    feature_count = Column(Integer)
    dataset_version = Column(String)
    storage_path = Column(Text)
    preprocessing_status = Column(String)
    created_at = Column(DateTime)


# ==========================================
# 9. DATASET FEATURES
# ==========================================

class DatasetFeature(Base):
    __tablename__ = "dataset_features"

    feature_id = Column(Integer, primary_key=True)
    dataset_id = Column(
        Integer,
        ForeignKey("datasets.dataset_id"),
        nullable=False
    )
    feature_name = Column(String, nullable=False)
    data_type = Column(String)
    is_selected = Column(Boolean)
    is_target = Column(Boolean)
    feature_order = Column(Integer)
    created_at = Column(DateTime)


# ==========================================
# 10. TARGET MAPPINGS
# ==========================================

class TargetMapping(Base):
    __tablename__ = "target_mappings"

    mapping_id = Column(Integer, primary_key=True)
    dataset_id = Column(
        Integer,
        ForeignKey("datasets.dataset_id"),
        nullable=False
    )
    source_column = Column(String, nullable=False)
    target_name = Column(String, nullable=False)
    mapping_status = Column(String)
    created_at = Column(DateTime)


# ==========================================
# 11. EXPERIMENTS
# ==========================================

class Experiment(Base):
    __tablename__ = "experiments"

    experiment_id = Column(Integer, primary_key=True)
    experiment_name = Column(String, nullable=False)
    model_name = Column(String, nullable=False)
    aggregation_algorithm = Column(String)
    learning_rate = Column(Numeric)
    local_epochs = Column(Integer)
    batch_size = Column(Integer)
    total_rounds = Column(Integer, nullable=False)
    status = Column(String)
    created_by = Column(Integer, ForeignKey("users.user_id"))
    started_at = Column(DateTime)
    completed_at = Column(DateTime)
    created_at = Column(DateTime)


# ==========================================
# 12. EXPERIMENT BANKS
# ==========================================

class ExperimentBank(Base):
    __tablename__ = "experiment_banks"

    id = Column(Integer, primary_key=True)
    experiment_id = Column(
        Integer,
        ForeignKey("experiments.experiment_id"),
        nullable=False
    )
    bank_id = Column(Integer, ForeignKey("banks.bank_id"), nullable=False)
    dataset_id = Column(
        Integer,
        ForeignKey("datasets.dataset_id"),
        nullable=False
    )
    created_at = Column(DateTime)


# ==========================================
# 13. EXPERIMENT FEATURES
# ==========================================

class ExperimentFeature(Base):
    __tablename__ = "experiment_features"

    experiment_feature_id = Column(Integer, primary_key=True)
    experiment_id = Column(
        Integer,
        ForeignKey("experiments.experiment_id"),
        nullable=False
    )
    feature_name = Column(String, nullable=False)
    data_type = Column(String)
    is_common = Column(Boolean)
    is_selected = Column(Boolean)
    feature_order = Column(Integer)
    compatibility_status = Column(String)
    created_at = Column(DateTime)


# ==========================================
# 14. TRAINING ROUNDS
# ==========================================

class TrainingRound(Base):
    __tablename__ = "training_rounds"

    round_id = Column(Integer, primary_key=True)
    experiment_id = Column(
        Integer,
        ForeignKey("experiments.experiment_id"),
        nullable=False
    )
    round_number = Column(Integer, nullable=False)
    status = Column(String)
    start_time = Column(DateTime)
    end_time = Column(DateTime)
    created_at = Column(DateTime)


# ==========================================
# 15. MODEL METRICS
# ==========================================

class ModelMetric(Base):
    __tablename__ = "model_metrics"

    metric_id = Column(Integer, primary_key=True)
    round_id = Column(
        Integer,
        ForeignKey("training_rounds.round_id"),
        nullable=False
    )
    bank_id = Column(Integer, ForeignKey("banks.bank_id"))
    model_scope = Column(String, nullable=False)
    accuracy = Column(Numeric)
    precision_score = Column(Numeric)
    recall_score = Column(Numeric)
    f1_score = Column(Numeric)
    loss = Column(Numeric)
    evaluation_date = Column(DateTime)
