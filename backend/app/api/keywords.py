"""Keyword research API endpoints."""

from __future__ import annotations
import logging

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import KeywordSearch, KeywordResult, SerpResult
from app.schemas import KeywordResearchRequest, SearchHistoryItem
from app.services.mappings import PAIS_TO_LOCATION_CODE, IDIOMA_TO_LANGUAGE_CODE
from app.services.keyword_research import run_keyword_research, refresh_single_keyword

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/keywords", tags=["Keywords"])


class RefreshKeywordRequest(BaseModel):
    keyword: str
    country: str = "España"
    language: str = "Español"


@router.post("/research")
async def keyword_research(
    req: KeywordResearchRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Main endpoint: receives a keyword, country, and language.
    1. Resolves location_code and language_code from Spanish names.
    2. Calls the DataForSEO orchestrator.
    3. Persists results in PostgreSQL.
    4. Returns data matching the frontend TypeScript types.
    """
    keyword_clean = req.keyword.strip()

    # ── Resolve codes ────────────────────────────────────────────────────
    location_code = PAIS_TO_LOCATION_CODE.get(req.country)
    language_code = IDIOMA_TO_LANGUAGE_CODE.get(req.language)

    if not location_code:
        raise HTTPException(
            status_code=400,
            detail=f"País '{req.country}' no encontrado. Revisa los países soportados.",
        )
    if not language_code:
        raise HTTPException(
            status_code=400,
            detail=f"Idioma '{req.language}' no encontrado. Opciones: Español, Inglés, Francés, Italiano, Portugués",
        )

    logger.info(
        "Keyword research: '%s' | País: %s (%d) | Idioma: %s (%s)",
        keyword_clean, req.country, location_code, req.language, language_code,
    )

    # ── Check if already in DB (Save DataForSEO credits) ─────────────────
    stmt_check = select(KeywordSearch).where(
        KeywordSearch.keyword.ilike(keyword_clean),
        KeywordSearch.location_code == location_code,
        KeywordSearch.language_code == language_code
    ).order_by(KeywordSearch.created_at.desc()).limit(1)

    existing = await db.execute(stmt_check)
    existing_search = existing.scalar_one_or_none()

    if existing_search:
        logger.info("Search '%s' already in DB (id=%d). Returning cached data to save credits.", keyword_clean, existing_search.id)
        
        # Intentional try/except to catch bugs in reconstruction so the frontend is warned
        try:
            return await _reconstruct_search_response(existing_search, db)
        except Exception as e:
            logger.exception("Error reconstruyendo datos desde la DB")
            raise HTTPException(status_code=500, detail="Error reconstruyendo datos cacheados.")

    # ── Execute research ─────────────────────────────────────────────────
    try:
        result = await run_keyword_research(
            keyword=keyword_clean,
            country_name=req.country,
            language_name=req.language,
            location_code=location_code,
            language_code=language_code,
        )
    except Exception as e:
        logger.exception("Error in keyword research")
        raise HTTPException(status_code=500, detail=f"Error al ejecutar la investigación: {str(e)}")

    # ── Persist to database ──────────────────────────────────────────────
    try:
        raw = result.pop("_raw", {})
        monthly_searches_data = result.pop("monthlySearches", [])

        metrics = result["metrics"]

        # Determine country ISO from location_code
        from app.services.mappings import LOCATION_CODE_TO_ISO
        country_iso = LOCATION_CODE_TO_ISO.get(location_code, "")

        search = KeywordSearch(
            keyword=keyword_clean,
            country_name=req.country,
            country_code=country_iso,
            language_name=req.language,
            language_code=language_code,
            location_code=location_code,
            volume=metrics["volume"],
            keyword_difficulty=metrics["kd"],
            global_volume=metrics["globalVolume"],
            intent=metrics["intent"],
            cpc=metrics["cpc"],
            competition=metrics["competitionLevel"],
            results_count=metrics["results"],
            monthly_searches=monthly_searches_data,
            country_distribution=result["countryDistribution"],
        )
        db.add(search)
        await db.flush()  # get search.id

        # Save keyword results
        all_kw = raw.get("ideas_rows", []) + raw.get("sugg_rows", []) + raw.get("related_rows", [])
        for row in all_kw:
            kw_result = KeywordResult(
                search_id=search.id,
                source=row.get("source", "unknown"),
                keyword=row["keyword"],
                volume=row["volume"],
                intent=row["intent"],
                keyword_difficulty=row.get("kd", 0),
                cpc=row.get("cpc", 0),
                competition=row.get("competitionLevel", 0),
                results_count=row.get("results", 0),
                serp_types=", ".join(row.get("serpFeatures", [])),
                last_updated=row.get("lastUpdated", "N/A"),
                monthly_searches=[{"year": 2025, "month": i + 1, "search_volume": v} for i, v in enumerate(row.get("trend", []))],
            )
            db.add(kw_result)

        # Save SERP results
        serp_parsed = raw.get("serp_parsed", [])
        for sd in serp_parsed:
            serp_row = SerpResult(
                search_id=search.id,
                position=sd.get("position", 0),
                domain=sd.get("domain", ""),
                url=sd.get("url", ""),
                dm=sd.get("dm"),
                backlinks_est=sd.get("backlinks_est", 0),
                traffic=sd.get("traffic", 0),
                dm_components=sd.get("dm_components"),
                raw_metrics=sd.get("raw_metrics"),
            )
            db.add(serp_row)

        await db.commit()
        logger.info("Search saved with id=%d", search.id)

        # Add the search id to the response
        result["searchId"] = search.id

    except Exception as e:
        logger.exception("Error saving to database (results still returned)")
        await db.rollback()
        # Still return the result even if DB save fails

    return result


@router.get("/history", response_model=list[SearchHistoryItem])
async def get_search_history(
    limit: int = 20,
    db: AsyncSession = Depends(get_db),
):
    """Return recent keyword searches."""
    stmt = (
        select(KeywordSearch)
        .order_by(KeywordSearch.created_at.desc())
        .limit(limit)
    )
    result = await db.execute(stmt)
    searches = result.scalars().all()

    return [
        SearchHistoryItem(
            id=s.id,
            keyword=s.keyword,
            country_name=s.country_name,
            language_name=s.language_name,
            volume=s.volume,
            keyword_difficulty=s.keyword_difficulty,
            intent=s.intent,
            created_at=s.created_at.isoformat() if s.created_at else "",
        )
        for s in searches
    ]


async def _reconstruct_search_response(search: KeywordSearch, db: AsyncSession) -> dict:
    """Helper to load a stored keyword search into the exact JSON shape required by the frontend."""
    # Get keyword results
    kw_stmt = select(KeywordResult).where(KeywordResult.search_id == search.id)
    kw_result = await db.execute(kw_stmt)
    kw_rows = kw_result.scalars().all()

    # Get SERP results
    serp_stmt = select(SerpResult).where(SerpResult.search_id == search.id)
    serp_result = await db.execute(serp_stmt)
    serp_rows = serp_result.scalars().all()

    # ── Reconstruct the response ─────────────────────────────────────────
    from app.services.keyword_research import compute_kd_level

    trend_values = [m.get("search_volume", 0) for m in sorted(
        search.monthly_searches or [],
        key=lambda m: m.get("month", 0)
    )]
    while len(trend_values) < 12:
        trend_values.append(0)

    metrics = {
        "keyword": search.keyword,
        "volume": search.volume,
        "kd": search.keyword_difficulty,
        "kdLevel": compute_kd_level(search.keyword_difficulty),
        "intent": search.intent,
        "cpc": search.cpc,
        "competitionLevel": search.competition,
        "trend": trend_values[:12],
        "globalVolume": search.global_volume,
        "results": search.results_count,
    }

    def kw_to_row(kw: KeywordResult) -> dict:
        ms = kw.monthly_searches or []
        trend = [m.get("search_volume", 0) for m in sorted(ms, key=lambda m: m.get("month", 0))]
        while len(trend) < 12:
            trend.append(0)
        return {
            "id": f"{kw.source}-{kw.id}",
            "keyword": kw.keyword,
            "volume": kw.volume,
            "kd": kw.keyword_difficulty,
            "intent": kw.intent,
            "cpc": kw.cpc,
            "competitionLevel": kw.competition,
            "results": kw.results_count,
            "trend": trend[:12],
            "serpFeatures": [s.strip() for s in (kw.serp_types or "").split(",") if s.strip()],
            "lastUpdated": kw.last_updated or "N/A",
            "source": kw.source,
        }

    all_keywords = [kw_to_row(kw) for kw in kw_rows]

    # Filter for overview sections
    sugg = [kw_to_row(kw) for kw in kw_rows if kw.source == "suggestion"]
    ideas = [kw_to_row(kw) for kw in kw_rows if kw.source == "idea"]
    related = [kw_to_row(kw) for kw in kw_rows if kw.source == "related"]

    def to_variation(row: dict, vtype: str) -> dict:
        return {
            "keyword": row["keyword"],
            "volume": row["volume"],
            "kd": row["kd"],
            "intent": row["intent"],
            "cpc": row["cpc"],
            "trend": row["trend"],
            "competitionLevel": row["competitionLevel"],
            "type": vtype,
        }

    QUESTION_PREFIXES = [
        "cómo", "como", "qué", "que", "por qué", "por que",
        "how", "what", "why", "when", "where", "who", "which",
    ]

    def is_q(kw: str) -> bool:
        kw_l = kw.strip().lower()
        return any(kw_l.startswith(p + " ") or kw_l == p for p in QUESTION_PREFIXES)

    serp_results_out = []
    for sr in serp_rows:
        serp_results_out.append({
            "position": sr.position,
            "url": sr.url,
            "domain": sr.domain,
            "authorityScore": sr.dm or 0,
            "backlinks": sr.backlinks_est,
            "referringDomains": 0,
            "searchTraffic": sr.traffic or 0,
            "searchTrafficCost": 0,
            "paidKeywords": 0,
        })

    return {
        "searchId": search.id,
        "metrics": metrics,
        "countryDistribution": search.country_distribution or [],
        "variations": [to_variation(r, "variation") for r in sugg[:6]],
        "questions": [to_variation(r, "question") for r in all_keywords if is_q(r["keyword"])][:5],
        "relatedKeywords": [to_variation(r, "related") for r in related[:3]],
        "clusters": [],
        "serpResults": serp_results_out,
        "plaResults": [],
        "adCopies": [],
        "adKeywordHistory": [],
        "allKeywords": all_keywords,
    }


@router.get("/search/{search_id}")
async def get_search_by_id(
    search_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Retrieve a previously saved search and all its results."""
    stmt = select(KeywordSearch).where(KeywordSearch.id == search_id)
    result = await db.execute(stmt)
    search = result.scalar_one_or_none()

    if not search:
        raise HTTPException(status_code=404, detail="Búsqueda no encontrada")

    return await _reconstruct_search_response(search, db)


@router.post("/refresh")
async def refresh_keyword(req: RefreshKeywordRequest):
    """
    Lightweight refresh — fetches fresh overview data for a single keyword.
    Returns updated volume, KD, CPC, intent, trend, serpFeatures, lastUpdated.
    Only 1 API call → much cheaper than full research.
    """
    location_code = PAIS_TO_LOCATION_CODE.get(req.country)
    language_code = IDIOMA_TO_LANGUAGE_CODE.get(req.language)

    if not location_code:
        raise HTTPException(status_code=400, detail=f"País '{req.country}' no encontrado.")
    if not language_code:
        raise HTTPException(status_code=400, detail=f"Idioma '{req.language}' no encontrado.")

    logger.info("Refresh keyword: '%s' | %s | %s", req.keyword, req.country, req.language)

    try:
        result = await refresh_single_keyword(
            keyword=req.keyword,
            location_code=location_code,
            language_code=language_code,
        )
    except Exception as e:
        logger.exception("Error refreshing keyword")
        raise HTTPException(status_code=500, detail=f"Error al actualizar: {str(e)}")

    return result

