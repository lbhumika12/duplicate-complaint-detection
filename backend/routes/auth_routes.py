# backend/routes/auth_routes.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from auth import hash_password, verify_password, create_token, generate_otp, send_otp_sms
import models, httpx, os
from datetime import datetime, timedelta
from pydantic import BaseModel

router = APIRouter(prefix="/auth", tags=["auth"])

class EmailRegister(BaseModel):
    name: str
    email: str
    password: str

class EmailLogin(BaseModel):
    email: str
    password: str

class PhoneRequest(BaseModel):
    phone: str
    name: str = ""

class OTPVerify(BaseModel):
    phone: str
    otp: str

class GoogleLogin(BaseModel):
    google_token: str   # ID token from Google Sign-In

# --- Email register ---
@router.post("/register/email")
def register_email(body: EmailRegister, db: Session = Depends(get_db)):
    if db.query(models.User).filter_by(email=body.email).first():
        raise HTTPException(400, "Email already registered")
    user = models.User(
        name=body.name,
        email=body.email,
        password_hash=hash_password(body.password),
        is_verified=True
    )
    db.add(user); db.commit(); db.refresh(user)
    token = create_token({"user_id": str(user.id), "role": user.role})
    return {"token": token, "role": user.role, "name": user.name}

# --- Email login ---
@router.post("/login/email")
def login_email(body: EmailLogin, db: Session = Depends(get_db)):
    user = db.query(models.User).filter_by(email=body.email).first()
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(401, "Invalid credentials")
    token = create_token({"user_id": str(user.id), "role": user.role})
    return {"token": token, "role": user.role, "name": user.name}

# --- Request OTP ---
@router.post("/otp/request")
def request_otp(body: PhoneRequest, db: Session = Depends(get_db)):
    user = db.query(models.User).filter_by(phone=body.phone).first()
    otp = generate_otp()
    expires = datetime.utcnow() + timedelta(minutes=10)
    if not user:
        user = models.User(name=body.name or "User", phone=body.phone)
        db.add(user)
    user.otp_code = otp
    user.otp_expires_at = expires
    db.commit()
    send_otp_sms(body.phone, otp)
    return {"message": "OTP sent successfully"}

# --- Verify OTP ---
@router.post("/otp/verify")
def verify_otp(body: OTPVerify, db: Session = Depends(get_db)):
    user = db.query(models.User).filter_by(phone=body.phone).first()
    if not user or user.otp_code != body.otp:
        raise HTTPException(400, "Invalid OTP")
    if user.otp_expires_at < datetime.utcnow():
        raise HTTPException(400, "OTP expired")
    user.is_verified = True
    user.otp_code = None
    db.commit()
    token = create_token({"user_id": str(user.id), "role": user.role})
    return {"token": token, "role": user.role, "name": user.name}

# --- Google OAuth ---
@router.post("/login/google")
async def login_google(body: GoogleLogin, db: Session = Depends(get_db)):
    # Verify Google ID token
    async with httpx.AsyncClient() as client:
        res = await client.get(
            f"https://oauth2.googleapis.com/tokeninfo?id_token={body.google_token}"
        )
    if res.status_code != 200:
        raise HTTPException(401, "Invalid Google token")
    info = res.json()
    email = info.get("email")
    name  = info.get("name", "")
    g_id  = info.get("sub")
    user  = db.query(models.User).filter_by(google_id=g_id).first()
    if not user:
        user = db.query(models.User).filter_by(email=email).first()
        if user:
            user.google_id = g_id
        else:
            user = models.User(name=name, email=email, google_id=g_id, is_verified=True)
            db.add(user)
    db.commit(); db.refresh(user)
    token = create_token({"user_id": str(user.id), "role": user.role})
    return {"token": token, "role": user.role, "name": user.name}