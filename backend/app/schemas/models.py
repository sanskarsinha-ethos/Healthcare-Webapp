"""
Pydantic schemas for request/response validation.
"""
from pydantic import BaseModel, EmailStr, Field
from typing import Optional, Dict


class UserRegister(BaseModel):
    name: str = Field(..., min_length=2, max_length=50)
    email: EmailStr
    password: str = Field(..., min_length=8)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_name: str
    user_email: str


class PatientData(BaseModel):
    patient_id: Optional[str] = None
    age: float = Field(..., ge=1, le=120)
    gender: int = Field(..., ge=0, le=1)          # 0 = Female, 1 = Male
    blood_pressure_systolic: float = Field(..., ge=60, le=250)
    blood_pressure_diastolic: float = Field(..., ge=40, le=150)
    cholesterol: float = Field(..., ge=80, le=500)
    blood_sugar: float = Field(..., ge=50, le=600)
    heart_rate: float = Field(..., ge=30, le=220)
    bmi: float = Field(..., ge=10, le=70)
    smoking: int = Field(..., ge=0, le=1)          # 0 = No, 1 = Yes
    diabetes: int = Field(..., ge=0, le=1)          # 0 = No, 1 = Yes


class UnlearnRequest(BaseModel):
    patient_id: str
    reason: Optional[str] = "Patient requested data removal (GDPR)"
