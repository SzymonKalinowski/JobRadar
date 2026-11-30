from functools import lru_cache
from pathlib import Path

import yaml
from pydantic import BaseModel, Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql+asyncpg://jobradar:jobradar@db:5432/jobradar"
    anthropic_api_key: str = ""
    ai_model: str = "claude-haiku-5-5"
    ai_daily_budget_usd: float = 1.0
    telegram_bot_token: str = ""
    telegram_chat_id: str = ""
    admin_password_hash: str = ""
    session_secret: str = ""
    public_base_url: str = "https://radar.example.com"
    dry_run: bool = True
    useme_email: str = ""
    useme_password: str = ""
    log_level: str = "INFO"
    profile_path: str = "config/profile.yaml"


@lru_cache
def get_settings() -> Settings:
    return Settings()


class Owner(BaseModel):
    summary: str = ""
    languages: list[str] = Field(default_factory=list)
    hourly_rate_pln: float = 0
    min_project_pln: float = 0
    max_hours_per_project: float = 0


class FreelanceFilters(BaseModel):
    include_keywords: list[str] = Field(default_factory=list)
    exclude_keywords: list[str] = Field(default_factory=list)
    min_budget_pln: float = 0


class JobFilters(BaseModel):
    include_keywords: list[str] = Field(default_factory=list)
    exclude_keywords: list[str] = Field(default_factory=list)
    min_salary_pln_month: float = 0
    remote_only: bool = False
    locations: list[str] = Field(default_factory=list)


class Notifications(BaseModel):
    min_score: int = 70


class Profile(BaseModel):
    owner: Owner = Field(default_factory=Owner)
    freelance: FreelanceFilters = Field(default_factory=FreelanceFilters)
    job: JobFilters = Field(default_factory=JobFilters)
    notifications: Notifications = Field(default_factory=Notifications)


def load_profile(path: str | Path) -> Profile:
    with Path(path).open(encoding="utf-8") as f:
        data = yaml.safe_load(f) or {}
    return Profile.model_validate(data)
