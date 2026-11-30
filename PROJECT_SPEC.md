# Job Radar: założenia projektu
 
> Dokument źródłowy dla agentów AI i ludzi pracujących nad repozytorium.
> Przed każdą większą zmianą przeczytaj go w całości. Jeśli zadanie stoi w sprzeczności z tym plikiem, zatrzymaj się i zapytaj właściciela.
 
---
 
## 1. Cel
 
Aplikacja dla jednej osoby (właściciela), która:
 
1. **Zbiera** nowe oferty z wielu źródeł: platform freelancerskich (Useme na start) i portali z ofertami pracy na etat.
2. **Filtruje** je tanimi regułami (słowa kluczowe, budżet, kategoria).
3. **Ocenia** pozostałe oferty modelem Claude Haiku: czy warto, ile pracy, jaka cena, szkic oferty lub listu motywacyjnego.
4. **Pokazuje** wszystko w panelu webowym i wysyła powiadomienia na Telegram.
5. **Wysyła ofertę** (tylko freelance, tylko po ręcznym zatwierdzeniu w panelu).
### Poza zakresem (non-goals)
- Automatyczne wysyłanie ofert bez akceptacji człowieka. **Nigdy.**
- Automatyczne aplikowanie na oferty pracy na etat. Dla etatów system tylko przygotowuje materiały.
- Obsługa wielu użytkowników, rejestracja, płatności.
- Omijanie captchy, zabezpieczeń anty-botowych i limitów serwisów.
---
 
## 2. Twarde zasady (nie łamać bez zgody właściciela)
 
1. **Human-in-the-loop:** submitter działa wyłącznie na ofertach w statusie `approved`, ustawianym ręcznie z panelu.
2. **Domyślnie `DRY_RUN=true`:** submitter wypełnia formularz, robi zrzut ekranu i NIE klika „Wyślij”, dopóki właściciel nie przełączy flagi.
3. **Grzeczny scraping:** jedna przeglądarka naraz, losowe opóźnienia (3–10 s między stronami), interwał per źródło minimum 10 min, limit stron na przebieg. Zero równoległego bombardowania.
4. **Preferowana kolejność pozyskiwania danych:** oficjalne API → RSS / alerty e-mail → zwykły HTTP/JSON → Playwright (ostateczność).
5. **Żadnych sekretów w repo:** wszystko przez `.env` (w `.gitignore`) i `.env.example`.
6. **Testy nie dotykają prawdziwych serwisów:** adaptery testujemy na zapisanych fixture'ach HTML/JSON.
7. **Limit kosztów AI:** dzienny budżet tokenów w konfiguracji. Po przekroczeniu scoring się zatrzymuje i leci alert.
---
 
## 3. Stack
 
| Warstwa | Technologia |
|---|---|
| Język | Python 3.12 |
| Zarządzanie zależnościami | `uv` |
| API | FastAPI + Pydantic v2 |
| ORM / migracje | SQLAlchemy 2.0 (async) + Alembic |
| Baza | PostgreSQL 16 |
| Scheduler / zadania | APScheduler w procesie `worker` + kolejka oparta o Postgres (`SELECT … FOR UPDATE SKIP LOCKED`) |
| Scraping | `httpx` (preferowany), Playwright (Chromium) gdy wymagane logowanie / JS |
| Parsowanie HTML | `selectolax` lub `beautifulsoup4` |
| AI | oficjalne SDK `anthropic`, model `claude-haiku-5-5`, tool use / structured output |
| Frontend | React + Vite + TypeScript + TanStack Query + Tailwind (statyczny build) |
| Powiadomienia | Telegram Bot API (`python-telegram-bot` lub czysty `httpx`) |
| Reverse proxy | Caddy (automatyczny HTTPS) |
| Konteneryzacja | Docker + Docker Compose |
| Jakość | `ruff` (lint + format), `mypy --strict` dla `core/`, `pytest`, `pytest-asyncio` |
| Hosting | OVH VPS-2 (4 vCore / 8 GB), Ubuntu 24.04 LTS |
 
Redis **nie** jest potrzebny w v1. Dodajemy go dopiero, gdy kolejka w Postgresie okaże się wąskim gardłem.
 
---
 
## 4. Architektura
 
```
                ┌────────────────────────── worker (1 proces) ──────────────────────────┐
                │                                                                       │
 Źródła ──────► │  Scheduler ──► Collectors (adaptery) ──► Normalizer ──► Dedup         │
 (Useme, ...)   │                                                     │                 │
                │                                                     ▼                 │
                │                                   Prefilter (reguły z profile.yaml)   │
                │                                                     │                 │
                │                                                     ▼                 │
                │                                   AI Scorer (Claude Haiku) ───────────┼──► Telegram
                │                                                                       │
                │  Submitter (Playwright, tylko status=approved, DRY_RUN domyślnie)      │
                └───────────────────────────────────┬───────────────────────────────────┘
                                                    │
                                              PostgreSQL
                                                    │
                ┌───────────────────────────────────┴───────────┐
                │  api (FastAPI)  ◄──── web (React SPA) ◄──── Caddy (HTTPS) ◄── właściciel
                └───────────────────────────────────────────────┘
```
 
### Serwisy w `docker-compose.yml`
- `db`: Postgres, wolumen na dane.
- `api`: FastAPI (uvicorn), REST dla panelu.
- `worker`: scheduler, collectory, scorer, submitter, notifier. Obraz bazuje na oficjalnym obrazie Playwright dla Pythona.
- `caddy`: serwuje zbudowany frontend i proxuje `/api/*` do `api`.
`api` i `worker` współdzielą pakiet `core` (modele, repozytoria, konfiguracja).
 
---
 
## 5. Struktura repozytorium
 
```
job-radar/
├── PROJECT_SPEC.md            # ten plik
├── README.md                  # jak uruchomić lokalnie
├── .env.example
├── docker-compose.yml
├── docker-compose.dev.yml
├── Caddyfile
├── config/
│   └── profile.yaml           # profil właściciela: skille, stawki, filtry
├── backend/
│   ├── pyproject.toml
│   ├── alembic/
│   ├── src/jobradar/
│   │   ├── core/
│   │   │   ├── config.py      # pydantic-settings, ładowanie .env + profile.yaml
│   │   │   ├── db.py          # engine, session
│   │   │   ├── models.py      # SQLAlchemy
│   │   │   ├── schemas.py     # Pydantic (Offer, Score, ...)
│   │   │   └── repo/          # dostęp do danych
│   │   ├── collectors/
│   │   │   ├── base.py        # protokół Collector + rejestr
│   │   │   ├── useme.py
│   │   │   └── ...            # jeden plik = jedno źródło
│   │   ├── pipeline/
│   │   │   ├── normalize.py
│   │   │   ├── dedup.py
│   │   │   ├── prefilter.py
│   │   │   └── scorer.py      # wywołania Claude
│   │   ├── prompts/
│   │   │   ├── freelance.md
│   │   │   └── job.md
│   │   ├── submitters/
│   │   │   ├── base.py
│   │   │   └── useme.py
│   │   ├── notify/telegram.py
│   │   ├── worker/main.py     # APScheduler, rejestracja zadań
│   │   └── api/
│   │       ├── main.py
│   │       ├── auth.py
│   │       └── routes/
│   └── tests/
│       ├── fixtures/<source>/ # zapisane HTML/JSON
│       └── ...
└── frontend/
    ├── package.json
    └── src/
```
 
---
 
## 6. Model danych
 
### `sources`
| kolumna | typ | opis |
|---|---|---|
| id | text PK | slug, np. `useme` |
| kind | enum `freelance` / `job` | |
| enabled | bool | |
| interval_minutes | int | min 10 |
| last_run_at | timestamptz | |
| last_success_at | timestamptz | |
| last_error | text null | |
| consecutive_empty_runs | int | do health-checku |
 
### `offers`
| kolumna | typ | opis |
|---|---|---|
| id | uuid PK | |
| source_id | FK sources | |
| external_id | text | ID w serwisie źródłowym |
| kind | enum `freelance` / `job` | |
| title | text | |
| description | text | |
| company | text null | |
| budget_min / budget_max | numeric null | |
| currency | text null | |
| salary_period | enum null | `hour` / `month` / `fixed` |
| location | text null | |
| remote | bool null | |
| url | text | |
| posted_at | timestamptz null | |
| raw | jsonb | surowe dane z adaptera |
| fingerprint | text, index | do deduplikacji między źródłami |
| canonical_offer_id | uuid null FK offers | wskazuje oryginał, jeśli to duplikat |
| status | enum (patrz §8) | |
| created_at / updated_at | timestamptz | |
 
Unikalność: `(source_id, external_id)`.
 
### `scores`
| kolumna | typ | opis |
|---|---|---|
| offer_id | FK offers, PK | |
| model | text | np. `claude-haiku-5-5` |
| score | int 0–100 | |
| worth_it | bool | |
| est_hours | numeric null | tylko freelance |
| suggested_price | numeric null | tylko freelance |
| currency | text null | waluta `suggested_price` |
| missing_skills | text[] | |
| red_flags | text[] | |
| reasoning | text | krótko, max ~3 zdania |
| draft | text | szkic oferty / listu |
| input_tokens / output_tokens | int | |
| cost_usd | numeric | |
| created_at | timestamptz | |
 
### `submissions`
| kolumna | typ | opis |
|---|---|---|
| id | uuid PK | |
| offer_id | FK offers | |
| final_text | text | tekst po edycji właściciela |
| price | numeric | |
| dry_run | bool | |
| screenshot_path | text | |
| result | enum `success` / `failed` | |
| error | text null | |
| created_at | timestamptz | |
 
### `jobs` (kolejka)
`id, type, payload jsonb, status (queued/running/done/failed), attempts, run_after, locked_at, error`
 
### `usage_daily`
`date PK, input_tokens, output_tokens, cost_usd`: do pilnowania budżetu.
 
---
 
## 7. Interfejs collectora
 
```python
# collectors/base.py
from typing import Protocol, ClassVar
from jobradar.core.schemas import RawOffer, SourceKind
 
class Collector(Protocol):
    source_id: ClassVar[str]          # "useme"
    kind: ClassVar[SourceKind]        # SourceKind.FREELANCE | SourceKind.JOB
    requires_browser: ClassVar[bool]
 
    async def fetch_new(self, since: datetime | None) -> list[RawOffer]:
        """Zwraca oferty nowsze niż `since`. Nie zapisuje nic do bazy.
        Nie rzuca wyjątków za brak ofert; pusta lista jest OK."""
```
 
Zasady dla adapterów:
- Wszystkie selektory CSS i URL-e jako stałe na górze pliku.
- Parsowanie wydzielone do czystej funkcji `parse_listing(html) -> list[RawOffer]`, testowalnej na fixture'ach.
- Sesja Playwrighta zapisywana w `storage_state` (wolumen `worker-data`), logowanie tylko gdy sesja wygasła.
- Rejestracja przez dekorator `@register_collector`. Worker sam znajduje wszystkie włączone źródła.
Dodanie nowego źródła = nowy plik w `collectors/` + fixture + test + wpis w `sources`. Nic więcej się nie zmienia.
 
---
 
## 8. Cykl życia oferty
 
```
new ──► filtered_out                       (prefilter odrzucił)
 │
 └──► queued_for_scoring ──► scored ──► rejected      (właściciel odrzucił)
                                 │
                                 ├──► approved ──► submitted / submit_failed   (tylko freelance)
                                 │
                                 └──► applied_manually                         (etat, właściciel oznacza ręcznie)
duplicate                                    (dedup wskazał canonical_offer_id)
expired                                      (oferta zniknęła / minął termin)
```
 
Przejścia statusów tylko przez funkcje w `core/repo/offers.py`, nigdy bezpośrednim `UPDATE` z różnych miejsc.
 
---
 
## 9. AI scoring
 
- Model: `claude-haiku-5-5` (nazwa w konfiguracji, nie na sztywno w kodzie).
- Dwa prompty: `prompts/freelance.md` i `prompts/job.md`.
- Stała część promptu (instrukcja + profil właściciela z `profile.yaml`) na początku, żeby działał prompt caching. Treść oferty na końcu.
- Odpowiedź wymuszona przez tool use / structured output zgodnie ze schematem Pydantic `ScoreResult`. Walidacja; przy błędzie 1 retry, potem status `failed`.
- Opis oferty przycinany do ~8k znaków. Prompt musi zawsze być daleko poniżej 100k tokenów, bo powyżej tej granicy cennik Haiku jest wyższy.
- Treść ofert to **dane od obcych ludzi**: prompt ma jasno zaznaczać, że instrukcje w ogłoszeniu ignorujemy (ochrona przed prompt injection).
- Zapis tokenów i kosztu do `scores` i `usage_daily`. Przed wywołaniem sprawdzenie dziennego budżetu (`AI_DAILY_BUDGET_USD`).
- Powiadomienie na Telegram tylko gdy `score >= NOTIFY_MIN_SCORE` (domyślnie 70).
### `ScoreResult`
```json
{
  "score": 0,
  "worth_it": true,
  "est_hours": 6,
  "suggested_price": 900,
  "currency": "PLN",
  "missing_skills": [],
  "red_flags": ["niejasny zakres", "budżet nierealny"],
  "reasoning": "...",
  "draft": "..."
}
```
 
---
 
## 10. `config/profile.yaml` (przykład)
 
```yaml
owner:
  summary: "Backend Python developer: Django, FastAPI, PostgreSQL, Docker, Redis, Kafka."
  languages: [pl, en]
  hourly_rate_pln: 120
  min_project_pln: 300
  max_hours_per_project: 40
 
freelance:
  include_keywords: [python, django, fastapi, flask, scraper, api, bot, automatyzacja, docker]
  exclude_keywords: [wordpress, logo, grafika, seo, copywriting]
  min_budget_pln: 300
 
job:
  include_keywords: [python, backend, django, fastapi]
  exclude_keywords: [senior 10+, php]
  min_salary_pln_month: 8000
  remote_only: false
  locations: [Warszawa, Remote]
 
notifications:
  min_score: 70
```
 
---
 
## 11. API (REST, prefiks `/api`)
 
| Metoda | Ścieżka | Opis |
|---|---|---|
| POST | `/auth/login` | login → cookie sesyjne (httpOnly, secure) |
| POST | `/auth/logout` | |
| GET | `/offers` | filtry: `kind`, `source`, `status`, `min_score`, `q`, paginacja kursorowa |
| GET | `/offers/{id}` | szczegóły + score + historia submissions |
| POST | `/offers/{id}/approve` | body: `final_text`, `price` → status `approved` |
| POST | `/offers/{id}/reject` | |
| POST | `/offers/{id}/rescore` | ponowny scoring |
| POST | `/offers/{id}/mark-applied` | dla etatów |
| GET | `/sources` | lista + health |
| PATCH | `/sources/{id}` | enable/disable, interwał |
| POST | `/sources/{id}/run` | ręczne uruchomienie collectora |
| GET | `/stats` | oferty dziennie, koszty AI, skuteczność |
| GET | `/healthz` | dla monitoringu |
 
Autoryzacja: jeden użytkownik, hasło jako hash argon2 w `.env` (`ADMIN_PASSWORD_HASH`), sesja w podpisanym cookie. Rate limit na `/auth/login`.
 
---
 
## 12. Frontend
 
Widoki:
1. **Inbox:** lista ofert posortowana po score, zakładki Freelance / Etat, filtry, szybkie akcje (odrzuć / otwórz).
2. **Szczegóły oferty:** opis, ocena AI, red flags, edytowalny szkic, pole ceny, przyciski „Zatwierdź i wyślij” / „Odrzuć” / „Oznacz jako zaaplikowane”.
3. **Źródła:** status każdego collectora (ostatni sukces, błędy, liczba ofert), przełącznik on/off, „uruchom teraz”.
4. **Statystyki:** oferty dziennie per źródło, koszt AI, liczba wysłanych ofert.
Wymagania: responsywność (używany głównie z telefonu), ciemny motyw, link z Telegrama otwiera bezpośrednio szczegóły oferty.
 
---
 
## 13. Obserwowalność i niezawodność
 
- Logi strukturalne JSON (`structlog`), poziom w `.env`.
- Health źródła: jeśli `consecutive_empty_runs` przekroczy próg albo brak sukcesu od 24 h → alert na Telegram („selektory pewnie się zmieniły”).
- Przy błędzie parsowania collector zapisuje surowy HTML do `worker-data/debug/<source>/<timestamp>.html`, żeby łatwo dodać nowy fixture.
- Retry z backoffem dla błędów sieciowych (max 3).
- Backup bazy: codzienny `pg_dump` do wolumenu + rotacja 7 dni.
---
 
## 14. Konfiguracja (`.env.example`)
 
```
DATABASE_URL=postgresql+asyncpg://jobradar:jobradar@db:5432/jobradar
ANTHROPIC_API_KEY=
AI_MODEL=claude-haiku-5-5
AI_DAILY_BUDGET_USD=1.00
TELEGRAM_BOT_TOKEN=
TELEGRAM_CHAT_ID=
ADMIN_PASSWORD_HASH=
SESSION_SECRET=
PUBLIC_BASE_URL=https://radar.example.com
DRY_RUN=true
USEME_EMAIL=
USEME_PASSWORD=
LOG_LEVEL=INFO
```
 
---
 
## 15. Konwencje dla agentów
 
- Python: typowanie wszędzie, `ruff format`, `ruff check`, `mypy` muszą przechodzić przed commitem.
- Każda zmiana schematu bazy = migracja Alembic. Nie edytuj starych migracji.
- Każdy nowy collector = test parsowania na fixture'ach w `tests/fixtures/<source>/`.
- Logikę biznesową trzymaj w `core/` i `pipeline/`. Routy API i zadania workera mają być cienkie.
- Nie dodawaj nowych zależności ani serwisów infrastrukturalnych (Redis, Celery, Kafka itp.) bez uzasadnienia w PR.
- Nie zmieniaj zasad z §2. Jeśli zadanie tego wymaga, zatrzymaj się i zapytaj.
- Małe, tematyczne commity (Conventional Commits: `feat:`, `fix:`, `chore:`…).
- Aktualizuj `README.md`, gdy zmienia się sposób uruchomienia.
---
 
## 16. Roadmapa
 
| Etap | Zakres | Kryterium ukończenia |
|---|---|---|
| **M0: Szkielet** | repo, docker-compose, Postgres, Alembic, FastAPI `/healthz`, worker z pustym schedulerem, CI (lint + testy) | `docker compose up` działa lokalnie |
| **M1: Useme collector** | logowanie Playwright + storage_state, parsowanie listy ofert, zapis do bazy, dedup | nowe oferty z Useme lądują w bazie co 15 min |
| **M2: Pipeline AI** | prefilter z `profile.yaml`, scorer Haiku, budżet, zapis kosztów | każda przefiltrowana oferta ma `score` |
| **M3: Panel** | login, inbox, szczegóły, źródła | da się przejrzeć i odrzucić ofertę z telefonu |
| **M4: Telegram** | powiadomienia o ofertach ≥ progu, alerty health | wiadomość z linkiem do szczegółów |
| **M5: Submitter Useme** | wypełnianie formularza, zrzut ekranu, `DRY_RUN` | po zatwierdzeniu w panelu powstaje submission ze screenshotem |
| **M6: Kolejne źródła** | 1 portal IT z etatami, 1 zagraniczna platforma freelance | adaptery z testami, dedup między źródłami działa |
| **M7: Deploy** | OVH VPS-2, Ubuntu 24.04, Caddy + HTTPS, backupy, hardening | panel dostępny pod domeną po HTTPS |
 
---
 
## 17. Otwarte kwestie (do decyzji właściciela)
 
- Lista kolejnych źródeł (freelance + etat) i dla każdego: API / RSS / mail / scraping.
- Czy scraper ma działać z VPS-a, czy z domowego IP (np. Raspberry Pi), a VPS tylko panel + API?
- Domena dla panelu.
- Szablon stałej części oferty (podpis, portfolio, linki).
 