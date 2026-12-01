from sqlalchemy import create_engine, Integer, String, Column, ForeignKey, Date
from sqlalchemy.orm import sessionmaker, declarative_base
import os
from dotenv import load_dotenv

Base=declarative_base()

load_dotenv()
DATABASEURL=os.getenv("DATABASE_URL")

# DB_SSL=true 이면 TLS로 접속 (TiDB Cloud 등 클라우드 DB는 필수). 로컬 MySQL은 설정하지 않으면 된다.
connect_args={}
if os.getenv("DB_SSL", "").lower() == "true":
    import certifi
    connect_args={"ssl": {"ca": certifi.where()}}

engine=create_engine(DATABASEURL, echo=True, pool_pre_ping=True, pool_recycle=280, connect_args=connect_args)
SessionLocal=sessionmaker(autoflush=False, bind=engine)

class rest(Base):
    __tablename__="rest"
    id = Column(Integer, primary_key=True, autoincrement=True)
    rest_name=Column(String(50), nullable=False, unique=True)

class menu(Base):
    __tablename__="rest_menu"
    rest_id=Column(Integer, ForeignKey(rest.id), nullable=False)
    id=Column(Integer, primary_key=True)
    menu_name=Column(String(100), nullable=False)
    time=Column(Date)

class User(Base):
    __tablename__="users"
    id=Column(Integer,primary_key=True)
    username=Column(String(50), nullable=False, unique=True)
    hashed_password=Column(String(255), nullable=False)

Base.metadata.create_all(bind=engine)

def get_db():
    # print("db 연결 시작")
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
        # print("DB 종료")
        