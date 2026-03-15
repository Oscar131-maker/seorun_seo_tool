"""Pydantic schemas for API request/response validation."""

from __future__ import annotations
from typing import Optional
from pydantic import BaseModel


# ────────────────────────────────────────────────────────────────
# Request
# ────────────────────────────────────────────────────────────────
class LoginRequest(BaseModel):
    email: str
    password: str

class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"

class KeywordResearchRequest(BaseModel):
    keyword: str
    country: str           # e.g. "España", "Estados Unidos"
    language: str           # e.g. "Español", "Inglés"


# ────────────────────────────────────────────────────────────────
# Response sub-models (match frontend TypeScript types)
# ────────────────────────────────────────────────────────────────
class MonthlySearch(BaseModel):
    year: int
    month: int
    search_volume: int


class CountryVolume(BaseModel):
    countryCode: str
    countryName: str
    volume: int
    flagEmoji: str


class KeywordMetricsOut(BaseModel):
    keyword: str
    volume: int
    kd: float
    kdLevel: str
    intent: str
    cpc: float
    competitionLevel: float
    trend: list[int]       # 12 monthly values
    globalVolume: int
    results: int


class KeywordRow(BaseModel):
    """Used for ideas, suggestions, related keywords, and also KeywordMagicTool."""
    id: str
    keyword: str
    volume: int
    kd: float
    intent: str
    cpc: float
    competitionLevel: float
    results: int
    trend: list[int]
    serpFeatures: list[str]
    lastUpdated: str
    source: str = ""       # 'idea', 'suggestion', 'related'


class SerpResultOut(BaseModel):
    position: int
    url: str
    domain: str
    authorityScore: int
    backlinks: int
    referringDomains: int
    searchTraffic: float
    searchTrafficCost: float
    paidKeywords: int
    isLocalPack: bool = False
    isFeaturedSnippet: bool = False
    isPeopleAlsoAsk: bool = False


class KeywordVariationOut(BaseModel):
    keyword: str
    volume: int
    kd: float
    intent: str
    cpc: float
    trend: list[int]
    competitionLevel: float
    type: str   # 'variation', 'question', 'related'


class KeywordOverviewOut(BaseModel):
    """Full response for /api/keywords/research — matches KeywordOverviewData TS type."""
    metrics: KeywordMetricsOut
    countryDistribution: list[CountryVolume]
    variations: list[KeywordVariationOut]
    questions: list[KeywordVariationOut]
    relatedKeywords: list[KeywordVariationOut]
    clusters: list[dict] = []
    serpResults: list[SerpResultOut]
    plaResults: list[dict] = []
    adCopies: list[dict] = []
    adKeywordHistory: list[int] = []
    # Magic tool combined data
    allKeywords: list[KeywordRow]


class SearchHistoryItem(BaseModel):
    id: int
    keyword: str
    country_name: str
    language_name: str
    volume: int
    keyword_difficulty: float
    intent: str
    created_at: str


# ══════════════════════════════════════════════════════════════════════════
# COMPETITIVE ANALYSIS SCHEMAS
# ══════════════════════════════════════════════════════════════════════════

class DomainAnalysisRequest(BaseModel):
    """Request to analyze a single domain."""
    domain: str
    country: str           # e.g. "México", "España"


class DomainComparisonRequest(BaseModel):
    """Request to compare multiple domains."""
    main_domain: str
    competitors: list[str]  # up to 4 competitor domains
    country: str


class KeywordGapRequest(BaseModel):
    """Request for keyword gap analysis between domains."""
    main_domain: str
    competitors: list[str]
    country: str


class DomainAnalysisHistoryItem(BaseModel):
    id: int
    domain: str
    location_name: str
    authority_score: int
    organic_traffic: int
    organic_keywords: int
    created_at: str

