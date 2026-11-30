<div align="center">

# 📡 Job Radar

**Osobisty radar ofert pracy i zleceń.** Zbiera, filtruje, ocenia AI i pokazuje tylko to, co warto zobaczyć.

![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-Vite%20%2B%20TS-61DAFB?logo=react&logoColor=black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)
![Status](https://img.shields.io/badge/etap-M0%20szkielet-orange)

</div>

---

## O projekcie

Job Radar to aplikacja dla **jednej osoby**. Zbiera oferty z platform freelancerskich (na start Useme) i portali z ofertami pracy, odsiewa je regułami, ocenia modelem **Claude Haiku** i pokazuje w panelu webowym z powiadomieniami na Telegram.

> 🛑 **Człowiek decyduje.** Oferty freelance są wysyłane wyłącznie po ręcznym zatwierdzeniu właściciela. `DRY_RUN=true` jest domyślne.

```
 źródła ──► collectory ──► normalizacja ──► dedup ──► prefiltr ──► scoring AI ──► panel + Telegram
                                                                                      │
                                                          ręczne zatwierdzenie ◄──────┘
```

## Stan prac

Aktualny etap: **M0 (szkielet)**.

| Element | Status |
|---|---|
| API (`/api/healthz`, `/offers`, `/sources`, `/stats`) | ✅ |
| Worker (heartbeat co minutę) | ✅ |
| Panel: Inbox, Źródła, Statystyki, tryb demo | ✅ |
| Collectory | ⏳ |
| Scoring AI | ⏳ |
| Powiadomienia Telegram | ⏳ |
| Submitter (Playwright) | ⏳ |

Szczegóły: [`docs/STATUS.md`](docs/STATUS.md), roadmapa: [`PROJECT_SPEC.md`](PROJECT_SPEC.md).

## Stack

- **Backend:** Python, FastAPI, SQLAlchemy, Alembic, APScheduler, `uv`
- **Frontend:** React, Vite, TypeScript, TanStack Query, Tailwind
- **Baza:** PostgreSQL
- **Infrastruktura:** Docker Compose, Caddy (reverse proxy, automatyczny HTTPS)
- **AI:** Claude Haiku (scoring ofert), prompty w `backend/src/jobradar/prompts/`

## Szybki start (Docker)

Wymagania: Docker z Compose v2.

```bash
cp .env.example .env
cp config/profile.example.yaml config/profile.yaml   # i dostosuj do siebie
```

Wygeneruj `SESSION_SECRET` i wklej do `.env`:

```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Wygeneruj `ADMIN_PASSWORD_HASH` (argon2) i wklej do `.env`:

```bash
uv run --with argon2-cffi python -c "import getpass; from argon2 import PasswordHasher; print(PasswordHasher().hash(getpass.getpass('Haslo: ')))"
```

> Logowanie do panelu pojawi się w M3, na razie obie zmienne nie są używane. Jeśli hasz zawiera `$`, a Compose ostrzega o zmiennych, ujmij wartość w apostrofy.

Uruchom:

```bash
docker compose up --build
```

Tryb deweloperski (port bazy 5432 na hoście, `--reload` w API):

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build
```

Panel: <http://localhost> · Health API: <http://localhost/api/healthz>

Na produkcji ustaw w `.env` `SITE_ADDRESS=twoja.domena` (Caddy załatwi HTTPS).

## Praca bez Dockera

```bash
# backend (katalog backend/)
uv sync
uv run ruff check . && uv run ruff format --check . && uv run mypy --strict src/jobradar/core && uv run pytest

# frontend (katalog frontend/)
npm install
npm run dev        # proxy /api -> localhost:8000
npm run lint && npm run typecheck && npm run build
```

Skróty: `make up`, `make down`, `make logs`, `make lint`, `make test`.

## Struktura repo

```
backend/src/jobradar/
  core/         config, baza, modele, repozytoria
  collectors/   jeden plik = jedno źródło ofert
  pipeline/     normalizacja, dedup, prefiltr, scoring AI
  prompts/      prompty do Claude (markdown)
  submitters/   wysyłka ofert (Playwright)
  notify/       Telegram
  worker/       scheduler
  api/          FastAPI, cienkie routy
frontend/       panel (React + Vite)
config/         profile.example.yaml (wzór), własny profile.yaml jest w .gitignore
docs/           stan prac
```

## Dokumentacja

| Plik | Zawartość |
|---|---|
| [`PROJECT_SPEC.md`](PROJECT_SPEC.md) | architektura, model danych, roadmapa |
| [`RULES.md`](RULES.md) | zasady twarde i konwencje kodu |
| [`CLAUDE.md`](CLAUDE.md) | instrukcje dla agentów AI |
| [`docs/STATUS.md`](docs/STATUS.md) | co w toku, co zrobione |

## Bezpieczeństwo

Sekrety (`.env`, `storage_state*`, dumpy bazy) są w `.gitignore` i nigdy nie trafiają do repo. W repo jest tylko [`.env.example`](.env.example).
