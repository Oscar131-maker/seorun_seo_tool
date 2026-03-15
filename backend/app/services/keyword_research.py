"""
Keyword Research Orchestrator — Python port of the JS script.
Calls DataForSEO endpoints in parallel, transforms the data,
and returns a structure matching the frontend TypeScript types.
"""

from __future__ import annotations
import asyncio
import logging
import math
from typing import Any
from urllib.parse import urlparse

import httpx

from app.services.dataforseo import fetch_api, safe_get
from app.services.mappings import (
    LANGUAGE_COUNTRY_CODES, COUNTRY_FLAGS, ISO_TO_COUNTRY_NAME,
)

logger = logging.getLogger(__name__)


# ════════════════════════════════════════════════════════════════════════════
# HELPER FUNCTIONS (ported from JS)
# ════════════════════════════════════════════════════════════════════════════

def extract_domain(url_or_string: str) -> str | None:
    """Extract clean domain from a URL (removes www.)."""
    try:
        parsed = urlparse(url_or_string)
        host = parsed.hostname or ""
        host = host.lower()
        if host.startswith("www."):
            host = host[4:]
        return host or None
    except Exception:
        return None


def map_keyword_row(item: dict | None) -> dict | None:
    """Map a DataForSEO keyword item to the standard row structure."""
    if not item:
        return None

    kdata = item.get("keyword_data", item)

    keyword_info = kdata.get("keyword_info") or {}
    keyword_props = kdata.get("keyword_properties") or {}
    search_intent = kdata.get("search_intent_info") or {}
    serp_info = kdata.get("serp_info") or {}

    monthly = keyword_info.get("monthly_searches") or []
    past_year = [m for m in monthly if m.get("year") == 2025]

    return {
        "keyword": kdata.get("keyword") or keyword_props.get("core_keyword", "N/A"),
        "volume": keyword_info.get("search_volume") or 0,
        "intent": search_intent.get("main_intent", "N/A"),
        "monthly_searches": past_year,
        "keyword_difficulty": keyword_props.get("keyword_difficulty", 0),
        "cpc": keyword_info.get("cpc") or 0,
        "competition": keyword_info.get("competition") or 0,
        "results_count": serp_info.get("se_results_count") or 0,
        "serp_types": ", ".join(serp_info.get("serp_item_types") or []),
        "last_updated": keyword_info.get("last_updated_time") or serp_info.get("last_updated_time", "N/A"),
    }


def estimate_backlinks_from_metrics(metrics: dict | None) -> int:
    """Estimate backlinks count from bulk traffic estimation metrics."""
    if not metrics or not metrics.get("organic"):
        return 0
    organic = metrics["organic"]
    etv = max(0, organic.get("etv", 0) or 0)
    count = max(0, organic.get("count", 0) or 0)
    paid_etv = 0
    if metrics.get("paid"):
        paid_etv = max(0, metrics["paid"].get("etv", 0) or 0)
    est = round(
        math.pow(etv + 1, 0.9) * 3
        + count * 8
        + math.sqrt(paid_etv) * 2
    )
    return est


def compute_dm_from_metrics_array(metrics_arr: list[dict | None]) -> list[dict]:
    """Compute Domain Metrics (DM) score from an array of bulk traffic metrics."""
    def log10(x: float) -> float:
        return math.log10(x + 1)

    etvs = [log10(max(0, (m.get("organic", {}).get("etv", 0) or 0)) if m else 0) for m in metrics_arr]
    counts = [log10(max(0, (m.get("organic", {}).get("count", 0) or 0)) if m else 0) for m in metrics_arr]
    paid = [log10(max(0, (m.get("paid", {}).get("etv", 0) or 0)) if m else 0) for m in metrics_arr]

    max_etv = max(max(etvs, default=0), 1)
    max_count = max(max(counts, default=0), 1)
    max_paid = max(max(paid, default=0), 1)

    W_ETV = 0.45
    W_COUNT = 0.30
    W_PAID = 0.15
    W_POS1 = 0.10

    results = []
    for i, m in enumerate(metrics_arr):
        if not m or not m.get("organic"):
            results.append({"dm": None, "components": None})
            continue
        etv_val = etvs[i] / max_etv
        count_val = counts[i] / max_count
        paid_val = paid[i] / max_paid

        raw = (W_ETV * etv_val) + (W_COUNT * count_val) + (W_PAID * paid_val)
        raw = max(0.0, min(1.0, raw))
        dm = round(raw * 100)

        results.append({
            "dm": dm,
            "components": {
                "etv": m["organic"].get("etv", 0) or 0,
                "count": m["organic"].get("count", 0) or 0,
                "estimated_paid_traffic_cost": (m.get("paid", {}).get("etv", 0) or 0),
                "pos_1": 0,
            },
        })
    return results


def map_intent(raw: str) -> str:
    """Map DataForSEO intent strings to the Spanish UI labels."""
    mapping = {
        "commercial": "Comercial",
        "informational": "Informativa",
        "navigational": "Navegación",
        "transactional": "Transaccional",
    }
    return mapping.get(raw.lower(), raw) if raw else "N/A"


def compute_kd_level(kd: float) -> str:
    """Compute KD level label in Spanish."""
    if kd <= 14:
        return "Muy fácil"
    if kd <= 29:
        return "Fácil"
    if kd <= 49:
        return "Posible"
    if kd <= 69:
        return "Difícil"
    if kd <= 84:
        return "Más difícil"
    return "Muy difícil"


# ════════════════════════════════════════════════════════════════════════════
# MAIN ORCHESTRATOR
# ════════════════════════════════════════════════════════════════════════════

async def run_keyword_research(
    keyword: str,
    country_name: str,
    language_name: str,
    location_code: int,
    language_code: str,
) -> dict[str, Any]:
    """
    Execute the full keyword research pipeline.
    Returns data matching the frontend's expected structure.
    """

    async with httpx.AsyncClient(timeout=60.0) as client:

        # ── 1. PARALLEL API CALLS ─────────────────────────────────────────

        # 1a. Overview
        overview_task = fetch_api(
            "/dataforseo_labs/google/keyword_overview/live",
            [{
                "keywords": [keyword],
                "location_code": location_code,
                "language_code": language_code,
                "include_serp_info": True,
            }],
            client,
        )

        # 1b. Country volume distribution
        country_codes_map = LANGUAGE_COUNTRY_CODES.get(language_code, {})

        async def fetch_country_volume(iso: str, loc_code: int) -> dict:
            try:
                res = await fetch_api(
                    "/dataforseo_labs/google/keyword_overview/live",
                    [{
                        "keywords": [keyword],
                        "location_code": loc_code,
                        "language_code": language_code,
                        "include_serp_info": False,
                        "include_clickstream_data": False,
                    }],
                    client,
                )
                vol = safe_get(res, "tasks", 0, "result", 0, "items", 0, "keyword_info", "search_volume", default=0)
                return {"iso": iso, "search_volume": vol or 0}
            except Exception:
                return {"iso": iso, "search_volume": 0}

        country_tasks = [
            fetch_country_volume(iso, loc)
            for iso, loc in country_codes_map.items()
        ]

        # 1c. Keyword Ideas
        ideas_task = fetch_api(
            "/dataforseo_labs/google/keyword_ideas/live",
            [{
                "keywords": [keyword],
                "location_code": location_code,
                "language_code": language_code,
                "include_serp_info": True,
                "closely_variants": True,
                "ignore_synonyms": False,
                "include_clickstream_data": False,
                "limit": 100,
            }],
            client,
        )

        # 1d. Keyword Suggestions
        sugg_task = fetch_api(
            "/dataforseo_labs/google/keyword_suggestions/live",
            [{
                "keyword": keyword,
                "location_code": location_code,
                "language_code": language_code,
                "include_seed_keyword": True,
                "include_serp_info": True,
                "ignore_synonyms": True,
                "include_clickstream_data": False,
                "exact_match": False,
                "limit": 100,
            }],
            client,
        )

        # 1e. Related Keywords
        related_task = fetch_api(
            "/dataforseo_labs/google/related_keywords/live",
            [{
                "keyword": keyword,
                "location_code": location_code,
                "language_code": language_code,
                "depth": 4,
                "include_seed_keyword": True,
                "include_serp_info": True,
                "ignore_synonyms": True,
                "include_clickstream_data": False,
                "replace_with_core_keyword": False,
                "limit": 100,
            }],
            client,
        )

        # 1f. SERP Analysis
        serp_task = fetch_api(
            "/serp/google/organic/live/advanced",
            [{
                "keyword": keyword,
                "location_code": location_code,
                "language_code": language_code,
                "device": "desktop",
                "os": "windows",
                "depth": 30,
                "group_organic_results": True,
                "people_also_ask_click_depth": 4,
            }],
            client,
        )

        # ── Execute all in parallel ────────────────────────────────────────
        (
            overview_res,
            ideas_res,
            sugg_res,
            related_res,
            serp_res,
            *country_results,
        ) = await asyncio.gather(
            overview_task,
            ideas_task,
            sugg_task,
            related_task,
            serp_task,
            *country_tasks,
        )

    # ── 2. EXTRACT RAW ITEMS ──────────────────────────────────────────────

    overview_item = safe_get(overview_res, "tasks", 0, "result", 0, "items", 0) or {}
    ideas_items = safe_get(ideas_res, "tasks", 0, "result", 0, "items") or []
    sugg_items = safe_get(sugg_res, "tasks", 0, "result", 0, "items") or []

    # Related keywords have a nested structure
    raw_related = safe_get(related_res, "tasks", 0, "result", 0, "items") or []
    related_items: list[dict] = []
    for r in raw_related:
        inner_items = r.get("items") if isinstance(r.get("items"), list) else None
        if inner_items:
            for inner in inner_items:
                kd = inner.get("keyword_data")
                related_items.append(kd if kd else inner)
        elif r.get("keyword_data"):
            related_items.append(r["keyword_data"])
        else:
            related_items.append(r)
    related_items = related_items[:100]

    serp_items = safe_get(serp_res, "tasks", 0, "result", 0, "items") or []

    # ── 3. COUNTRY DISTRIBUTION ───────────────────────────────────────────

    country_volumes = [cv for cv in country_results if isinstance(cv, dict) and cv.get("search_volume", 0) > 0]
    country_volumes.sort(key=lambda c: c["search_volume"], reverse=True)
    total_vol = sum(c["search_volume"] for c in country_volumes)

    country_distribution = []
    for cv in country_volumes[:10]:
        iso = cv["iso"]
        country_distribution.append({
            "countryCode": iso.lower(),
            "countryName": ISO_TO_COUNTRY_NAME.get(iso, iso),
            "volume": cv["search_volume"],
            "flagEmoji": COUNTRY_FLAGS.get(iso, "🏳️"),
        })

    # "Otros" entry
    if len(country_volumes) > 10:
        others_vol = sum(c["search_volume"] for c in country_volumes[10:])
        country_distribution.append({
            "countryCode": "other",
            "countryName": "Otros",
            "volume": others_vol,
            "flagEmoji": "🌍",
        })

    # ── 4. OVERVIEW METRICS ───────────────────────────────────────────────

    keyword_info = overview_item.get("keyword_info") or {}
    keyword_props = overview_item.get("keyword_properties") or {}
    search_intent_info = overview_item.get("search_intent_info") or {}
    serp_info_ov = overview_item.get("serp_info") or {}

    volume = keyword_info.get("search_volume") or 0
    kd = keyword_props.get("keyword_difficulty") or 0
    intent_raw = search_intent_info.get("main_intent", "N/A")
    intent = map_intent(intent_raw)
    cpc_val = keyword_info.get("cpc") or 0
    competition_val = keyword_info.get("competition") or 0
    global_vol = keyword_info.get("search_volume") or volume  # fallback
    results_count = serp_info_ov.get("se_results_count") or 0

    monthly = keyword_info.get("monthly_searches") or []
    trend_2025 = [m for m in monthly if m.get("year") == 2025]
    # Sort ascending by month
    trend_2025.sort(key=lambda m: m.get("month", 0))
    trend_values = [m.get("search_volume", 0) for m in trend_2025]
    # Pad to 12 if needed
    while len(trend_values) < 12:
        trend_values.append(0)

    metrics = {
        "keyword": keyword,
        "volume": volume,
        "kd": kd,
        "kdLevel": compute_kd_level(kd),
        "intent": intent,
        "cpc": round(cpc_val, 2),
        "competitionLevel": round(competition_val, 2),
        "trend": trend_values[:12],
        "globalVolume": global_vol,
        "results": results_count,
    }

    # ── 5. KEYWORD IDEAS / SUGGESTIONS / RELATED ──────────────────────────

    def transform_keyword_rows(items: list[dict], source: str) -> list[dict]:
        """Transform DataForSEO keyword items into frontend-compatible rows."""
        rows = []
        for i, item in enumerate(items):
            mapped = map_keyword_row(item)
            if not mapped:
                continue
            ms = mapped.get("monthly_searches", [])
            # Sort ascending by month
            ms_sorted = sorted(ms, key=lambda m: m.get("month", 0))
            trend = [m.get("search_volume", 0) for m in ms_sorted]
            while len(trend) < 12:
                trend.append(0)

            rows.append({
                "id": f"{source}-{i}",
                "keyword": mapped["keyword"],
                "volume": mapped["volume"],
                "kd": mapped.get("keyword_difficulty", 0),
                "intent": map_intent(mapped.get("intent", "N/A")),
                "cpc": round(mapped.get("cpc", 0), 2),
                "competitionLevel": round(mapped.get("competition", 0), 2),
                "results": mapped.get("results_count", 0),
                "trend": trend[:12],
                "serpFeatures": [s.strip() for s in (mapped.get("serp_types", "") or "").split(",") if s.strip()],
                "lastUpdated": mapped.get("last_updated", "N/A"),
                "source": source,
            })
        return rows

    ideas_rows = transform_keyword_rows(ideas_items, "idea")
    sugg_rows = transform_keyword_rows(sugg_items, "suggestion")
    related_rows = transform_keyword_rows(related_items, "related")

    # ── 6. VARIATIONS / QUESTIONS for the overview page ───────────────────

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

    # Questions: filter by question words
    QUESTION_PREFIXES = [
        "cómo", "como", "qué", "que", "por qué", "por que", "cuánto", "cuanto",
        "cuándo", "cuando", "dónde", "donde", "quién", "quien", "cuál", "cual",
        "para qué", "para que", "es posible", "se puede", "es rentable",
        "how", "what", "why", "when", "where", "who", "which", "can", "do", "does",
        "is", "are", "should", "could", "would", "will",
        "comment", "pourquoi", "quand", "où", "qui", "quel", "quelle",
        "come", "perché", "quando", "dove", "chi", "quale", "cosa",
    ]

    def is_question(kw: str) -> bool:
        kw_lower = kw.strip().lower()
        for prefix in QUESTION_PREFIXES:
            if kw_lower.startswith(prefix + " ") or kw_lower == prefix:
                return True
        return False

    all_keyword_rows = sugg_rows + ideas_rows + related_rows

    variations = [to_variation(r, "variation") for r in sugg_rows[:6]]
    questions = [to_variation(r, "question") for r in all_keyword_rows if is_question(r["keyword"])][:5]
    related_kws = [to_variation(r, "related") for r in related_rows[:3]]

    # ── 7. SERP ANALYSIS ──────────────────────────────────────────────────

    serp_parsed: list[dict] = []
    for s in serp_items:
        if s.get("type") == "organic":
            try:
                domain = extract_domain(s.get("url", "")) or s.get("domain", "")
                serp_parsed.append({
                    "position": s.get("rank_group", 0),
                    "domain": domain,
                    "url": s.get("url", ""),
                    "dm": None,
                    "backlinks_est": 0,
                    "traffic": 0,
                })
            except Exception:
                pass

    # ── 8. ENRICH SERP WITH BULK TRAFFIC ──────────────────────────────────

    if serp_parsed:
        domain_set: set[str] = set()
        for it in serp_parsed:
            d = (it.get("domain") or "").replace("www.", "").lower()
            if d:
                domain_set.add(d)
        domain_list = list(domain_set)[:1000]

        if domain_list:
            async with httpx.AsyncClient(timeout=60.0) as client:
                bulk_resp = await fetch_api(
                    "/dataforseo_labs/google/bulk_traffic_estimation/live",
                    [{
                        "targets": domain_list,
                        "location_code": location_code,
                        "language_code": language_code,
                        "item_types": ["organic", "paid", "featured_snippet", "local_pack"],
                    }],
                    client,
                )

            bulk_items = safe_get(bulk_resp, "tasks", 0, "result", 0, "items") or []
            metrics_map: dict[str, dict] = {}
            for it in bulk_items:
                target = (it.get("target") or "").lower()
                if target:
                    metrics_map[target] = it.get("metrics") or {}

            # Build aligned metrics
            metrics_only = []
            for sd in serp_parsed:
                dk = (sd.get("domain") or "").replace("www.", "").lower()
                metrics_only.append(metrics_map.get(dk))

            dm_computed = compute_dm_from_metrics_array(metrics_only)

            for i, sd in enumerate(serp_parsed):
                m = metrics_only[i]
                dm_info = dm_computed[i]
                est_backlinks = estimate_backlinks_from_metrics(m) if m else 0

                traffic_val = 0.0
                if m:
                    organic_etv = (m.get("organic", {}).get("etv") or 0)
                    paid_etv = (m.get("paid", {}).get("etv") or 0)
                    featured_etv = (m.get("featured_snippet", {}).get("etv") or 0)
                    local_etv = (m.get("local_pack", {}).get("etv") or 0)
                    traffic_val = organic_etv + paid_etv + featured_etv + local_etv

                sd["dm"] = dm_info.get("dm")
                sd["backlinks_est"] = est_backlinks
                sd["traffic"] = round(traffic_val, 2)
                sd["dm_components"] = dm_info.get("components")
                sd["raw_metrics"] = m

    # ── 9. FORMAT SERP FOR FRONTEND ───────────────────────────────────────

    serp_results_out = []
    for sd in serp_parsed:
        serp_results_out.append({
            "position": sd["position"],
            "url": sd["url"],
            "domain": sd["domain"],
            "authorityScore": sd.get("dm") or 0,
            "backlinks": sd.get("backlinks_est", 0),
            "referringDomains": 0,
            "searchTraffic": sd.get("traffic", 0),
            "searchTrafficCost": 0,
            "paidKeywords": 0,
            "isLocalPack": False,
            "isFeaturedSnippet": False,
            "isPeopleAlsoAsk": False,
        })

    # ── 10. COMPILE FINAL RESPONSE ────────────────────────────────────────

    monthly_searches_out = trend_2025  # keep original for TrendBarChart

    return {
        "metrics": metrics,
        "countryDistribution": country_distribution,
        "variations": variations,
        "questions": questions,
        "relatedKeywords": related_kws,
        "clusters": [],
        "serpResults": serp_results_out,
        "plaResults": [],
        "adCopies": [],
        "adKeywordHistory": [],
        "allKeywords": all_keyword_rows,
        "monthlySearches": monthly_searches_out,
        # For DB storage
        "_raw": {
            "ideas_rows": ideas_rows,
            "sugg_rows": sugg_rows,
            "related_rows": related_rows,
            "serp_parsed": serp_parsed,
            "overview_item": overview_item,
        },
    }


# ════════════════════════════════════════════════════════════════════════════
# SINGLE KEYWORD REFRESH (lightweight — overview only)
# ════════════════════════════════════════════════════════════════════════════

async def refresh_single_keyword(
    keyword: str,
    location_code: int,
    language_code: str,
) -> dict:
    """
    Fetch fresh overview data for a single keyword.
    Returns volume, KD, intent, CPC, competition, trend, results, lastUpdated.
    Much cheaper than full research — just 1 API call.
    """
    async with httpx.AsyncClient(timeout=45.0) as client:
        overview_res = await fetch_api(
            "/dataforseo_labs/google/keyword_overview/live",
            [{
                "keywords": [keyword],
                "location_code": location_code,
                "language_code": language_code,
                "include_serp_info": True,
            }],
            client,
        )

    item = safe_get(overview_res, "tasks", 0, "result", 0, "items", 0) or {}

    keyword_info = item.get("keyword_info") or {}
    keyword_props = item.get("keyword_properties") or {}
    search_intent = item.get("search_intent_info") or {}
    serp_info = item.get("serp_info") or {}

    monthly = keyword_info.get("monthly_searches") or []
    past_year = sorted(
        [m for m in monthly if m.get("year") == 2025],
        key=lambda m: m.get("month", 0),
    )
    trend = [m.get("search_volume", 0) for m in past_year]
    while len(trend) < 12:
        trend.append(0)

    serp_features = serp_info.get("serp_item_types") or []

    return {
        "keyword": keyword,
        "volume": keyword_info.get("search_volume") or 0,
        "kd": keyword_props.get("keyword_difficulty") or 0,
        "intent": map_intent(search_intent.get("main_intent", "N/A")),
        "cpc": round(keyword_info.get("cpc") or 0, 2),
        "competitionLevel": round(keyword_info.get("competition") or 0, 2),
        "results": serp_info.get("se_results_count") or 0,
        "trend": trend[:12],
        "serpFeatures": [s.strip() for s in serp_features if s.strip()],
        "lastUpdated": keyword_info.get("last_updated_time") or serp_info.get("last_updated_time", "N/A"),
    }

