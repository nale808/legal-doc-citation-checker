from pathlib import Path
from pydantic_settings import BaseSettings

_ENV_FILE = Path(__file__).parent / ".env"


class Settings(BaseSettings):
    courtlistener_api_token: str = ""
    tavily_api_key: str = ""
    anthropic_api_key: str = ""
    max_file_size_mb: int = 20
    cors_origins: str = "http://localhost:5173"
    job_ttl_seconds: int = 3600

    class Config:
        env_file = str(_ENV_FILE)


settings = Settings()
