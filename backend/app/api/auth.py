"""Pre-provisioned accounts and expiring, revocable bearer sessions."""
import hashlib
import hmac
import secrets
from threading import Lock
from collections import deque
from time import monotonic

from fastapi import APIRouter, Depends, Header, HTTPException, Response
from pydantic import BaseModel, Field
from sqlalchemy import text
from app.core.db import engine

router = APIRouter(prefix="/api/v1/auth")
attempts = deque()
lock = Lock()


def password_hash(password, salt=None):
    salt = salt or secrets.token_hex(16)
    key = hashlib.scrypt(password.encode(),salt=bytes.fromhex(salt),n=2**15,r=8,p=3,maxmem=67108864)
    return salt+"."+key.hex()


def digest(token):
    return hashlib.sha256(token.encode()).hexdigest()


def get_current_user(authorization: str | None = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(401,"Vui lòng đăng nhập.")
    with engine.connect() as db:
        user = db.execute(text("""
            SELECT u.id,u.email,u.role FROM user_sessions s JOIN users u ON u.id=s.user_id
            WHERE s.token_hash=:d AND s.revoked_at IS NULL AND s.expires_at>now()
        """),dict(d=digest(authorization[7:]))).mappings().first()
    if not user:
        raise HTTPException(401,"Phiên đã hết hạn.")
    return dict(user)


def pharmacist(user=Depends(get_current_user)):
    if user["role"]!="PHARMACIST":
        raise HTTPException(403,"Chỉ dành cho dược sĩ.")
    return user


class Login(BaseModel):
    email: str = Field(max_length=254)
    password: str = Field(min_length=1,max_length=256)


@router.post("/login")
def login(data: Login,response: Response):
    with lock:
        now=monotonic()
        while attempts and attempts[0]<now-60:
            attempts.popleft()
        if len(attempts)>=30:
            raise HTTPException(429,"Thử lại sau một phút.")
        attempts.append(now)
    with engine.connect() as db:
        user=db.execute(text("SELECT id,email,role,password_hash FROM users WHERE email=:email"),
                        dict(email=data.email.lower().strip())).mappings().first()
    stored=(user and user.password_hash) or "0"*32+"."
    if not hmac.compare_digest(password_hash(data.password,stored.split(".")[0]),stored):
        raise HTTPException(401,"Sai tài khoản hoặc mật khẩu.")
    token=secrets.token_urlsafe(40)
    with engine.begin() as db:
        db.execute(text("DELETE FROM user_sessions WHERE expires_at<=now()"))
        db.execute(text("""
            INSERT INTO user_sessions(user_id,token_hash,expires_at)
            VALUES(:u,:d,now()+interval '8 hours')
        """),dict(d=digest(token),u=user.id))
    response.headers["Cache-Control"]="no-store"
    return dict(token=token,role=user.role,email=user.email)


@router.get("/me")
def me(user=Depends(get_current_user)):
    return user


@router.post("/logout")
def logout(authorization:str=Header(""),user=Depends(get_current_user)):
    with engine.begin() as db:
        db.execute(text("UPDATE user_sessions SET revoked_at=now() WHERE token_hash=:d"),
                   dict(d=digest(authorization[7:])))
    return {"ok":True}

