import asyncio
import contextlib
import signal

import structlog
from apscheduler.schedulers.asyncio import AsyncIOScheduler

from jobradar.core.config import get_settings
from jobradar.core.logging import configure_logging

log = structlog.get_logger()


def heartbeat() -> None:
    log.info("worker_heartbeat")


async def run() -> None:
    configure_logging(get_settings().log_level)
    scheduler = AsyncIOScheduler()
    scheduler.add_job(heartbeat, "interval", minutes=1, id="heartbeat")
    scheduler.start()
    log.info("worker_started")

    stop = asyncio.Event()
    loop = asyncio.get_running_loop()
    for sig in (signal.SIGTERM, signal.SIGINT):
        # add_signal_handler jest niedostępne na Windows (tylko dev lokalny).
        with contextlib.suppress(NotImplementedError):
            loop.add_signal_handler(sig, stop.set)
    await stop.wait()

    scheduler.shutdown(wait=False)
    log.info("worker_stopped")


if __name__ == "__main__":
    asyncio.run(run())
