from sqlmodel import create_engine, Session
from .config import settings

# In a real production app, use PostgreSQL like:
# "postgresql://user:password@localhost/dbname"
engine = create_engine(settings.DATABASE_URL, echo=True)

def get_session():
    with Session(engine) as session:
        yield session
