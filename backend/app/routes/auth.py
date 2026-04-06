"""
Authentication routes — Register & Login.
"""
import uuid
from datetime import datetime

from fastapi import APIRouter, HTTPException, status

from app.auth.jwt_handler import hash_password, verify_password, create_access_token
from app.database.mongo import find_user_by_email, create_user
from app.schemas.models import UserRegister, UserLogin, TokenResponse

router = APIRouter()


@router.post("/register", status_code=status.HTTP_201_CREATED)
async def register(body: UserRegister):
    """Register a new user (password stored as bcrypt hash)."""
    if await find_user_by_email(body.email):
        raise HTTPException(status_code=409, detail="Email already registered")

    user_doc = {
        "id":            str(uuid.uuid4()),
        "name":          body.name,
        "email":         body.email,
        "password_hash": hash_password(body.password),
        "created_at":    datetime.utcnow().isoformat(),
    }
    await create_user(user_doc)
    return {"message": "Account created successfully", "email": body.email}


@router.post("/login", response_model=TokenResponse)
async def login(body: UserLogin):
    """Login and receive a JWT access token."""
    user = await find_user_by_email(body.email)
    if not user or not verify_password(body.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    token = create_access_token({"sub": user["email"], "name": user["name"]})
    return TokenResponse(
        access_token=token,
        user_name=user["name"],
        user_email=user["email"],
    )
