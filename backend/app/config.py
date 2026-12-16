from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    database_url: str = "sqlite:///./vasco.db"
    google_client_id: str = ""
    admin_email: str = ""
    jwt_secret: str = ""
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173,https://vascheckin.vercel.app,https://vasco-match-tracker.vercel.app"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()