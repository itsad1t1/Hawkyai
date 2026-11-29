import json
import logging
from typing import Literal
from uuid import uuid4

from fastapi import FastAPI, Request
from pydantic import BaseModel
from pydantic_settings import BaseSettings, SettingsConfigDict
from starlette.middleware.base import RequestResponseEndpoint
from starlette.responses import Response

from .account_analytics import router as account_analytics_router
from .analytics import router as analytics_router
from .datasets import router as dataset_router
from .intelligence import router as intelligence_router
from .pilot import router as pilot_router
from .simulation import router as simulation_router
from .workspace import router as workspace_router


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_env: Literal["development", "preview", "production"] = "development"


class Health(BaseModel):
    status: Literal["ok"] = "ok"
    service: Literal["breltz-return-intelligence-api"] = (
        "breltz-return-intelligence-api"
    )
    version: str
    data_mode: Literal["synthetic"] = "synthetic"
    ai_enabled: Literal[False] = False


settings = Settings()
logging.basicConfig(level=logging.INFO, format="%(message)s")
logger = logging.getLogger(__name__)
app = FastAPI(title="Breltz Return Intelligence API", version="0.1.0")
app.include_router(workspace_router)
app.include_router(analytics_router)
app.include_router(account_analytics_router)
app.include_router(dataset_router)
app.include_router(intelligence_router)
app.include_router(pilot_router)
app.include_router(simulation_router)


@app.middleware("http")
async def attach_request_id(
    request: Request, call_next: RequestResponseEndpoint
) -> Response:
    request_id = uuid4().hex
    response = await call_next(request)
    response.headers["X-Request-ID"] = request_id
    response.headers["Cache-Control"] = "no-store"
    logger.info(
        json.dumps(
            {
                "event": "http_request",
                "environment": settings.app_env,
                "request_id": request_id,
                "status": response.status_code,
            }
        )
    )
    return response


@app.get("/api/v1/health", response_model=Health)
def health() -> Health:
    return Health(version=app.version)
