"""Async HTTP client for calling DataForSEO API endpoints."""

from __future__ import annotations
import logging
from typing import Any

import httpx

from app.config import settings

logger = logging.getLogger(__name__)

API_BASE = "https://api.dataforseo.com/v3"
TIMEOUT = 60.0  # seconds


async def fetch_api(endpoint: str, payload: list[dict] | dict, client: httpx.AsyncClient | None = None) -> dict | None:
    """
    Generic async POST to DataForSEO.
    If a shared client is provided, use it; otherwise create a single-use one.
    """
    url = f"{API_BASE}{endpoint}"
    headers = {
        "Authorization": settings.dataforseo_auth_header,
        "Content-Type": "application/json",
    }

    try:
        if client:
            response = await client.post(url, json=payload, headers=headers, timeout=TIMEOUT)
        else:
            async with httpx.AsyncClient() as c:
                response = await c.post(url, json=payload, headers=headers, timeout=TIMEOUT)

        response.raise_for_status()
        return response.json()
    except httpx.HTTPStatusError as e:
        logger.error("DataForSEO HTTP error %s for %s: %s", e.response.status_code, endpoint, e.response.text[:500])
        return None
    except Exception as e:
        logger.error("DataForSEO request error for %s: %s", endpoint, str(e))
        return None


def safe_get(data: dict | None, *keys: str | int, default: Any = None) -> Any:
    """Safely traverse nested dicts/lists."""
    current = data
    for key in keys:
        if current is None:
            return default
        try:
            if isinstance(key, int):
                current = current[key]
            else:
                current = current.get(key, None)
        except (IndexError, AttributeError, TypeError):
            return default
    return current if current is not None else default
