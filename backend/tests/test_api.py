from collections.abc import Callable
from decimal import Decimal

from httpx import AsyncClient

from jobradar.core.schemas import ScoreRead
from tests.conftest import FakeSession


async def test_healthz_ok_when_db_responds(make_client: Callable[[FakeSession], AsyncClient]):
    async with make_client(FakeSession()) as c:
        r = await c.get("/api/healthz")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "ok"
    assert body["db"] is True
    assert isinstance(body["version"], str)


async def test_healthz_degraded_when_db_fails(make_client: Callable[[FakeSession], AsyncClient]):
    async with make_client(FakeSession(fail=True)) as c:
        r = await c.get("/api/healthz")
    assert r.status_code == 200
    assert r.json()["status"] == "degraded"
    assert r.json()["db"] is False


async def test_offers_empty_list_shape(make_client: Callable[[FakeSession], AsyncClient]):
    async with make_client(FakeSession()) as c:
        r = await c.get("/api/offers", params={"limit": 5})
    assert r.json() == {"items": [], "next_cursor": None}


async def test_offers_rejects_limit_out_of_range(make_client: Callable[[FakeSession], AsyncClient]):
    async with make_client(FakeSession()) as c:
        r = await c.get("/api/offers", params={"limit": 101})
    assert r.status_code == 422


def test_money_serializes_as_json_number():
    s = ScoreRead(
        score=80,
        worth_it=True,
        est_hours=Decimal("6.50"),
        suggested_price=Decimal("900.00"),
        currency="PLN",
        missing_skills=[],
        red_flags=[],
        reasoning="",
        draft="",
    )
    dumped = s.model_dump(mode="json")
    assert dumped["suggested_price"] == 900.0
    assert isinstance(dumped["est_hours"], float)
