from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import desc

try:
    from ..database import get_db
    from .. import models
    from ..schemas import (
        PDFAuditSubmission,
        PDFAuditResultResponse,
    )
except ImportError:  # Supports legacy direct-module imports.
    from database import get_db
    import models
    from schemas import (
        PDFAuditSubmission,
        PDFAuditResultResponse,
    )


router = APIRouter(
    prefix="/api/audit",
    tags=["PDF Audit"]
)


# ==========================================
# 1. GET ALL 15 FINANCIAL PARAMETERS
# ==========================================

@router.get("/parameters")
def get_financial_parameters(
    db: Session = Depends(get_db)
):
    parameters = (
        db.query(models.FinancialParameter)
        .order_by(models.FinancialParameter.parameter_id)
        .all()
    )

    return {
        "total_parameters": len(parameters),
        "parameters": [
            {
                "parameter_id": p.parameter_id,
                "parameter_name": p.parameter_name,
                "description": p.description
            }
            for p in parameters
        ]
    }


# ==========================================
# 2. SAVE A COMPLETE PDF AUDIT
# ==========================================

@router.post("/runs")
def save_pdf_audit(
    submission: PDFAuditSubmission,
    db: Session = Depends(get_db)
):
    try:
        # Check whether document exists
        document = (
            db.query(models.PDFDocument)
            .filter(
                models.PDFDocument.document_id
                == submission.document_id
            )
            .first()
        )

        if not document:
            raise HTTPException(
                status_code=404,
                detail="PDF document not found"
            )

        # Retrieve all standard financial parameters
        parameters = (
            db.query(models.FinancialParameter)
            .all()
        )

        expected_ids = {
            p.parameter_id for p in parameters
        }

        submitted_ids = [
            result.parameter_id
            for result in submission.results
        ]

        # Ensure no duplicate parameter results
        if len(submitted_ids) != len(set(submitted_ids)):
            raise HTTPException(
                status_code=400,
                detail="Duplicate parameter results submitted"
            )

        # Require an audit result for every standard parameter
        if set(submitted_ids) != expected_ids:
            raise HTTPException(
                status_code=400,
                detail={
                    "message": "All standard financial parameters must be audited",
                    "expected_parameter_ids": sorted(expected_ids),
                    "submitted_parameter_ids": sorted(submitted_ids)
                }
            )

        # Create audit execution
        audit_run = models.PDFAuditRun(
            document_id=submission.document_id,
            status="Running",
            started_at=datetime.utcnow()
        )

        db.add(audit_run)
        db.flush()

        # Save individual parameter results
        audit_results = []

        for result in submission.results:

            audit_result = models.PDFAuditResult(
                audit_run_id=audit_run.audit_run_id,
                parameter_id=result.parameter_id,
                source_column=result.source_column,
                status=result.status,
                selected_parameter=result.selected_parameter,
                confidence=result.confidence
            )

            audit_results.append(audit_result)

        db.add_all(audit_results)

        # Complete the audit
        audit_run.status = "Completed"
        audit_run.completed_at = datetime.utcnow()

        document.processing_status = "Completed"

        db.commit()

        return {
            "message": "PDF audit results saved successfully",
            "audit_run_id": audit_run.audit_run_id,
            "document_id": document.document_id,
            "bank_id": document.bank_id,
            "total_parameters": len(audit_results),
            "status": audit_run.status
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception as error:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Failed to save PDF audit results"
        )


# ==========================================
# 3. GET AUDIT RESULTS FOR A BANK
# ==========================================

@router.get("/results/{bank_id}")
def get_bank_audit_results(
    bank_id: int,
    audit_run_id: Optional[int] = None,
    db: Session = Depends(get_db)
):
    # Verify bank exists
    bank = (
        db.query(models.Bank)
        .filter(models.Bank.bank_id == bank_id)
        .first()
    )

    if not bank:
        raise HTTPException(
            status_code=404,
            detail="Bank not found"
        )

    # Find latest completed audit if run ID not provided
    if audit_run_id is None:

        latest_run = (
            db.query(models.PDFAuditRun)
            .join(
                models.PDFDocument,
                models.PDFDocument.document_id
                == models.PDFAuditRun.document_id
            )
            .filter(
                models.PDFDocument.bank_id == bank_id,
                models.PDFAuditRun.status == "Completed"
            )
            .order_by(
                desc(models.PDFAuditRun.completed_at)
            )
            .first()
        )

        if not latest_run:
            return {
                "bank_id": bank_id,
                "bank_name": bank.bank_name,
                "total_parameters": 0,
                "results": []
            }

        audit_run_id = latest_run.audit_run_id

    # Verify the selected audit belongs to this bank
    audit_run = (
        db.query(models.PDFAuditRun)
        .join(
            models.PDFDocument,
            models.PDFDocument.document_id
            == models.PDFAuditRun.document_id
        )
        .filter(
            models.PDFAuditRun.audit_run_id == audit_run_id,
            models.PDFDocument.bank_id == bank_id
        )
        .first()
    )

    if not audit_run:
        raise HTTPException(
            status_code=404,
            detail="Audit run not found for this bank"
        )

    # Retrieve parameter results
    results = (
        db.query(
            models.PDFAuditResult,
            models.FinancialParameter
        )
        .join(
            models.FinancialParameter,
            models.FinancialParameter.parameter_id
            == models.PDFAuditResult.parameter_id
        )
        .filter(
            models.PDFAuditResult.audit_run_id
            == audit_run_id
        )
        .order_by(
            models.FinancialParameter.parameter_id
        )
        .all()
    )

    return {
        "bank_id": bank_id,
        "bank_name": bank.bank_name,
        "audit_run_id": audit_run_id,
        "audit_status": audit_run.status,
        "total_parameters": len(results),
        "results": [
            {
                "parameter_id": parameter.parameter_id,
                "parameter_name": parameter.parameter_name,
                "source_column": result.source_column,
                "status": result.status,
                "selected_parameter": result.selected_parameter,
                "confidence": (
                    float(result.confidence)
                    if result.confidence is not None
                    else None
                )
            }
            for result, parameter in results
        ]
    }


# ==========================================
# 4. GET PREVIOUS AUDIT HISTORY FOR A BANK
# ==========================================

@router.get("/history/{bank_id}")
def get_audit_history(
    bank_id: int,
    db: Session = Depends(get_db)
):
    bank = (
        db.query(models.Bank)
        .filter(models.Bank.bank_id == bank_id)
        .first()
    )

    if not bank:
        raise HTTPException(
            status_code=404,
            detail="Bank not found"
        )

    history = (
        db.query(models.PDFAuditRun)
        .join(
            models.PDFDocument,
            models.PDFDocument.document_id
            == models.PDFAuditRun.document_id
        )
        .filter(models.PDFDocument.bank_id == bank_id)
        .order_by(desc(models.PDFAuditRun.created_at))
        .all()
    )

    return {
        "bank_id": bank_id,
        "bank_name": bank.bank_name,
        "total_audits": len(history),
        "history": [
            {
                "audit_run_id": run.audit_run_id,
                "document_id": run.document_id,
                "status": run.status,
                "started_at": run.started_at,
                "completed_at": run.completed_at,
                "created_at": run.created_at
            }
            for run in history
        ]
    }
