from fastapi import APIRouter, FastAPI

from jobradar import __version__
from jobradar.api.routes import health, offers, sources, stats
from jobradar.core.config import get_settings
from jobradar.core.logging import configure_logging


def create_app() -> FastAPI:
    configure_logging(get_settings().log_level)
    app = FastAPI(title="Job Radar", version=__version__)
    api = APIRouter(prefix="/api")
    for module in (health, offers, sources, stats):
        api.include_router(module.router)
    app.include_router(api)
    return app


app = create_app()
