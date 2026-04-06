"""
Skin Cancer Detection routes.
POST /api/skin/predict — upload image → Dull Razor → CNN → prediction
"""
import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.auth.jwt_handler import decode_token
from app.models.skin_model import skin_model
from app.preprocessing.dull_razor import apply_dull_razor

router   = APIRouter()
security = HTTPBearer()

ALLOWED_TYPES = {"image/jpeg", "image/jpg", "image/png"}
MAX_SIZE      = 10 * 1024 * 1024  # 10 MB


def _current_user(creds: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    payload = decode_token(creds.credentials)
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    return payload


@router.post("/predict")
async def predict_skin_cancer(
    file: UploadFile = File(...),
    user: dict = Depends(_current_user),
):
    """
    Upload a dermoscopic image (JPEG/PNG ≤ 10 MB).
    Pipeline: Dull Razor hair removal → CNN classification.
    Returns prediction label, confidence, per-class probabilities.
    """
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=400, detail="Only JPEG/PNG images are accepted")

    contents = await file.read()
    if len(contents) > MAX_SIZE:
        raise HTTPException(status_code=413, detail="Image must be ≤ 10 MB")

    # Dull Razor preprocessing
    preprocessed = apply_dull_razor(contents)

    # CNN inference
    result = skin_model.predict(preprocessed)

    return {
        **result,
        "patient_id":            str(uuid.uuid4()),
        "preprocessing_applied": True,
        "filename":              file.filename,
        "timestamp":             datetime.utcnow().isoformat(),
    }
