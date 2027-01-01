import hashlib
import os
import secrets
from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session

from database import get_db
from models import PasswordResetToken, User, utcnow
from schemas import ForgotIn, LoginIn, RegisterIn, ResetIn
from security import COOKIE, current_user, hash_password, set_login_cookie, user_out, verify_password

router = APIRouter(prefix="/api/auth", tags=["auth"])
DEBUG = os.getenv("DEBUG", "true").lower() == "true"
FRONTEND = os.getenv("FRONTEND_URL", "http://localhost:5173")


# registering does not log the person in, they sign in on the login page afterwards
@router.post("/register")
def register(data: RegisterIn, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == data.email).first():
        raise HTTPException(409, "An account with this email already exists.")
    user = User(name=data.name.strip(), email=data.email, password_hash=hash_password(data.password), role="USER")
    db.add(user)
    db.commit()
    return user_out(user)


@router.post("/login")
def login(data: LoginIn, response: Response, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email).first()
    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(401, "Incorrect email or password.")
    set_login_cookie(response, user.user_id)
    return user_out(user)


@router.post("/logout")
def logout(response: Response):
    response.delete_cookie(COOKIE)
    return {"ok": True}


@router.get("/me")
def me(user: User = Depends(current_user)):
    return user_out(user)


@router.post("/forgot-password")
def forgot_password(data: ForgotIn, db: Session = Depends(get_db)):
    reply = {"message": "If that email has an account, a reset link has been created."}
    user = db.query(User).filter(User.email == data.email).first()
    if not user:
        return reply
    for old in db.query(PasswordResetToken).filter(PasswordResetToken.user_id == user.user_id, PasswordResetToken.used_at.is_(None)):
        old.used_at = utcnow()
    token = secrets.token_urlsafe(32)
    db.add(PasswordResetToken(user_id=user.user_id, token_hash=hashlib.sha256(token.encode()).hexdigest(), expires_at=utcnow() + timedelta(minutes=30)))
    db.commit()
    link = f"{FRONTEND}/login.html?reset={token}"
    print(f"\n[ThemeMint] Password reset link for {user.email}:\n  {link}\n")
    if DEBUG:
        reply["reset_link"] = link
    return reply


@router.post("/reset-password")
def reset_password(data: ResetIn, db: Session = Depends(get_db)):
    row = db.query(PasswordResetToken).filter(PasswordResetToken.token_hash == hashlib.sha256(data.token.encode()).hexdigest()).first()
    if not row or row.used_at or row.expires_at < utcnow():
        raise HTTPException(400, "This reset link is invalid or has expired.")
    user = db.get(User, row.user_id)
    user.password_hash = hash_password(data.password)
    row.used_at = utcnow()
    db.commit()
    return {"message": "Password changed. You can sign in now."}
