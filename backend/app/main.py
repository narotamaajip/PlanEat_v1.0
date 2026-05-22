from fastapi import FastAPI
from sqlmodel import SQLModel
from fastapi.middleware.cors import CORSMiddleware
from .core.config import settings
from .core.database import engine
from .api.routes import api_router
# Import all models to ensure they are registered with SQLModel before create_all
from .models import user, meal, manifest

app = FastAPI(title=settings.PROJECT_NAME)

# Set up CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:5175", "http://127.0.0.1:5175"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def on_startup():
    SQLModel.metadata.create_all(engine)

app.include_router(api_router, prefix="/api")

@app.get("/")
def root():
    return {"message": "Welcome to PlanEat API"}