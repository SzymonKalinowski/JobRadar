.PHONY: up down logs lint test

up:
	docker compose up -d --build

down:
	docker compose down

logs:
	docker compose logs -f

lint:
	cd backend && uv run ruff check . && uv run ruff format --check . && uv run mypy --strict src/jobradar/core

test:
	cd backend && uv run pytest
