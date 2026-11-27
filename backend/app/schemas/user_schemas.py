from pydantic import BaseModel

class User_req(BaseModel):
    username:str
    password:str
class User_res(BaseModel):
    id:int
    username:str
    model_config={"from_attributes":True}