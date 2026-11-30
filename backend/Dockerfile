# syntax=docker/dockerfile:1
# Wymaga w backend/: pyproject.toml + uv.lock. Playwright w uv.lock musi byc przypiety do 1.64.1
# (wersja obrazu worker), inaczej przegladarki nie zostana znalezione.

# ---------- api ----------
FROM python:3.12-slim AS api
COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /bin/
ENV UV_LINK_MODE=copy UV_NO_CACHE=1 UV_PYTHON_DOWNLOADS=never \
    PYTHONUNBUFFERED=1 PATH=/app/.venv/bin:$PATH
RUN useradd --system --uid 10001 --create-home app && mkdir /app && chown app /app
USER app
WORKDIR /app
COPY --chown=app pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project
COPY --chown=app . .
RUN uv sync --frozen --no-dev
EXPOSE 8000
CMD ["uvicorn", "jobradar.api.main:app", "--host", "0.0.0.0", "--port", "8000"]

# ---------- worker ----------
FROM mcr.microsoft.com/playwright/python:v1.64.1-noble AS worker
COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /bin/
ENV UV_LINK_MODE=copy UV_NO_CACHE=1 UV_PYTHON_DOWNLOADS=never UV_PYTHON=/usr/bin/python3 \
    PYTHONUNBUFFERED=1 PATH=/app/.venv/bin:$PATH
RUN mkdir -p /app/worker-data && chown -R pwuser /app
USER pwuser
WORKDIR /app
COPY --chown=pwuser pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project
COPY --chown=pwuser . .
RUN uv sync --frozen --no-dev
CMD ["python", "-m", "jobradar.worker.main"]
