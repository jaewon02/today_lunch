from pydantic import BaseModel
from datetime import date 

class req_menu(BaseModel):
    menu_name:str
    time:date

class res_menu(BaseModel):
    id:int
    rest_id:int
    menu_name:str
    time: date
    model_config={"from_attributes":True}

class menu_oneday(BaseModel):
    rest_name:str
    menus:list[str]

class menu_resoneday(BaseModel):
    time:date
    rests:list[menu_oneday]

class menuoneorder_req(BaseModel):
    name:str
    time:date
    menuname:list[str]