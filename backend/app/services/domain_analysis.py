"""
Domain Analysis Service — Async adaptation of the user's DataForSEO scripts.

Provides three main functions:
  1. run_domain_analysis()   — Full SEO overview of a single domain
  2. run_domain_comparison() — Compare metrics across multiple domains
  3. run_keyword_gap()       — Find keyword gaps between domains
"""

from __future__ import annotations
import logging
import math
from datetime import datetime

import httpx

from app.services.dataforseo import fetch_api, safe_get

logger = logging.getLogger(__name__)


# ═══════════════════════════════════════════════════════════════════════════
# HELPERS
# ═══════════════════════════════════════════════════════════════════════════

def calculate_authority_score(etv: float, kw_count: int) -> int:
    """Calculate a 0-100 authority score based on estimated traffic and keyword count."""
    if etv <= 0 and kw_count <= 0:
        return 0
    etv_weight = 10
    kw_weight = 6.66
    etv_log = math.log10(etv + 1)
    count_log = math.log10(kw_count + 1)
    score = (etv_log * etv_weight) + (count_log * kw_weight)
    return min(100, max(0, round(score)))


def is_branded(keyword: str, domain: str) -> bool:
    """Simple branded keyword detection: brand name (without TLD) appears in keyword."""
    brand_name = domain.split(".")[0].lower()
    return brand_name in (keyword or "").lower()


# ═══════════════════════════════════════════════════════════════════════════
# 1. DOMAIN ANALYSIS (Scripts 1 — full overview)
# ═══════════════════════════════════════════════════════════════════════════

async def run_domain_analysis(
    domain: str,
    location_name: str,   # DataForSEO English name: "Mexico"
    language_name: str,    # DataForSEO English name: "Spanish"
) -> dict:
    """
    Execute a complete domain analysis against DataForSEO.
    Returns a dict with overview, charts, and tables matching the JSON structure.
    """
    logger.info("🔍 Starting domain analysis: %s (%s/%s)", domain, location_name, language_name)

    report: dict = {
        "overview": {},
        "charts": {},
        "tables": {},
    }

    async with httpx.AsyncClient() as client:
        total_etv = 0
        total_kw = 0

        # ── 1. Domain Rank Overview ──────────────────────────────────────
        overview_payload = [{
            "target": domain,
            "location_name": location_name,
            "language_name": language_name,
        }]
        overview_res = await fetch_api(
            "/dataforseo_labs/google/domain_rank_overview/live",
            overview_payload, client,
        )

        items = safe_get(overview_res, "tasks", 0, "result", 0, "items", default=[])
        if items:
            metrics = safe_get(items, 0, "metrics", "organic", default={})
            total_etv = metrics.get("etv", 0)
            total_kw = metrics.get("count", 0)

            report["overview"]["organic_traffic"] = round(total_etv)
            report["overview"]["organic_keywords"] = total_kw
            report["overview"]["authority_score"] = calculate_authority_score(total_etv, total_kw)
            report["overview"]["traffic_trend_pct"] = 0
            report["overview"]["keywords_trend_pct"] = 0

            report["charts"]["position_distribution"] = {
                "top_1_3": metrics.get("pos_1", 0) + metrics.get("pos_2_3", 0),
                "top_4_10": metrics.get("pos_4_10", 0),
                "top_11_20": metrics.get("pos_11_20", 0),
                "top_21_50": (
                    metrics.get("pos_21_30", 0)
                    + metrics.get("pos_31_40", 0)
                    + metrics.get("pos_41_50", 0)
                ),
                "top_51_100": sum(
                    metrics.get(f"pos_{i}1_{i+1}0", 0) for i in range(5, 9)
                ) + metrics.get("pos_91_100", 0),
            }

            report["charts"]["country_distribution"] = [{
                "country_code": location_name[:2].upper(),
                "visibility_percentage": 100,
                "traffic": round(total_etv),
            }]

        # ── 2. Historical Rank Overview ──────────────────────────────────
        hist_payload = [{
            "target": domain,
            "location_name": location_name,
            "language_name": language_name,
        }]
        hist_res = await fetch_api(
            "/dataforseo_labs/google/historical_rank_overview/live",
            hist_payload, client,
        )

        hist_items = safe_get(hist_res, "tasks", 0, "result", 0, "items", default=[])
        if hist_items:
            historical_data = []
            for item in hist_items:
                month_str = f"{item['year']}-{str(item['month']).zfill(2)}"
                org = safe_get(item, "metrics", "organic", default={})
                historical_data.append({
                    "date": month_str,
                    "traffic_volume": round(org.get("etv", 0)),
                    "keywords_count": org.get("count", 0),
                })
            historical_data = sorted(historical_data, key=lambda x: x["date"])
            report["charts"]["historical_traffic"] = historical_data

            # Trend % vs previous month
            if len(historical_data) >= 2:
                curr, prev = historical_data[-1], historical_data[-2]
                if prev["traffic_volume"] > 0:
                    report["overview"]["traffic_trend_pct"] = round(
                        ((curr["traffic_volume"] - prev["traffic_volume"]) / prev["traffic_volume"]) * 100, 2
                    )
                else:
                    report["overview"]["traffic_trend_pct"] = 0

                if prev["keywords_count"] > 0:
                    report["overview"]["keywords_trend_pct"] = round(
                        ((curr["keywords_count"] - prev["keywords_count"]) / prev["keywords_count"]) * 100, 2
                    )
                else:
                    report["overview"]["keywords_trend_pct"] = 0

        # ── 3. Ranked Keywords ───────────────────────────────────────────
        kw_payload = [{
            "target": domain,
            "location_name": location_name,
            "language_name": language_name,
            "limit": 1000,
            "order_by": ["keyword_data.keyword_info.search_volume,desc"],
        }]
        kw_res = await fetch_api(
            "/dataforseo_labs/google/ranked_keywords/live",
            kw_payload, client,
        )

        intent_counts = {"informational": 0, "navigational": 0, "commercial": 0, "transactional": 0}
        top_keywords = []

        kw_items = safe_get(kw_res, "tasks", 0, "result", 0, "items", default=[])
        for item in kw_items:
            k_data = item.get("keyword_data", {})
            r_elem = safe_get(item, "ranked_serp_element", "serp_item", default={})

            intent = safe_get(k_data, "search_intent_info", "main_intent", default="unknown")
            if intent in intent_counts:
                intent_counts[intent] += 1

            kw_etv = r_elem.get("etv", 0) or 0
            share_pct = round((kw_etv / total_etv) * 100, 2) if total_etv > 0 else 0

            top_keywords.append({
                "keyword": k_data.get("keyword"),
                "intent": intent,
                "position": r_elem.get("rank_absolute"),
                "search_volume": safe_get(k_data, "keyword_info", "search_volume", default=0),
                "cpc": safe_get(k_data, "keyword_info", "cpc", default=0),
                "traffic_volume_etv": kw_etv,
                "url": r_elem.get("url", ""),
                "serp_features": safe_get(item, "ranked_serp_element", "serp_item_types", default=[]),
                "domain": r_elem.get("domain", ""),
                "last_updated": safe_get(item, "ranked_serp_element", "last_updated_time", default=""),
                "traffic_share_percentage": share_pct,
                "kd": safe_get(k_data, "keyword_properties", "keyword_difficulty", default=0),
            })

        report["tables"]["top_keywords"] = top_keywords

        # Intent distribution %
        total_intent = sum(intent_counts.values())
        if total_intent > 0:
            report["charts"]["intent_distribution"] = {
                k: round((v / total_intent) * 100, 2) for k, v in intent_counts.items()
            }
        else:
            report["charts"]["intent_distribution"] = intent_counts

        # ── 4. Competitors Domain ────────────────────────────────────────
        comp_payload = [{
            "target": domain,
            "location_name": location_name,
            "language_name": language_name,
            "limit": 1000,
        }]
        comp_res = await fetch_api(
            "/dataforseo_labs/google/competitors_domain/live",
            comp_payload, client,
        )

        top_competitors = []
        comp_items = safe_get(comp_res, "tasks", 0, "result", 0, "items", default=[])
        for item in comp_items:
            c_domain = item.get("domain", "")
            common_kw = item.get("intersections", 0)
            full_metrics = safe_get(item, "full_domain_metrics", "organic", default={})
            total_kw_comp = full_metrics.get("count", 0)
            competitiveness = round((common_kw / total_kw) * 100, 2) if total_kw > 0 else 0

            top_competitors.append({
                "competitor_domain": c_domain,
                "competitiveness_level_pct": competitiveness,
                "common_keywords": common_kw,
                "search_engine_keywords": total_kw_comp,
                "total_traffic": round(full_metrics.get("etv", 0)),
            })
        report["tables"]["top_competitors"] = top_competitors

        # ── 5. Relevant Pages ────────────────────────────────────────────
        pages_payload = [{
            "target": domain,
            "location_name": location_name,
            "language_name": language_name,
            "limit": 1000,
        }]
        pages_res = await fetch_api(
            "/dataforseo_labs/google/relevant_pages/live",
            pages_payload, client,
        )

        top_pages = []
        pages_items = safe_get(pages_res, "tasks", 0, "result", 0, "items", default=[])
        for item in pages_items:
            p_metrics = safe_get(item, "metrics", "organic", default={})
            page_etv = p_metrics.get("etv", 0)
            share_pct = round((page_etv / total_etv) * 100, 2) if total_etv > 0 else 0

            top_pages.append({
                "url": item.get("page_address", ""),
                "estimated_traffic": round(page_etv),
                "traffic_share_percentage": share_pct,
                "keywords_count": p_metrics.get("count", 0),
            })
        report["tables"]["top_pages"] = top_pages

    logger.info("✅ Domain analysis complete for %s", domain)
    return report


# ═══════════════════════════════════════════════════════════════════════════
# 2. DOMAIN COMPARISON (Script 2)
# ═══════════════════════════════════════════════════════════════════════════

async def run_domain_comparison(
    all_domains: list[str],
    location_name: str,
    language_name: str,
) -> dict:
    """
    Compare multiple domains. For each domain, fetches overview, historical,
    and ranked keywords to compute comparison matrices.
    """
    logger.info("📊 Starting domain comparison: %s", all_domains)

    result: dict = {
        "matrix": {
            "authority_score": {},
            "organic_traffic": {},
            "organic_keywords": {},
            "backlinks": {},
            "referring_domains": {},
        },
        "charts": {
            "traffic_share": {},
            "branded_vs_non_branded": {},
            "historical_traffic": {},
        },
    }

    total_traffic = 0

    async with httpx.AsyncClient() as client:
        for d in all_domains:
            logger.info("  Processing comparison domain: %s", d)

            # ── Overview ──
            ov_res = await fetch_api(
                "/dataforseo_labs/google/domain_rank_overview/live",
                [{"target": d, "location_name": location_name, "language_name": language_name}],
                client,
            )
            ov_items = safe_get(ov_res, "tasks", 0, "result", 0, "items", default=[])
            mets = safe_get(ov_items, 0, "metrics", "organic", default={}) if ov_items else {}

            d_etv = mets.get("etv", 0)
            d_kw = mets.get("count", 0)

            result["matrix"]["organic_traffic"][d] = round(d_etv)
            result["matrix"]["organic_keywords"][d] = d_kw
            result["matrix"]["authority_score"][d] = calculate_authority_score(d_etv, d_kw)

            # Estimated backlinks/ref domains
            est_ref = round((d_kw * 0.14) + (math.sqrt(d_etv) * 0.5)) if d_kw > 0 or d_etv > 0 else 0
            if est_ref == 0 and d_kw > 0:
                est_ref = round(d_kw * 0.7)
            est_bl = round((est_ref * 12.3) + d_kw) if est_ref > 0 else 0

            result["matrix"]["referring_domains"][d] = est_ref
            result["matrix"]["backlinks"][d] = est_bl
            total_traffic += d_etv

            # ── Historical ──
            hist_res = await fetch_api(
                "/dataforseo_labs/google/historical_rank_overview/live",
                [{"target": d, "location_name": location_name, "language_name": language_name}],
                client,
            )
            hist_items = safe_get(hist_res, "tasks", 0, "result", 0, "items", default=[])
            hist_data = []
            for itm in hist_items:
                org = safe_get(itm, "metrics", "organic", default={})
                hist_data.append({
                    "date": f"{itm['year']}-{str(itm['month']).zfill(2)}",
                    "traffic_volume": round(org.get("etv", 0)),
                })
            result["charts"]["historical_traffic"][d] = sorted(hist_data, key=lambda x: x["date"])

            # ── Branded vs Non-Branded ──
            kw_res = await fetch_api(
                "/dataforseo_labs/google/ranked_keywords/live",
                [{
                    "target": d,
                    "location_name": location_name,
                    "language_name": language_name,
                    "limit": 1000,
                    "order_by": ["keyword_data.keyword_info.search_volume,desc"],
                }],
                client,
            )
            branded_etv = 0
            non_branded_etv = 0
            kw_items = safe_get(kw_res, "tasks", 0, "result", 0, "items", default=[])
            for itm in kw_items:
                kw = safe_get(itm, "keyword_data", "keyword", default="")
                kw_etv = safe_get(itm, "ranked_serp_element", "serp_item", "etv", default=0) or 0
                if not kw:
                    continue
                if is_branded(kw, d):
                    branded_etv += kw_etv
                else:
                    non_branded_etv += kw_etv

            tot = branded_etv + non_branded_etv
            if tot > 0:
                result["charts"]["branded_vs_non_branded"][d] = {
                    "branded": round((branded_etv / tot) * 100, 2),
                    "non_branded": round((non_branded_etv / tot) * 100, 2),
                }
            else:
                result["charts"]["branded_vs_non_branded"][d] = {"branded": 0, "non_branded": 0}

    # Traffic share
    for d in all_domains:
        d_etv = result["matrix"]["organic_traffic"][d]
        result["charts"]["traffic_share"][d] = round((d_etv / total_traffic) * 100, 2) if total_traffic > 0 else 0

    logger.info("✅ Domain comparison complete")
    return result


# ═══════════════════════════════════════════════════════════════════════════
# 3. KEYWORD GAP (Script 3)
# ═══════════════════════════════════════════════════════════════════════════

async def run_keyword_gap(
    main_domain: str,
    competitors: list[str],
    location_name: str,
    language_name: str,
) -> dict:
    """
    Analyze keyword gap between a main domain and its competitors.
    Fetches ranked keywords for each domain and computes intersections.
    """
    all_domains = [main_domain] + competitors
    logger.info("🔀 Starting keyword gap: %s", all_domains)

    kw_master: dict = {}

    async with httpx.AsyncClient() as client:
        for d in all_domains:
            logger.info("  Fetching keywords for: %s", d)
            kw_res = await fetch_api(
                "/dataforseo_labs/google/ranked_keywords/live",
                [{
                    "target": d,
                    "location_name": location_name,
                    "language_name": language_name,
                    "limit": 1000,
                    "order_by": ["keyword_data.keyword_info.search_volume,desc"],
                }],
                client,
            )

            kw_items = safe_get(kw_res, "tasks", 0, "result", 0, "items", default=[])
            for itm in kw_items:
                k_data = itm.get("keyword_data", {})
                r_elem = safe_get(itm, "ranked_serp_element", "serp_item", default={})
                kw = k_data.get("keyword")
                if not kw:
                    continue

                pos = r_elem.get("rank_absolute") or 0
                intent = safe_get(k_data, "search_intent_info", "main_intent", default="unknown")
                vol = safe_get(k_data, "keyword_info", "search_volume", default=0)
                cpc = safe_get(k_data, "keyword_info", "cpc", default=0)
                kd = safe_get(k_data, "keyword_properties", "keyword_difficulty", default=0)
                comp_den = safe_get(k_data, "keyword_info", "competition", default=0)

                if kw not in kw_master:
                    kw_master[kw] = {
                        "keyword": kw,
                        "intent": intent,
                        "search_volume": vol,
                        "keyword_difficulty": kd,
                        "cpc": cpc,
                        "competitive_density": comp_den,
                        "positions": {},
                    }
                kw_master[kw]["positions"][d] = pos

    # ── Calculate venn diagram + states ───────────────────────────────
    venn: dict = {"shared_keywords_count": 0}
    for d in all_domains:
        key = f"unique_{d.replace('.', '_')}"
        venn[key] = 0

    final_table = []
    for kw_text, k_info in kw_master.items():
        pos_dict = k_info["positions"]
        in_main = main_domain in pos_dict
        in_comps = [c for c in competitors if c in pos_dict]

        state = "Desconocido"

        if in_main and len(in_comps) > 0:
            venn["shared_keywords_count"] += 1
            main_pos = pos_dict[main_domain]
            comp_best_pos = min(pos_dict[c] for c in in_comps)
            states = ["Compartidas"]
            if main_pos < comp_best_pos:
                states.append("Fuertes")
            elif main_pos > comp_best_pos:
                states.append("Débiles")
            state = ", ".join(states)
        elif in_main and len(in_comps) == 0:
            state = "Únicas"
            venn[f"unique_{main_domain.replace('.', '_')}"] += 1
        elif not in_main and len(in_comps) > 0:
            state = "Faltantes"
            if len(in_comps) == 1:
                c = in_comps[0]
                venn[f"unique_{c.replace('.', '_')}"] += 1

        k_info["state"] = state
        if len(final_table) <= 5000:
            final_table.append(k_info)

    final_table = sorted(final_table, key=lambda x: x.get("search_volume") or 0, reverse=True)

    logger.info("✅ Keyword gap complete. Total keywords: %d", len(final_table))
    return {
        "venn_diagram": venn,
        "table": final_table,
    }
