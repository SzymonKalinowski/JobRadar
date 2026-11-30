# STATUS.md

Żywy dziennik stanu prac. Czytany **przed** każdym nowym taskiem, aktualizowany **w trakcie** i **po** każdym tasku (patrz `RULES.md` §F).

Etap roadmapy (§16 `PROJECT_SPEC.md`): M0 (start projektu)

## W toku
- (nic)

## Zrobione
- Spisano `PROJECT_SPEC.md`, `RULES.md`, `CLAUDE.md`.

- M0 + UI Shell: infra (Docker, compose, Caddy, Makefile), backend (core, migracja 0001, API, worker heartbeat, 26 testów), frontend (React, 4 widoki, tryb demo), README. Zweryfikowane: ruff, format, mypy --strict core, pytest, npm lint/typecheck/build.

## Do zrobienia (następne kroki)
- Zweryfikować na żywym Dockerze: `docker compose up --build`, migrację 0001 na Postgresie, zapytania `list_offers`/`get_stats`, build obrazów (nie sprawdzone, docker daemon nie działał).
- Typy frontu ręczne (`src/api/types.ts`), przejść na `openapi-typescript` (RULES C).
- `SITE_ADDRESS` (Caddy, HTTPS) nie jest w `.env.example` (§14 dosłownie); decyzja właściciela, czy dopisać.
- M1: collector Useme.

## Blokery / otwarte pytania
- (brak)

## Dziennik
<!-- Najnowsze na górze. Format: YYYY-MM-DD: co zrobiono, na czym stanęło, co dalej. -->
- 2026-11-30: M0 + UI Shell gotowy (infra, backend, frontend, README). Następny krok: weryfikacja na żywym Dockerze, potem M1.
- 2026-11-30: Dodano ten plik i zasadę prowadzenia stanu prac.
