from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import Optional

class Settings(BaseSettings):
    PROJECT_NAME: str = "PlanEat Backend"
    DATABASE_URL: str = "sqlite:///./planeat.db" # Using SQLite for local dev/testing
    GROQ_API_KEY: Optional[str] = None

    model_config = SettingsConfigDict(env_file=".env")

settings = Settings()
