from fastapi.security import OAuth2PasswordBearer
from fastapi import HTTPException, Depends
from sqlalchemy.orm import Session
from db.connetion import get_db
from db.rest_db import find_user
import jwt;import os;from dotenv import load_dotenv

load_dotenv()

auth_token=OAuth2PasswordBearer(tokenUrl="/api/token")

def get_current_user(token: str = Depends(auth_token), db: Session = Depends(get_db)):
    try:
        payload = jwt.decode(token, os.getenv("SECRET_KEY"), algorithms=["HS256"])
        username = payload["sub"]
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="로그인이 필요합니다.")

    user = find_user(username, db)
    if user is None:
        raise HTTPException(status_code=401, detail="로그인이 필요합니다.")
    return user