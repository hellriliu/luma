from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Настройки из переменных окружения (имена полей = имена переменных, без учёта регистра)."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    firebase_project_id: str | None = None
    cors_allowed_origins: str = "http://localhost:3000"
    cold_start_min_listens: int = 10
    recommendations_size: int = 30
    kmeans_k_min: int = 2
    kmeans_k_max: int = 8
    # Сколько последних прослушиваний учитывать при расчёте профиля пользователя
    profile_listens_limit: int = 1000

    @property
    def cors_origins(self) -> list[str]:
        return [o.strip() for o in self.cors_allowed_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
