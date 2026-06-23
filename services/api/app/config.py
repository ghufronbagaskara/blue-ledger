from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql://bleledger:bleledger@localhost:5433/bleledger"
    jwt_secret: str = "dev-secret-change-me"
    jwt_alg: str = "HS256"
    jwt_expire_min: int = 60 * 24 * 7  # 7 days
    cors_origins: str = "http://localhost:3000"

    # Phase 5 — Copilot LLM. Groq free tier (OpenAI-compatible). Groq has no
    # embeddings endpoint, so retrieval is keyword-based; Groq only generates.
    # Empty key → extractive answers from the matched chunks (offline-safe).
    groq_api_key: str = ""
    groq_model: str = "openai/gpt-oss-120b"  # fallback: llama-3.3-70b-versatile


settings = Settings()
