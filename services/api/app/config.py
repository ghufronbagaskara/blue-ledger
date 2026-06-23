from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql://bleledger:bleledger@localhost:5433/bleledger"
    jwt_secret: str = "dev-secret-change-me"
    jwt_alg: str = "HS256"
    jwt_expire_min: int = 60 * 24 * 7  # 7 days
    cors_origins: str = "http://localhost:3000"


settings = Settings()
