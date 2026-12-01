from fastapi import FastAPI
import uvicorn
from router.router import router
from fastapi.middleware.cors import CORSMiddleware
import os
from db.connetion import SessionLocal
from db.rest_db import ensure_admin
from auth.auth import ADMIN_USERNAME

app=FastAPI(title="집가고싶당")
app.include_router(router, prefix="/api")

# 관리자 계정 생성/갱신. 비밀번호는 평문이 아닌 해시(ADMIN_PASSWORD_HASH)로만 받는다.
admin_hash=os.getenv("ADMIN_PASSWORD_HASH")
if admin_hash:
    with SessionLocal() as db:
        ensure_admin(ADMIN_USERNAME, admin_hash, db)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://your-frontend-domain"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

if __name__ == "__main__":
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)