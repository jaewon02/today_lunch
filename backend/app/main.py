from fastapi import FastAPI
import uvicorn
from router.router import router
from fastapi.middleware.cors import CORSMiddleware

app=FastAPI(title="집가고싶당")
app.include_router(router, prefix="/api")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://your-frontend-domain"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

if __name__ == "__main__":
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)