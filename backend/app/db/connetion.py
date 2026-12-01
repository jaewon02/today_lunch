from sqlalchemy import create_engine, Integer, String, Column, ForeignKey, Date
from sqlalchemy.orm import sessionmaker, declarative_base
import os
from dotenv import load_dotenv

Base=declarative_base()

load_dotenv()
DATABASEURL=os.getenv("DATABASE_URL")

engine=create_engine(DATABASEURL, echo=True, pool_pre_ping=True, pool_recycle=280)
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
        