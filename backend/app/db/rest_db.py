from sqlalchemy.orm import Session
from db.connetion import get_db
from schemas.rest_schemas import restReq, restRes
from db.connetion import rest, menu, User
from schemas.menu_schemas import res_menu, req_menu, menu_resoneday, menu_oneday, menuoneorder_req
from datetime import date, timedelta
from security import hashed_,checkhashed_, check_jwt

rest_list=[restReq]
menu_list=[res_menu]

def post_rest_name(name: restReq, db:Session):
    in_restname=rest(rest_name=name.rest_name)
    # print(in_restname.id)
    db.add(in_restname)
    db.commit()
    db.refresh(in_restname)
    # print(in_restname.id)
    return in_restname

def read_name(db: Session):
    rest_list= db.query(rest).all()
    return rest_list

def read_one_name(st_id, db: Session):
    one_name=db.query(rest).filter(rest.id==st_id).first()
    return one_name

def post_menu_rest(rest_onename:str,menu_namelist:req_menu, db: Session):
    post_menu=db.query(rest).filter(rest.rest_name==rest_onename).first()
    if post_menu is None:
        return None
    in_menu=menu(menu_name=menu_namelist.menu_name, time=menu_namelist.time, rest_id=post_menu.id)
    db.add(in_menu)
    db.commit()
    db.refresh(in_menu)
    return in_menu

def getrestmenus(db: Session):
    menu_list=db.query(menu).all()
    return menu_list

def get_orderbydate(datemenu, rest_namerv ,db: Session):
    get_id=db.query(rest).filter(rest.rest_name==rest_namerv).first()
    if get_id is None:
        return None
    getmenu=db.query(menu).filter(menu.rest_id==get_id.id, menu.time==datemenu).all()
    return getmenu

def get_name2(name, db: Session):
    tname=db.query(rest).filter(rest.rest_name==name).first()
    if tname is None:
        return None
    return tname

def deletemenu_(menu_id, db: Session):
    dmenu=db.query(menu).filter(menu.id==menu_id).first()
    if dmenu is None:
        return None
    db.delete(dmenu)
    db.commit()
    return dmenu

def putmenu_(menu_id, put_menu ,db: Session):
    pmenu=db.query(menu).filter(menu.id==menu_id).first()
    if pmenu is None:
        return None
    pmenu.menu_name=put_menu.menu_name
    pmenu.time=put_menu.time
    db.commit()
    db.refresh(pmenu)
    return pmenu

def get_no_idea(db: Session):
    noidae1=db.query(menu).filter(menu.time >= date.today(), menu.time <= date.today()+timedelta(days=6)).order_by(menu.time).all()
    return noidae1

def menu_dict(menu_list: list, db: Session):
    menudict={}
    for i in menu_list:
        namemenu=read_one_name(i.rest_id,db).rest_name
        if i.time not in menudict:
            menudict[i.time] = {}
        if namemenu not in menudict[i.time]:
            menudict[i.time][namemenu]=[]
        menudict[i.time][namemenu].append(i.menu_name)
    menulist=[]
    for days, rests in menudict.items():
        no_idea_list=[]
        for res, menus2 in rests.items():
            resu=menu_oneday(rest_name=res, menus=menus2)
            no_idea_list.append(resu)
        resu2=menu_resoneday(time=days, rests=no_idea_list)
        menulist.append(resu2)
    return menulist

def select_one(menureq, db: Session):
    tname=get_name2(menureq.name, db)
    if tname is None:
        return None
    tlist=[]
    for i in menureq.menuname:
        no_idea=menu(rest_id=tname.id, menu_name=i, time=menureq.time)
        db.add(no_idea)
        tlist.append(no_idea)
    db.commit()
    for j in tlist:
        db.refresh(j)
    return tlist

def find_user(user_name, db: Session):
    uname=db.query(User).filter(User.username==user_name).first()
    if uname is None:
        return None
    return uname

def ensure_admin(username, hashed_password, db: Session):
    # 환경변수의 관리자 계정을 DB에 반영 (없으면 생성, 있으면 비밀번호 해시 갱신)
    admin=find_user(username, db)
    if admin is None:
        db.add(User(username=username, hashed_password=hashed_password))
    else:
        admin.hashed_password=hashed_password
    db.commit()

def tokencheck(form_date, db: Session):
    res=find_user(form_date.username, db)
    if res is None:
        return None
    res_pw=checkhashed_(form_date.password, res.hashed_password)
    if not res_pw:
        return None
    res_jwt=check_jwt(form_date.username)
    return res_jwt