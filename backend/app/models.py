"""SQLAlchemy ORM models for keyword research data."""

from datetime import datetime, timezone
from sqlalchemy import (
    Column, Integer, String, Float, Text, DateTime, ForeignKey, JSON, BigInteger,
)
from sqlalchemy.orm import relationship

from app.database import Base


class KeywordSearch(Base):
    """Stores each keyword research query and its overview data."""
    __tablename__ = "keyword_searches"

    id = Column(Integer, primary_key=True, autoincrement=True)
    keyword = Column(String(500), nullable=False, index=True)
    country_name = Column(String(100), nullable=False)
    country_code = Column(String(10), nullable=True)
    language_name = Column(String(50), nullable=False)
    language_code = Column(String(10), nullable=False)
    location_code = Column(Integer, nullable=False)

    # Overview metrics
    volume = Column(Integer, default=0)
    keyword_difficulty = Column(Float, default=0)
    global_volume = Column(Integer, default=0)
    intent = Column(String(50), default="N/A")
    cpc = Column(Float, default=0)
    competition = Column(Float, default=0)
    results_count = Column(BigInteger, default=0)

    # JSON fields for complex data
    monthly_searches = Column(JSON, default=list)
    country_distribution = Column(JSON, default=list)

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow,
                        onupdate=datetime.utcnow)

    # Relationships
    keyword_results = relationship("KeywordResult", back_populates="search", cascade="all, delete-orphan")
    serp_results = relationship("SerpResult", back_populates="search", cascade="all, delete-orphan")


class KeywordResult(Base):
    """Individual keyword row — can be idea, suggestion, or related."""
    __tablename__ = "keyword_results"

    id = Column(Integer, primary_key=True, autoincrement=True)
    search_id = Column(Integer, ForeignKey("keyword_searches.id", ondelete="CASCADE"), nullable=False)
    source = Column(String(20), nullable=False)  # 'idea', 'suggestion', 'related'

    keyword = Column(String(500), nullable=False)
    volume = Column(Integer, default=0)
    intent = Column(String(50), default="N/A")
    keyword_difficulty = Column(Float, default=0)
    cpc = Column(Float, default=0)
    competition = Column(Float, default=0)
    results_count = Column(BigInteger, default=0)
    serp_types = Column(Text, default="")
    last_updated = Column(String(100), default="N/A")

    # Trend data as JSON
    monthly_searches = Column(JSON, default=list)

    search = relationship("KeywordSearch", back_populates="keyword_results")


class SerpResult(Base):
    """SERP analysis result for a keyword search."""
    __tablename__ = "serp_results"

    id = Column(Integer, primary_key=True, autoincrement=True)
    search_id = Column(Integer, ForeignKey("keyword_searches.id", ondelete="CASCADE"), nullable=False)

    position = Column(Integer, nullable=False)
    domain = Column(String(500), default="")
    url = Column(Text, default="")
    dm = Column(Integer, nullable=True)
    backlinks_est = Column(Integer, default=0)
    traffic = Column(Float, default=0)

    # Raw metrics as JSON
    dm_components = Column(JSON, nullable=True)
    raw_metrics = Column(JSON, nullable=True)

    search = relationship("KeywordSearch", back_populates="serp_results")


# ══════════════════════════════════════════════════════════════════════════
# COMPETITIVE ANALYSIS MODELS
# ══════════════════════════════════════════════════════════════════════════

class DomainAnalysis(Base):
    """Cache of a full domain SEO analysis from DataForSEO."""
    __tablename__ = "domain_analyses"

    id = Column(Integer, primary_key=True, autoincrement=True)
    domain = Column(String(500), nullable=False, index=True)
    location_name = Column(String(100), nullable=False)   # "Mexico", "Spain", etc.
    language_name = Column(String(50), nullable=False)     # "Spanish", "English", etc.
    location_code = Column(Integer, nullable=True)

    # Overview metrics
    authority_score = Column(Integer, default=0)
    organic_traffic = Column(Integer, default=0)
    organic_keywords = Column(Integer, default=0)
    traffic_trend_pct = Column(Float, default=0)
    keywords_trend_pct = Column(Float, default=0)

    # JSON blobs for charts
    position_distribution = Column(JSON, default=dict)
    intent_distribution = Column(JSON, default=dict)
    historical_traffic = Column(JSON, default=list)
    country_distribution = Column(JSON, default=list)

    # JSON blobs for auxiliary tables
    top_pages = Column(JSON, default=list)
    top_competitors = Column(JSON, default=list)

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    ranked_keywords = relationship(
        "DomainRankedKeyword", back_populates="analysis",
        cascade="all, delete-orphan",
    )


class DomainRankedKeyword(Base):
    """Individual ranked keyword for a domain — stored relationally for efficient queries."""
    __tablename__ = "domain_ranked_keywords"

    id = Column(Integer, primary_key=True, autoincrement=True)
    domain_analysis_id = Column(
        Integer, ForeignKey("domain_analyses.id", ondelete="CASCADE"), nullable=False,
    )

    keyword = Column(String(500), nullable=False, index=True)
    intent = Column(String(50), default="unknown")
    position = Column(Integer, default=0)
    search_volume = Column(Integer, default=0)
    cpc = Column(Float, default=0)
    kd = Column(Float, default=0)
    etv = Column(Float, default=0)               # estimated traffic value
    url = Column(Text, default="")                # ranking URL
    serp_features = Column(JSON, default=list)
    traffic_share_pct = Column(Float, default=0)
    last_updated = Column(String(100), default="")
    domain = Column(String(500), default="")      # domain that ranks (same as parent)

    analysis = relationship("DomainAnalysis", back_populates="ranked_keywords")

# ────────────────────────────────────────────────────────────────
# COMPARISON AND GAP CACHING MODELS
# ────────────────────────────────────────────────────────────────

class DomainComparisonCache(Base):
    """Cache for domain comparison requests to save DataForSEO credits."""
    __tablename__ = "domain_comparison_cache"

    id = Column(Integer, primary_key=True, autoincrement=True)
    domains_hash = Column(String(1000), nullable=False, index=True) # e.g. "domain1.com,domain2.com" sorted
    location_name = Column(String(100), nullable=False)
    language_name = Column(String(50), nullable=False, server_default="Spanish")

    data = Column(JSON, default=dict)

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class KeywordGapCache(Base):
    """Cache for keyword gap requests to save DataForSEO credits."""
    __tablename__ = "keyword_gap_cache"

    id = Column(Integer, primary_key=True, autoincrement=True)
    domains_hash = Column(String(1000), nullable=False, index=True) # e.g. "domain1.com,domain2.com" sorted
    location_name = Column(String(100), nullable=False)
    language_name = Column(String(50), nullable=False, default="Spanish")

    data = Column(JSON, default=dict)

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

