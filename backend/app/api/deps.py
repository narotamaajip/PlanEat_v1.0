from fastapi import Depends
from sqlmodel import Session
from ..core.database import engine

def get_session():
    with Session(engine) as session:
        yield session

# Dummy get_current_user for MVP
def get_current_user():
    # In a real application, you'd extract token and fetch user
    # For MVP, we will assume user_id=1 exists
    return 1
