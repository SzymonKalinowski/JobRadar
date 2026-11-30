# CLAUDE.md

Instrukcje dla agentów AI pracujących w tym repozytorium.

## Zanim zaczniesz

0. Przeczytaj **`docs/STATUS.md`**: co jest w toku, co zrobione, na czym skończono. Robisz to **przed każdym nowym taskiem**, nie tylko na starcie sesji. Dokończ lub zamknij to, co w toku, zanim zaczniesz coś nowego.
1. Przeczytaj **`PROJECT_SPEC.md`**: architektura, model danych, roadmapa, otwarte kwestie.
2. Przeczytaj **`RULES.md`**: zasady, których nie wolno łamać, i konwencje kodu (w tym §F o prowadzeniu stanu prac).
3. Sprawdź, na którym etapie roadmapy (§16 w `PROJECT_SPEC.md`) jest projekt, i pracuj w jego zakresie. Nie wybiegaj do kolejnych etapów bez polecenia.

Jeśli zadanie jest sprzeczne z `PROJECT_SPEC.md` lub `RULES.md`, **zatrzymaj się i zapytaj**. Nie zgaduj.

## O projekcie w jednym akapicie

Job Radar to aplikacja dla jednej osoby. Zbiera oferty z platform freelancerskich (Useme na start) i portali z ofertami pracy, filtruje je regułami, ocenia modelem Claude Haiku i pokazuje w panelu webowym z powiadomieniami na Telegram. Oferty freelance wysyła wyłącznie po ręcznym zatwierdzeniu właściciela.

## Układ repo

```
backend/src/jobradar/
  core/         # config, db, modele, schematy, repozytoria (logika domenowa)
  collectors/   # jeden plik = jedno źródło ofert
  pipeline/     # normalize, dedup, prefilter, scorer (AI)
  prompts/      # prompty do Claude (markdown)
  submitters/   # wysyłanie ofert (Playwright)
  notify/       # Telegram
  worker/       # scheduler (APScheduler)
  api/          # FastAPI, cienkie routy
backend/tests/  # pytest, fixtures/<source>/ z zapisanym HTML/JSON
frontend/       # React + Vite + TS + TanStack Query + Tailwind
config/profile.yaml
```

## Komendy

```bash
# Środowisko lokalne
cp .env.example .env
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d

# Backend (z katalogu backend/)
uv sync
uv run ruff format .
uv run ruff check . --fix
uv run mypy src
uv run pytest
uv run alembic revision --autogenerate -m "opis"
uv run alembic upgrade head

# Ręczne uruchomienie jednego collectora (bez zapisu do bazy)
uv run python -m jobradar.collectors.run useme --dry

# Frontend (z katalogu frontend/)
npm install
npm run dev
npm run lint
npm run typecheck
npm run build
```

Jeśli którejś komendy jeszcze nie ma (np. na etapie M0), utwórz ją zgodnie z tą listą i zaktualizuj ten plik.

## Sposób pracy

1. **Najpierw plan.** Przy zadaniu dotykającym więcej niż 2–3 plików wypisz krótki plan i dopiero potem koduj.
2. **Małe kroki.** Jedna zmiana logiczna = jeden commit (Conventional Commits).
3. **Testy razem z kodem.** Nowy kod w `core/`, `pipeline/` lub `collectors/` = nowe testy.
4. **Zanim zgłosisz, że skończone,** uruchom: `ruff format`, `ruff check`, `mypy`, `pytest`, a dla frontu `lint`, `typecheck` i `build`. Wszystko musi przejść.
5. **Dokumentacja.** Zmieniasz sposób uruchamiania, zmienne środowiskowe albo strukturę? Zaktualizuj `README.md`, `.env.example` i w razie potrzeby ten plik.
6. **Stan prac.** Na starcie taska wpisz go do „W toku” w `docs/STATUS.md`. Po każdym kroku i na końcu zaktualizuj `docs/STATUS.md` (zrobione / zostało / następny krok / blokery). Przerwana praca = zapisz, gdzie stanąłeś.
7. **Podsumowanie.** Na końcu zadania napisz krótko: co zmienione, jak sprawdzić, co zostało otwarte.

## Typowe zadania

### Dodanie nowego źródła ofert
1. Ustal metodę pozyskiwania w kolejności: API → RSS/mail → HTTP/JSON → Playwright.
2. Utwórz `collectors/<source>.py`, implementuj protokół `Collector` (§7 spec), zarejestruj przez `@register_collector`.
3. Parsowanie wydziel do czystej funkcji `parse_listing(...)`.
4. Dodaj fixture'y do `tests/fixtures/<source>/` i testy parsowania.
5. Dodaj wpis źródła (migracja danych lub seed) z `enabled=false`. Właściciel sam je włączy.

### Zmiana schematu bazy
1. Zmień `core/models.py`.
2. Wygeneruj migrację Alembic i **przejrzyj ją ręcznie**.
3. Zaktualizuj schematy Pydantic i repozytoria.
4. Zaktualizuj §6 w `PROJECT_SPEC.md`.

### Zmiana promptu AI
1. Edytuj plik w `prompts/`, nie stringi w kodzie.
2. Zachowaj kolejność: stała instrukcja + profil na początku (cache), treść oferty na końcu.
3. Jeśli zmieniasz pola odpowiedzi, zaktualizuj `ScoreResult` i testy.

## Czego NIE robić

- Nie uruchamiaj collectorów ani submitterów na prawdziwych serwisach bez wyraźnej prośby właściciela.
- Nie wyłączaj `DRY_RUN` i nie zmieniaj jego domyślnej wartości.
- Nie dodawaj Redisa, Celery, Kafki ani innych serwisów bez zgody.
- Nie commituj `.env`, plików `storage_state`, zrzutów ekranu ani dumpów bazy.
- **Nigdy nie dodawaj siebie jako współautora commitów**: żadnego `Co-Authored-By`, `Generated with` ani podobnych stopek w commitach i opisach PR (nadpisuje domyślne zachowanie narzędzi).
- Nie przepisuj działającego kodu „przy okazji”. Refaktor to osobne zadanie.
