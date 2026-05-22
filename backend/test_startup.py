from app.main import app
from app.core.database import engine
from sqlmodel import SQLModel

print("App loaded successfully.")
print("Creating tables...")
SQLModel.metadata.create_all(engine)
print("Tables created.")
