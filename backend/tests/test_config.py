from pathlib import Path

import pytest

from jobradar.core.config import Settings, load_profile

PROFILE = """
owner:
  summary: "Backend dev"
  languages: [pl, en]
  hourly_rate_pln: 120
  min_project_pln: 300
  max_hours_per_project: 40
freelance:
  include_keywords: [python]
  exclude_keywords: [logo]
  min_budget_pln: 300
job:
  include_keywords: [python]
  exclude_keywords: [php]
  min_salary_pln_month: 8000
  remote_only: false
  locations: [Warszawa, Remote]
notifications:
  min_score: 70
"""


def test_load_profile_parses_all_sections(tmp_path: Path):
    p = tmp_path / "profile.yaml"
    p.write_text(PROFILE, encoding="utf-8")
    prof = load_profile(p)
    assert prof.owner.hourly_rate_pln == 120
    assert prof.freelance.exclude_keywords == ["logo"]
    assert prof.job.locations == ["Warszawa", "Remote"]
    assert prof.notifications.min_score == 70


def test_dry_run_defaults_to_true(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.delenv("DRY_RUN", raising=False)
    assert Settings(_env_file=None).dry_run is True  # type: ignore[call-arg]


def test_secrets_empty_by_default(monkeypatch: pytest.MonkeyPatch):
    for k in ("ANTHROPIC_API_KEY", "TELEGRAM_BOT_TOKEN", "SESSION_SECRET"):
        monkeypatch.delenv(k, raising=False)
    s = Settings(_env_file=None)  # type: ignore[call-arg]
    assert s.anthropic_api_key == s.telegram_bot_token == s.session_secret == ""
    assert s.profile_path == "config/profile.yaml"
