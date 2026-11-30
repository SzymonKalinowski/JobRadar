import itertools
import uuid
from typing import Any

import pytest

from jobradar.core.models import Offer, OfferStatus, SourceKind
from jobradar.core.repo import offers as repo
from jobradar.core.repo.offers import ALLOWED_TRANSITIONS, InvalidTransition, check_transition


def _offer(status: OfferStatus, kind: SourceKind = SourceKind.FREELANCE) -> Offer:
    return Offer(id=uuid.uuid4(), status=status, kind=kind)


@pytest.mark.parametrize(
    ("old", "new"),
    [
        (o, n)
        for o, targets in ALLOWED_TRANSITIONS.items()
        for n in targets
        if n not in (OfferStatus.APPROVED, OfferStatus.APPLIED_MANUALLY)
    ],
)
def test_allowed_transitions_pass(old: OfferStatus, new: OfferStatus):
    check_transition(_offer(old), new)


def test_all_other_transitions_are_rejected():
    for old, new in itertools.product(OfferStatus, OfferStatus):
        if new in ALLOWED_TRANSITIONS.get(old, frozenset()):
            continue
        with pytest.raises(InvalidTransition):
            check_transition(_offer(old), new)


def test_approve_requires_freelance_offer():
    check_transition(_offer(OfferStatus.SCORED), OfferStatus.APPROVED)
    with pytest.raises(InvalidTransition):
        check_transition(_offer(OfferStatus.SCORED, SourceKind.JOB), OfferStatus.APPROVED)


def test_approve_requires_scored_status():
    with pytest.raises(InvalidTransition):
        check_transition(_offer(OfferStatus.NEW), OfferStatus.APPROVED)


def test_applied_manually_is_for_job_offers_only():
    check_transition(_offer(OfferStatus.SCORED, SourceKind.JOB), OfferStatus.APPLIED_MANUALLY)
    with pytest.raises(InvalidTransition):
        check_transition(_offer(OfferStatus.SCORED), OfferStatus.APPLIED_MANUALLY)


class _Session:
    def __init__(self, offer: Offer | None) -> None:
        self.offer = offer
        self.flushed = False

    async def get(self, *_: Any, **__: Any) -> Offer | None:
        return self.offer

    async def flush(self) -> None:
        self.flushed = True


async def test_approve_sets_status_and_flushes():
    offer = _offer(OfferStatus.SCORED)
    s = _Session(offer)
    result = await repo.approve(s, offer.id)  # type: ignore[arg-type]
    assert result.status is OfferStatus.APPROVED
    assert s.flushed


async def test_transition_on_missing_offer_raises_not_found():
    with pytest.raises(repo.OfferNotFound):
        await repo.reject(_Session(None), uuid.uuid4())  # type: ignore[arg-type]
