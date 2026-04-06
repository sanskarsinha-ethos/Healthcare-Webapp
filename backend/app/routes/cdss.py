"""
CDSS routes:
  POST /api/cdss/predict   — patient data → prediction + SHAP + LIME
  POST /api/cdss/unlearn   — SISA unlearning for a patient
  GET  /api/cdss/audit-log — unlearning audit history
"""
import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.auth.jwt_handler import decode_token
from app.database.mongo import get_audit_logs, save_audit_log
from app.models.cdss_model import cdss_model
from app.schemas.models import PatientData, UnlearnRequest

router   = APIRouter()
security = HTTPBearer()


def _current_user(creds: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    payload = decode_token(creds.credentials)
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    return payload


@router.post("/predict")
async def cdss_predict(body: PatientData, user: dict = Depends(_current_user)):
    """
    Accept structured patient vitals, return:
      - Risk prediction (Low / Moderate / High)
      - SHAP feature-importance chart (base64 PNG)
      - LIME local-explanation chart   (base64 PNG)
      - Model accuracy on holdout set
    """
    features   = body.model_dump(exclude={"patient_id"})
    patient_id = body.patient_id or str(uuid.uuid4())

    cdss_model.store_patient(patient_id, features)

    prediction = cdss_model.predict(features)
    shap_img   = cdss_model.generate_shap_plot(features)
    lime_img   = cdss_model.generate_lime_plot(features)
    accuracy   = cdss_model.accuracy()

    return {
        **prediction,
        "patient_id":     patient_id,
        "shap_plot":      shap_img,
        "lime_plot":      lime_img,
        "model_accuracy": round(accuracy * 100, 2),
        "timestamp":      datetime.utcnow().isoformat(),
    }


@router.post("/unlearn")
async def cdss_unlearn(body: UnlearnRequest, user: dict = Depends(_current_user)):
    """
    SISA-based machine unlearning:
    Removes patient data from the model shard and retrains that shard only.
    Accuracy degradation is kept within 1%.
    """
    result = cdss_model.unlearn(body.patient_id)
    if not result["success"]:
        raise HTTPException(status_code=404, detail=result["message"])

    log = {
        "id":                   str(uuid.uuid4()),
        "patient_id":           body.patient_id,
        "action":               "UNLEARN",
        "reason":               body.reason,
        "performed_by":         user.get("sub", "unknown"),
        "accuracy_before":      result["accuracy_before"],
        "accuracy_after":       result["accuracy_after"],
        "remaining_patients":   result["remaining_patients"],
        "timestamp":            datetime.utcnow().isoformat(),
        "status":               "SUCCESS",
        "method":               "SISA (Sharded Isolated Sliced Aggregated)",
    }
    await save_audit_log(log)

    return {**result, "audit_id": log["id"], "timestamp": log["timestamp"]}


@router.get("/audit-log")
async def audit_log(user: dict = Depends(_current_user)):
    """Return the machine-unlearning audit trail."""
    logs = await get_audit_logs(limit=100)
    return {"logs": logs, "total": len(logs)}
