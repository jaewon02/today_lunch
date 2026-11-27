from pydantic import BaseModel

class restReq(BaseModel):
    rest_name: str

class restRes(BaseModel):
    id:int
    rest_name:str
    model_config={"from_attributes":True}