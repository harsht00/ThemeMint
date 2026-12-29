import os
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from fastapi import Depends, HTTPException, Request
from sqlalchemy.orm import Session

from database import get_db
from models import User

SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-change-me")
COOKIE = "tm_token"
DAYS = 7


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(password: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode(), hashed.encode())
    except ValueError:
        return False


def make_token(user_id: int) -> str:
    exp = datetime.now(timezone.utc) + timedelta(days=DAYS)
    return jwt.encode({"sub": str(user_id), "exp": exp}, SECRET_KEY, algorithm="HS256")


# httpOnly cookie, so the JavaScript on the page cannot read it
def set_login_cookie(response, user_id: int):
    response.set_cookie(COOKIE, make_token(user_id), httponly=True, samesite="lax", max_age=DAYS * 86400,
                        secure=os.getenv("COOKIE_SECURE", "false") == "true")


def optional_user(request: Request, db: Session = Depends(get_db)):
    token = request.cookies.get(COOKIE)
    if not token:
        return None
    try:
        user_id = int(jwt.decode(token, SECRET_KEY, algorithms=["HS256"])["sub"])
    except (jwt.PyJWTError, ValueError, KeyError):
        return None
    return db.get(User, user_id)


def current_user(user=Depends(optional_user)):
    if not user:
        raise HTTPException(401, "Please sign in.")
    return user


def admin_user(user=Depends(current_user)):
    if user.role != "ADMIN":
        raise HTTPException(403, "Admins only.")
    return user


def user_out(u: User) -> dict:
    return {"id": u.user_id, "name": u.name, "email": u.email, "role": u.role.lower(), "created": u.created_at.isoformat()}
