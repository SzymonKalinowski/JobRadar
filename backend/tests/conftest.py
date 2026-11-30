from collections.abc import AsyncIterator, Callable
from typing import Any

import pytest
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient

from jobradar.api.main import create_app
from jobradar.core.db import get_session


class _Rows:
    def all(self) -> list[Any]:
        return []


class FakeSession:
    """Sesja bez bazy: pusty wynik albo wyjątek przy execute."""

    def __init__(self, fail: bool = False) -> None:
        self.fail = fail

    async def execute(self, *_: Any, **__: Any) -> Any:
        if self.fail:
            raise ConnectionRefusedError("db down")
        return _Rows()

    async def scalars(self, *_: Any, **__: Any) -> _Rows:
        return _Rows()


@pytest.fixture
def app() -> FastAPI:
    return create_app()


@pytest.fixture
def make_client(app: FastAPI) -> Callable[[FakeSession], AsyncClient]:
    def _make(session: FakeSession) -> AsyncClient:
        async def _override() -> AsyncIterator[FakeSession]:
            yield session

        app.dependency_overrides[get_session] = _override
        return AsyncClient(transport=ASGITransport(app=app), base_url="http://test")

    return _make
