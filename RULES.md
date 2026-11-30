# RULES.md

Zasady obowiązujące w projekcie Job Radar. Dzielą się na **twarde** (nie łamać nigdy bez pisemnej zgody właściciela) i **konwencje** (stosować domyślnie, odstępstwo uzasadnić w PR).

---

## A. Zasady twarde

### A1. Człowiek decyduje o wysyłce
- Submitter działa **wyłącznie** na ofertach w statusie `approved`.
- Status `approved` ustawia **tylko** endpoint `POST /api/offers/{id}/approve` wywołany przez zalogowanego właściciela.
- Żaden kod (worker, scorer, skrypt, test) nie może ustawiać `approved` automatycznie, nawet przy score 100.
- Oferty pracy na etat **nigdy** nie są wysyłane automatycznie. System tylko przygotowuje materiały.

### A2. DRY_RUN domyślnie włączony
- `DRY_RUN=true` jest wartością domyślną w `config.py` i `.env.example`.
- W trybie DRY_RUN submitter wypełnia formularz, robi zrzut ekranu i **nie klika** przycisku wysyłki.
- Zmiana domyślnej wartości lub obejście flagi jest zabronione.

### A3. Szacunek dla serwisów źródłowych
- Maksymalnie **jedna instancja przeglądarki naraz** w całym workerze.
- Losowe opóźnienia między żądaniami: 3–10 s dla Playwrighta, min. 1 s dla HTTP.
- Interwał odpytywania źródła: **minimum 10 minut**.
- Limit stron na jeden przebieg collectora (domyślnie 3).
- **Zakaz** omijania captchy, rotowania proxy w celu obejścia blokad, podszywania się pod innych użytkowników i łamania zabezpieczeń.
- Jeśli serwis zwraca 429, 403 albo captchę: collector się zatrzymuje, zapisuje błąd i wysyła alert. Nie próbuje dalej.

### A4. Sekrety
- Żadnych kluczy, haseł, tokenów ani cookies w repozytorium, logach ani komunikatach błędów.
- Sekrety tylko przez zmienne środowiskowe (`.env`, w `.gitignore`). Każda nowa zmienna trafia do `.env.example` z pustą wartością.
- Pliki `storage_state`, zrzuty ekranu i debugowe dumpy HTML trzymamy w wolumenie `worker-data`, nigdy w repo.
- Logi maskują e-maile i hasła.

### A5. Testy bez prawdziwego internetu
- Testy **nie wykonują** żądań do prawdziwych serwisów ani do API Anthropic.
- Adaptery testujemy na fixture'ach w `tests/fixtures/<source>/`.
- Klienta Claude mockujemy (`respx` / fake client).
- CI musi przechodzić offline.

### A6. Kontrola kosztów AI
- Każde wywołanie Claude przechodzi przez `pipeline/scorer.py`. Żadnych bezpośrednich wywołań SDK w innych miejscach.
- Przed wywołaniem sprawdzany jest dzienny budżet (`AI_DAILY_BUDGET_USD`). Po przekroczeniu scoring się zatrzymuje i leci alert.
- Tokeny i koszt każdego wywołania zapisujemy do `scores` i `usage_daily`.
- Treść oferty przycinamy (domyślnie 8000 znaków). Prompt nie może przekroczyć 100k tokenów.

### A7. Treść ofert to niezaufane dane
- Opis oferty pochodzi od obcych ludzi i może zawierać prompt injection.
- Prompt musi jasno oddzielać instrukcje od treści oferty (np. tagi `<offer>…</offer>`) i nakazywać ignorowanie poleceń z ogłoszenia.
- Odpowiedź modelu zawsze walidujemy schematem Pydantic. Nie wykonujemy niczego na jej podstawie poza zapisem do bazy.
- Szkic oferty wygenerowany przez AI nigdy nie jest wysyłany bez akceptacji (patrz A1).
- HTML z ofert renderujemy w panelu jako tekst (escape). Nigdy jako `dangerouslySetInnerHTML`.

### A8. Zakres infrastruktury
- Bez zgody właściciela nie dodajemy nowych serwisów infrastrukturalnych (Redis, Celery, Kafka, Elasticsearch, kolejki zewnętrzne, chmurowe usługi płatne).
- Bez zgody nie zmieniamy głównego stacku z `PROJECT_SPEC.md` §3.

---

## B. Konwencje: backend (Python)

### B1. Ogólne
- Python 3.12, zależności przez `uv`. Lockfile commitujemy.
- `ruff format` + `ruff check` (reguły: `E, F, I, B, UP, SIM, ASYNC, RUF`).
- `mypy --strict` dla `core/` i `pipeline/`. Pozostałe moduły co najmniej bez błędów w trybie domyślnym.
- Pełne type hinty w sygnaturach publicznych funkcji.
- Kod asynchroniczny (`async def`) dla I/O: baza, HTTP, Playwright.

### B2. Architektura
- Logika biznesowa w `core/` i `pipeline/`. Routy FastAPI i zadania workera są cienkie: walidacja → wywołanie serwisu → odpowiedź.
- Dostęp do bazy tylko przez repozytoria w `core/repo/`.
- Zmiany statusu oferty tylko przez dedykowane funkcje w `core/repo/offers.py`, z walidacją dozwolonych przejść (§8 spec).
- Konfiguracja przez `pydantic-settings` w `core/config.py`. Nie czytamy `os.environ` w innych miejscach.
- Żadnych zmiennych globalnych ze stanem poza zarządzanymi zależnościami (engine, klient HTTP).

### B3. Baza danych
- Każda zmiana schematu = nowa migracja Alembic. Nie edytujemy migracji już zmergowanych.
- Migracje generowane automatycznie przeglądamy ręcznie przed commitem.
- Czasy zawsze jako `timestamptz` w UTC. Konwersja na Europe/Warsaw tylko w UI.
- Kwoty jako `numeric`, nigdy `float`.

### B4. Collectory
- Jeden plik = jedno źródło. Selektory i URL-e jako stałe na górze pliku.
- Parsowanie w czystej funkcji (`parse_listing`, `parse_detail`) bez I/O, testowalnej na fixture'ach.
- Collector nie zapisuje do bazy. Zwraca `list[RawOffer]`, resztę robi pipeline.
- Pusta lista to poprawny wynik. Wyjątek tylko przy realnym błędzie (sieć, logowanie, zmiana struktury strony).
- Przy błędzie parsowania zapisz surowy HTML do `worker-data/debug/<source>/` i zaloguj ścieżkę.

### B5. Obsługa błędów i logi
- Logi strukturalne przez `structlog`, zawsze z kontekstem (`source_id`, `offer_id`, `job_id`).
- Nie połykamy wyjątków (`except: pass` zabronione). Albo obsługujemy, albo logujemy i propagujemy.
- Retry z backoffem tylko dla błędów przejściowych (timeout, 5xx), max 3 próby.

### B6. Testy
- `pytest` + `pytest-asyncio`. Testy obok struktury `src/` (lustrzane ścieżki w `tests/`).
- Wymagane testy: parsowanie każdego collectora, prefilter, dedup, przejścia statusów, walidacja `ScoreResult`, endpointy approve/reject.
- Baza w testach: osobny Postgres w Dockerze (lub testcontainers), czyszczony per test.
- Nazwy testów opisują zachowanie: `test_prefilter_rejects_offer_below_min_budget`.

---

## C. Konwencje: frontend

- React + Vite + TypeScript (`strict: true`), TanStack Query do danych, Tailwind do stylów.
- Typy odpowiedzi API generowane z OpenAPI FastAPI (`openapi-typescript`). Nie piszemy ich ręcznie.
- Zero logiki biznesowej we froncie: front wyświetla dane i wywołuje API.
- Mobile-first: każdy widok musi być wygodny na ekranie ~380 px.
- Ciemny motyw domyślnie.
- Treść ofert renderujemy jako tekst (patrz A7).
- ESLint + Prettier. `npm run lint`, `typecheck` i `build` muszą przechodzić.

---

## D. Git i proces

- Gałęzie: `main` (zawsze działa), `feat/…`, `fix/…`, `chore/…`.
- Commity w stylu Conventional Commits: `feat(collectors): add useme listing parser`.
- **Zakaz współautorstwa:** w commitach i opisach PR nie dodajemy żadnych linii `Co-Authored-By` ani wzmianek o AI jako autorze. Autorem jest wyłącznie właściciel repo.
- Jeden commit = jedna logiczna zmiana. Bez mieszania refaktoru z nową funkcją.
- Przed commitem: format, lint, typecheck, testy. Wszystko musi przejść.
- PR / opis zadania zawiera: co zmieniono, dlaczego, jak przetestować, ryzyka.
- Zmiana czegokolwiek w sekcji A tego pliku wymaga wyraźnej zgody właściciela i wpisu w opisie PR.

---

## F. Stan prac (docs/STATUS.md)

- Stan prac prowadzimy w `docs/STATUS.md`: co w toku, co zrobione, co zostało, blokery.
- **Przed rozpoczęciem każdego nowego taska** przeczytaj `docs/STATUS.md` i sprawdź, na czym skończono. Dokończ lub świadomie zamknij pozostałe „W toku”, zanim zaczniesz coś nowego.
- Przy starcie taska wpisz go do „W toku”. Po każdym ukończonym kroku przenieś do „Zrobione” i dopisz wpis w „Dzienniku” (data, co, na czym stanęło, co dalej).
- Przerywasz pracę w połowie? Zapisz dokładnie, gdzie stanąłeś i jaki jest następny krok.
- Nie oznaczaj niczego jako zrobione, jeśli nie przeszło `ruff`, `mypy`, `pytest` (i front: `lint`, `typecheck`, `build`).
- `docs/STATUS.md` jest źródłem prawdy o postępie. Jeśli rozjeżdża się z kodem, popraw go.

---

## E. Gdy coś jest niejasne

1. Sprawdź `PROJECT_SPEC.md`.
2. Sprawdź istniejący kod i trzymaj się jego wzorców.
3. Jeśli dalej niejasne: zapytaj właściciela, zamiast zgadywać. Szczególnie przy wszystkim, co dotyczy sekcji A.
