"""Competitor / Domain analysis API endpoints."""

from __future__ import annotations
import logging
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import DomainAnalysis, DomainRankedKeyword, DomainComparisonCache, KeywordGapCache
from app.schemas import (
    DomainAnalysisRequest,
    DomainComparisonRequest,
    KeywordGapRequest,
    DomainAnalysisHistoryItem,
)
from app.services.mappings import (
    PAIS_TO_LOCATION_CODE,
    PAIS_TO_DATAFORSEO_LOCATION,
    PAIS_TO_DATAFORSEO_LANGUAGE,
)
from app.services.domain_analysis import (
    run_domain_analysis,
    run_domain_comparison,
    run_keyword_gap,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/domains", tags=["Domains"])

CACHE_DAYS = 30  # Cache validity period


# ═══════════════════════════════════════════════════════════════════════════
# HELPERS
# ═══════════════════════════════════════════════════════════════════════════

def _resolve_codes(country: str):
    """Resolve Spanish country name to DataForSEO parameters."""
    location_code = PAIS_TO_LOCATION_CODE.get(country)
    location_name = PAIS_TO_DATAFORSEO_LOCATION.get(country)
    language_name = PAIS_TO_DATAFORSEO_LANGUAGE.get(country)

    if not location_code or not location_name:
        raise HTTPException(
            status_code=400,
            detail=f"País '{country}' no encontrado. Revisa los países soportados.",
        )
    if not language_name:
        language_name = "Spanish"  # default fallback

    return location_code, location_name, language_name


def _clean_domain(domain: str) -> str:
    """Strip protocol, www, and trailing slashes from domain."""
    d = domain.strip().lower()
    for prefix in ("https://", "http://", "www."):
        if d.startswith(prefix):
            d = d[len(prefix):]
    return d.rstrip("/")


def _format_analysis_for_frontend(analysis: DomainAnalysis, keywords: list[DomainRankedKeyword]) -> dict:
    """Reconstruct the full JSON response from DB records."""
    return {
        "analysisId": analysis.id,
        "domain": analysis.domain,
        "overview": {
            "authority_score": analysis.authority_score,
            "organic_traffic": analysis.organic_traffic,
            "organic_keywords": analysis.organic_keywords,
            "traffic_trend_pct": analysis.traffic_trend_pct,
            "keywords_trend_pct": analysis.keywords_trend_pct,
        },
        "charts": {
            "position_distribution": analysis.position_distribution or {},
            "intent_distribution": analysis.intent_distribution or {},
            "historical_traffic": analysis.historical_traffic or [],
            "country_distribution": analysis.country_distribution or [],
        },
        "tables": {
            "top_keywords": [
                {
                    "keyword": kw.keyword,
                    "intent": kw.intent,
                    "position": kw.position,
                    "search_volume": kw.search_volume,
                    "cpc": kw.cpc,
                    "kd": kw.kd,
                    "traffic_volume_etv": kw.etv,
                    "url": kw.url,
                    "serp_features": kw.serp_features or [],
                    "traffic_share_percentage": kw.traffic_share_pct,
                    "last_updated": kw.last_updated,
                    "domain": kw.domain,
                }
                for kw in keywords
            ],
            "top_pages": analysis.top_pages or [],
            "top_competitors": analysis.top_competitors or [],
        },
    }


async def _get_or_create_analysis(
    domain: str, country: str, db: AsyncSession,
) -> dict:
    """
    Check cache → return if valid, else fetch from DataForSEO and persist.
    Returns the formatted dict ready for the frontend.
    """
    clean = _clean_domain(domain)
    location_code, location_name, language_name = _resolve_codes(country)

    # ── Check cache ──────────────────────────────────────────────────────
    cutoff = datetime.utcnow() - timedelta(days=CACHE_DAYS)
    stmt = (
        select(DomainAnalysis)
        .where(
            DomainAnalysis.domain == clean,
            DomainAnalysis.location_code == location_code,
            DomainAnalysis.updated_at >= cutoff,
        )
        .order_by(DomainAnalysis.updated_at.desc())
        .limit(1)
    )
    result = await db.execute(stmt)
    existing = result.scalar_one_or_none()

    if existing:
        logger.info("Cache hit for domain '%s' (id=%d)", clean, existing.id)
        kw_stmt = select(DomainRankedKeyword).where(
            DomainRankedKeyword.domain_analysis_id == existing.id,
        )
        kw_result = await db.execute(kw_stmt)
        kw_rows = kw_result.scalars().all()
        return _format_analysis_for_frontend(existing, kw_rows)

    # ── Fetch from DataForSEO ────────────────────────────────────────────
    logger.info("Cache miss for domain '%s'. Calling DataForSEO...", clean)
    raw = await run_domain_analysis(clean, location_name, language_name)

    # ── Persist to DB ────────────────────────────────────────────────────
    analysis = DomainAnalysis(
        domain=clean,
        location_name=location_name,
        language_name=language_name,
        location_code=location_code,
        authority_score=raw.get("overview", {}).get("authority_score", 0),
        organic_traffic=raw.get("overview", {}).get("organic_traffic", 0),
        organic_keywords=raw.get("overview", {}).get("organic_keywords", 0),
        traffic_trend_pct=raw.get("overview", {}).get("traffic_trend_pct", 0),
        keywords_trend_pct=raw.get("overview", {}).get("keywords_trend_pct", 0),
        position_distribution=raw.get("charts", {}).get("position_distribution", {}),
        intent_distribution=raw.get("charts", {}).get("intent_distribution", {}),
        historical_traffic=raw.get("charts", {}).get("historical_traffic", []),
        country_distribution=raw.get("charts", {}).get("country_distribution", []),
        top_pages=raw.get("tables", {}).get("top_pages", []),
        top_competitors=raw.get("tables", {}).get("top_competitors", []),
    )
    db.add(analysis)
    await db.flush()

    # Persist individual keywords
    kw_objs = []
    for kw_data in raw.get("tables", {}).get("top_keywords", []):
        kw_obj = DomainRankedKeyword(
            domain_analysis_id=analysis.id,
            keyword=kw_data.get("keyword", ""),
            intent=kw_data.get("intent", "unknown"),
            position=kw_data.get("position") or 0,
            search_volume=kw_data.get("search_volume", 0),
            cpc=kw_data.get("cpc", 0),
            kd=kw_data.get("kd", 0),
            etv=kw_data.get("traffic_volume_etv", 0),
            url=kw_data.get("url", ""),
            serp_features=kw_data.get("serp_features", []),
            traffic_share_pct=kw_data.get("traffic_share_percentage", 0),
            last_updated=kw_data.get("last_updated", ""),
            domain=kw_data.get("domain", ""),
        )
        db.add(kw_obj)
        kw_objs.append(kw_obj)

    await db.commit()
    logger.info("Saved DomainAnalysis id=%d with %d keywords", analysis.id, len(kw_objs))

    return _format_analysis_for_frontend(analysis, kw_objs)


# ═══════════════════════════════════════════════════════════════════════════
# ENDPOINTS
# ═══════════════════════════════════════════════════════════════════════════

@router.post("/analyze")
async def analyze_domain(
    req: DomainAnalysisRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Analyze a single domain. Checks cache first (30-day validity).
    Returns overview metrics, charts, and tables.
    """
    try:
        data = await _get_or_create_analysis(req.domain, req.country, db)
        return data
    except HTTPException:
        raise
    except Exception as e:
        logger.exception("Error in domain analysis")
        raise HTTPException(status_code=500, detail=f"Error al analizar el dominio: {str(e)}")


@router.get("/analysis/{analysis_id}")
async def get_analysis_by_id(
    analysis_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Retrieve a previously saved domain analysis."""
    stmt = select(DomainAnalysis).where(DomainAnalysis.id == analysis_id)
    result = await db.execute(stmt)
    analysis = result.scalar_one_or_none()
    if not analysis:
        raise HTTPException(status_code=404, detail="Análisis no encontrado")

    kw_stmt = select(DomainRankedKeyword).where(
        DomainRankedKeyword.domain_analysis_id == analysis.id,
    )
    kw_result = await db.execute(kw_stmt)
    kw_rows = kw_result.scalars().all()

    return _format_analysis_for_frontend(analysis, kw_rows)


@router.get("/history", response_model=list[DomainAnalysisHistoryItem])
async def get_domain_history(
    limit: int = 20,
    db: AsyncSession = Depends(get_db),
):
    """Return recent domain analyses."""
    stmt = (
        select(DomainAnalysis)
        .order_by(DomainAnalysis.created_at.desc())
        .limit(limit)
    )
    result = await db.execute(stmt)
    analyses = result.scalars().all()
    return [
        DomainAnalysisHistoryItem(
            id=a.id,
            domain=a.domain,
            location_name=a.location_name,
            authority_score=a.authority_score,
            organic_traffic=a.organic_traffic,
            organic_keywords=a.organic_keywords,
            created_at=a.created_at.isoformat() if a.created_at else "",
        )
        for a in analyses
    ]


@router.post("/compare")
async def compare_domains(
    req: DomainComparisonRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Compare multiple domains. Orchestrates individual analyses and
    computes comparison matrices.
    """
    _, location_name, language_name = _resolve_codes(req.country)

    all_domains = [_clean_domain(req.main_domain)] + [_clean_domain(c) for c in req.competitors]
    if len(all_domains) < 2:
        raise HTTPException(status_code=400, detail="Necesitas al menos 2 dominios para comparar.")
    if len(all_domains) > 5:
        raise HTTPException(status_code=400, detail="Máximo 5 dominios para comparar.")

    domains_hash = ",".join(sorted(all_domains))

    try:
        # Check cache
        cutoff = datetime.utcnow() - timedelta(days=CACHE_DAYS)
        stmt = (
            select(DomainComparisonCache)
            .where(
                DomainComparisonCache.domains_hash == domains_hash,
                DomainComparisonCache.location_name == location_name,
                DomainComparisonCache.language_name == language_name,
                DomainComparisonCache.updated_at >= cutoff
            )
            .order_by(DomainComparisonCache.updated_at.desc())
            .limit(1)
        )
        result = await db.execute(stmt)
        existing = result.scalar_one_or_none()

        if existing:
            logger.info("Cache hit for domain comparison: %s", domains_hash)
            return existing.data

        logger.info("Cache miss for domain comparison: %s", domains_hash)
        
        # First ensure each domain is in the standard DomainAnalysis cache
        for d in all_domains:
            await _get_or_create_analysis(d, req.country, db)

        # Run the comparison
        result_data = await run_domain_comparison(all_domains, location_name, language_name)
        
        # Save to cache
        cache_entry = DomainComparisonCache(
            domains_hash=domains_hash,
            location_name=location_name,
            language_name=language_name,
            data=result_data
        )
        db.add(cache_entry)
        await db.commit()

        return result_data
    except HTTPException:
        raise
    except Exception as e:
        logger.exception("Error in domain comparison")
        raise HTTPException(status_code=500, detail=f"Error al comparar dominios: {str(e)}")


@router.post("/keyword-gap")
async def keyword_gap(
    req: KeywordGapRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Keyword gap analysis between a main domain and competitors.
    """
    _, location_name, language_name = _resolve_codes(req.country)

    main_clean = _clean_domain(req.main_domain)
    comps_clean = [_clean_domain(c) for c in req.competitors]

    if not comps_clean:
        raise HTTPException(status_code=400, detail="Necesitas al menos 1 competidor.")

    all_domains_for_hash = [main_clean] + comps_clean
    domains_hash = ",".join(all_domains_for_hash) # Since gap depends on main vs comps, order matters slightly, but let's just use exact match of the array order

    try:
        # Check cache
        cutoff = datetime.utcnow() - timedelta(days=CACHE_DAYS)
        stmt = (
            select(KeywordGapCache)
            .where(
                KeywordGapCache.domains_hash == domains_hash,
                KeywordGapCache.location_name == location_name,
                KeywordGapCache.language_name == language_name,
                KeywordGapCache.updated_at >= cutoff
            )
            .order_by(KeywordGapCache.updated_at.desc())
            .limit(1)
        )
        result = await db.execute(stmt)
        existing = result.scalar_one_or_none()

        if existing:
            logger.info("Cache hit for keyword gap: %s", domains_hash)
            return existing.data

        logger.info("Cache miss for keyword gap: %s", domains_hash)

        result_data = await run_keyword_gap(main_clean, comps_clean, location_name, language_name)
        
        # Save to cache
        cache_entry = KeywordGapCache(
            domains_hash=domains_hash,
            location_name=location_name,
            language_name=language_name,
            data=result_data
        )
        db.add(cache_entry)
        await db.commit()

        return result_data
    except HTTPException:
        raise
    except Exception as e:
        logger.exception("Error in keyword gap analysis")
        raise HTTPException(status_code=500, detail=f"Error en análisis de brecha: {str(e)}")
