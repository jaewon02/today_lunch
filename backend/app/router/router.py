from fastapi import APIRouter, HTTPException, Depends
from db import rest_db
from db.connetion import get_db
from schemas.rest_schemas import restReq, restRes
from sqlalchemy.orm import Session
from schemas.menu_schemas import res_menu, req_menu, menu_oneday, menu_resoneday, menuoneorder_req
from datetime import date
from schemas.user_schemas import User_req, User_res
from fastapi.security import OAuth2PasswordRequestForm
from security import checkhashed_, check_jwt
from auth.auth import get_current_user

router=APIRouter()

@router.post("/in_rest_name")
def post_name(name: restReq,db:Session=Depends(get_db), current_user=Depends(get_current_user)) -> restRes:
    if rest_db.get_name2(name.rest_name, db) is not None:
        raise HTTPException(status_code=400, detail="이미 존재하는 식당입니다.")
    in_name=rest_db.post_rest_name(name,db)
    if in_name is None:
        raise HTTPException(status_code=404, detail="찾는 내용이 없습니다.")
    return in_name

@router.get("/rest_allname")
def get_rest_name(db: Session=Depends(get_db)) -> list[restReq]:
    rest_list= rest_db.read_name(db)
    return rest_list

@router.get("/restaurant/{rest_id}")
def get_rest_one_name(rest_id:int, db: Session=Depends(get_db)) -> restRes:
    rest_one=rest_db.read_one_name(rest_id, db)
    if rest_one is None:
        raise HTTPException(status_code=404, detail="찾는 식당이 없습니다.")
    return rest_one

@router.post("/{rest_name}/menu")
def post_menu_restid(rest_name:str, menu_name:req_menu,db: Session=Depends(get_db),current_user=Depends(get_current_user)) -> res_menu:
    post_menuinrest=rest_db.post_menu_rest(rest_name, menu_name, db)
    if post_menuinrest is None:
        raise HTTPException(status_code=404, detail="수정가능한 식당이 없습니다.")
    return post_menuinrest

@router.get("/restmenu")
def getrestmenu(db: Session=Depends(get_db)) -> list[res_menu]:
    getmenu=rest_db.getrestmenus(db)
    return getmenu

@router.get("/orderbydate")
def get_date(rest_namerv:str, menu_date:date | None = None ,db: Session=Depends(get_db))-> list[res_menu]:
    if menu_date is None:
        menu_date = date.today()
    getdateod=rest_db.get_orderbydate(menu_date, rest_namerv,db)
    if getdateod is None:
        raise HTTPException(status_code=404, detail="찾을수 없는 식당입니다.")
    return getdateod

@router.delete("/delete/menu")
def delete_menu(menu_id:int, db: Session=Depends(get_db),current_user=Depends(get_current_user)):
    menudelete=rest_db.deletemenu_(menu_id, db)
    if menudelete is None:
        raise HTTPException(status_code=404, detail="찾는 메뉴 검색 실패")
    return menudelete

@router.put("/put/menu")
def put_menu(menu_id:int, put_menu:req_menu,db: Session=Depends(get_db),current_user=Depends(get_current_user))->res_menu:
    menupatch=rest_db.putmenu_(menu_id, put_menu ,db)
    if menupatch is None:
        raise HTTPException(status_code=404, detail="찾는 메뉴 검색 실패")
    return menupatch

@router.get("/daysmenu")
def get_1menu(db: Session=Depends(get_db)) -> list[menu_resoneday]:
    getnoidea=rest_db.get_no_idea(db)
    resu=rest_db.menu_dict(getnoidea, db)
    return resu

@router.post("/manymenupost")
def post_manymenu(menumany:menuoneorder_req, db: Session=Depends(get_db),current_user=Depends(get_current_user)) -> list[res_menu]:
    res=rest_db.select_one(menumany, db)
    if res is None:
        raise HTTPException(status_code=404, detail="찾는 식당이 없습니다.")
    return res

@router.post("/signup")
def post_singip(userinfo:User_req, db: Session=Depends(get_db)) -> User_res:
    check_id=rest_db.find_user(userinfo.username, db)
    if check_id is not None:
        raise HTTPException(status_code=400, detail="중복된 회원입니다.")
    res_user=rest_db.put_user(userinfo, db)
    return res_user

@router.post("/token")
def post_token(form_date: OAuth2PasswordRequestForm = Depends(), db: Session=Depends(get_db)):
    res=rest_db.tokencheck(form_date, db)
    if res is None:
        raise HTTPException(status_code=401, detail="아이디 혹은 비밀번호가 틀렸습니다.")
    return {"access_token":res, "token_type":"bearer"}
