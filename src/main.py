from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from contextlib import asynccontextmanager

from src.database import engine
from src.models import Base
from src.routers.auth import router as auth_router
from src.routers.application import router as application_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield

app = FastAPI(
    title='Applications App',
    version='1.0.0',
    lifespan=lifespan
)

app.add_middleware(CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

app.include_router(application_router)
app.include_router(auth_router)

@app.get("/health")
def health_check():
    return {"status": "ok"}
