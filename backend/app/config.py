"""Application configuration loaded from environment variables."""

import base64
from pydantic import field_validator
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # DataForSEO
    dataforseo_email: str = ""
    dataforseo_password: str = ""

    # PostgreSQL
    database_url: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/semrush_clone"

    @field_validator("database_url", mode="before")
    def adjust_database_url(cls, v: str) -> str:
        if isinstance(v, str):
            if v.startswith("postgres://"):
                v = v.replace("postgres://", "postgresql://", 1)
            if v.startswith("postgresql://"):
                v = v.replace("postgresql://", "postgresql+asyncpg://", 1)
        return v


    # CORS
    cors_origins: str = "http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173,http://127.0.0.1:8000"

    # Authentication
    admin_email: str = "admin@semrush.com"
    admin_password: str = "admin123"
    jwt_secret: str = "CHANGE_ME_IN_PRODUCTION_TO_A_SECURE_SECRET"
    jwt_algorithm: str = "HS256"
    jwt_access_token_expire_minutes: int = 1440 # 24 hours

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"

    @property
    def dataforseo_auth_header(self) -> str:
        """Build Base64 Authorization header for DataForSEO."""
        credentials = f"{self.dataforseo_email}:{self.dataforseo_password}"
        encoded = base64.b64encode(credentials.encode()).decode()
        return f"Basic {encoded}"

    @property
    def cors_origin_list(self) -> list[str]:
        # Strip spaces, quotes, and trailing slashes to prevent common CORS misconfigurations
        return [o.strip(' "\'').rstrip('/') for o in self.cors_origins.split(",") if o.strip()]


settings = Settings()
