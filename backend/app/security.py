from pwdlib import PasswordHash
import jwt
from datetime import datetime, timedelta, timezone
import os
from dotenv import load_dotenv

load_dotenv()

pw_hash=PasswordHash.recommended()

def hashed_(user_password):
    return pw_hash.hash(user_password)

def checkhashed_(user_password, hashed_pw):
    return pw_hash.verify(user_password, hashed_pw)


def check_jwt(userid):
    time_set=datetime.now(timezone.utc)+timedelta(minutes=int(os.getenv("GET_TIME")))
    di_jw={
        "sub":userid,
        "exp":time_set
    }
    return jwt.encode(di_jw, os.getenv("SECRET_KEY"), algorithm="HS256")