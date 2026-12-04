try:
    from .schemas import (
        BankCreate,
        PDFDocumentCreate,
        PDFAuditResultCreate,
        DatasetCreate,
        ExperimentCreate,
        ModelMetricCreate
    )
except ImportError:
    from schemas import (
        BankCreate,
        PDFDocumentCreate,
        PDFAuditResultCreate,
        DatasetCreate,
        ExperimentCreate,
        ModelMetricCreate
    )

# Test bank schema
bank = BankCreate(
    bank_name="Test Bank",
    bank_code="TEST001"
)

# Test PDF schema
pdf = PDFDocumentCreate(
    bank_id=1,
    file_name="financial_report.pdf",
    file_path="uploaded_pdfs/financial_report.pdf"
)

# Test audit schema
audit = PDFAuditResultCreate(
    parameter_id=1,
    source_column="Total Assets",
    status="Available",
    confidence=95
)

# Test dataset schema
dataset = DatasetCreate(
    bank_id=1,
    dataset_name="Bank Dataset",
    record_count=100,
    feature_count=15
)

# Test experiment schema
experiment = ExperimentCreate(
    experiment_name="FL Experiment 1",
    model_name="Logistic Regression",
    total_rounds=10
)

# Test metrics schema
metrics = ModelMetricCreate(
    round_id=1,
    model_scope="Global",
    accuracy=0.95
)

print("All schema tests passed!")
print(bank.model_dump())
print(pdf.model_dump())
print(audit.model_dump())
print(dataset.model_dump())
print(experiment.model_dump())
print(metrics.model_dump())
