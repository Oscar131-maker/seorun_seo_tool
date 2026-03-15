import { useState, useMemo, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ExternalLink, ArrowDownWideNarrow, Loader2 } from 'lucide-react';
import { CompetitorLevelBar, IntentBadge, DomainSearchForm } from '../../components/shared';
import { useDomain, type DomainAnalysisData } from '../../context/DomainContext';
import type { SearchIntent } from '../../types/seo';
import styles from './DomainOverview.module.css';

// ═══════════════════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════════════════

const fmt = (n: number) => n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1_000 ? `${(n / 1_000).toFixed(1)}K` : n.toLocaleString('es-MX');

function getAuthorityBadge(score: number): { label: string; className: string } {
    if (score >= 60) return { label: 'Excelente', className: styles.badgeExcellent };
    if (score >= 40) return { label: 'Buena', className: styles.badgeGood };
    if (score >= 20) return { label: 'Regular', className: styles.badgeRegular };
    return { label: 'Baja', className: styles.badgeLow };
}

const INTENT_COLORS: Record<string, string> = {
    informational: '#4db6f5',
    navigational: '#ce93d8',
    commercial: '#fbbc05',
    transactional: '#34a853',
};

const INTENT_LABELS: Record<string, string> = {
    informational: 'Informativo',
    navigational: 'De navegación',
    commercial: 'Comercial',
    transactional: 'Transaccional',
};

const COMP_COLORS = ['#7c4dff', '#00bcd4', '#e91e63', '#ff9800', '#4caf50', '#795548', '#607d8b', '#ff5722', '#3f51b5', '#009688'];

type HistoricalEntry = { date: string; traffic_volume: number; keywords_count: number };

function filterByTimeRange(data: HistoricalEntry[], rangeKey: string): HistoricalEntry[] {
    if (rangeKey === 'Todo el tiempo') return data;
    const now = new Date();
    let months = 6;
    if (rangeKey === '1A') months = 12;
    else if (rangeKey === '2A') months = 24;
    const cutoff = new Date(now.getFullYear(), now.getMonth() - months, 1);
    return data.filter(d => new Date(d.date + '-01') >= cutoff);
}

// ═══════════════════════════════════════════════════════════════════════════
// PERSISTENT TOOLTIP COMPONENT
// ═══════════════════════════════════════════════════════════════════════════

interface PersistentTooltipProps {
    children: React.ReactNode;
    style?: React.CSSProperties;
    onMouseEnter?: () => void;
    onMouseLeave?: () => void;
}

const PersistentTooltip: React.FC<PersistentTooltipProps> = ({ children, style, onMouseEnter, onMouseLeave }) => (
    <div
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
        style={{
            position: 'absolute',
            background: '#fff',
            border: '1px solid #e5e7eb',
            boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
            borderRadius: 6,
            padding: '8px 12px',
            zIndex: 999,
            minWidth: 160,
            ...style,
        }}
    >
        {children}
    </div>
);


// ═══════════════════════════════════════════════════════════════════════════
// COMPONENT
// ═══════════════════════════════════════════════════════════════════════════

const DomainOverview: React.FC = () => {
    const { analysisData, isLoading, error, analyzeDomain, currentDomain } = useDomain();
    const navigate = useNavigate();
    const [timeRangeLabel, setTimeRangeLabel] = useState('Todo el tiempo');

    // Traffic chart tooltip - persistent on hover
    const [hoveredPoint, setHoveredPoint] = useState<{ x: number, y: number, data: HistoricalEntry } | null>(null);
    const tooltipTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const clearTooltipTimeout = useCallback(() => {
        if (tooltipTimeoutRef.current) {
            clearTimeout(tooltipTimeoutRef.current);
            tooltipTimeoutRef.current = null;
        }
    }, []);

    const handlePointEnter = useCallback((x: number, y: number, data: HistoricalEntry) => {
        clearTooltipTimeout();
        setHoveredPoint({ x, y, data });
    }, [clearTooltipTimeout]);

    const handlePointLeave = useCallback(() => {
        tooltipTimeoutRef.current = setTimeout(() => {
            setHoveredPoint(null);
        }, 150);
    }, []);

    const handleTooltipEnter = useCallback(() => {
        clearTooltipTimeout();
    }, [clearTooltipTimeout]);

    const handleTooltipLeave = useCallback(() => {
        setHoveredPoint(null);
    }, []);

    // Position distribution tooltip - persistent on hover
    const [hoveredPosBar, setHoveredPosBar] = useState<{ index: number; value: number; range: string } | null>(null);
    const posTooltipTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const clearPosTooltipTimeout = useCallback(() => {
        if (posTooltipTimeoutRef.current) {
            clearTimeout(posTooltipTimeoutRef.current);
            posTooltipTimeoutRef.current = null;
        }
    }, []);

    const handlePosBarEnter = useCallback((index: number, value: number, range: string) => {
        clearPosTooltipTimeout();
        setHoveredPosBar({ index, value, range });
    }, [clearPosTooltipTimeout]);

    const handlePosBarLeave = useCallback(() => {
        posTooltipTimeoutRef.current = setTimeout(() => {
            setHoveredPosBar(null);
        }, 150);
    }, []);

    const handlePosTooltipEnter = useCallback(() => {
        clearPosTooltipTimeout();
    }, [clearPosTooltipTimeout]);

    const handlePosTooltipLeave = useCallback(() => {
        setHoveredPosBar(null);
    }, []);

    // Bubble map tooltip - persistent on hover
    const [hoveredBubble, setHoveredBubble] = useState<number | null>(null);
    const bubbleTooltipTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const clearBubbleTooltipTimeout = useCallback(() => {
        if (bubbleTooltipTimeoutRef.current) {
            clearTimeout(bubbleTooltipTimeoutRef.current);
            bubbleTooltipTimeoutRef.current = null;
        }
    }, []);

    const handleBubbleEnter = useCallback((index: number) => {
        clearBubbleTooltipTimeout();
        setHoveredBubble(index);
    }, [clearBubbleTooltipTimeout]);

    const handleBubbleLeave = useCallback(() => {
        bubbleTooltipTimeoutRef.current = setTimeout(() => {
            setHoveredBubble(null);
        }, 150);
    }, []);

    const handleBubbleTooltipEnter = useCallback(() => {
        clearBubbleTooltipTimeout();
    }, [clearBubbleTooltipTimeout]);

    const handleBubbleTooltipLeave = useCallback(() => {
        setHoveredBubble(null);
    }, []);

    const hasData = !!analysisData;
    const ad = analysisData as DomainAnalysisData | null;
    const displayDomain = ad?.domain || '';
    const ov = ad?.overview || { authority_score: 0, organic_traffic: 0, organic_keywords: 0, traffic_trend_pct: 0, keywords_trend_pct: 0 };

    // ── Derived data ────────────────────────────────────────────────────
    const keywords = ad?.tables?.top_keywords || [];
    const competitors = ad?.tables?.top_competitors || [];
    const currentCountry = 'México';

    // Intent distribution computed from top_keywords
    const intentData = useMemo(() => {
        if (!keywords.length) return [];
        const groups: Record<string, { count: number; traffic: number }> = {};
        for (const kw of keywords) {
            const intent = kw.intent || 'unknown';
            if (!groups[intent]) groups[intent] = { count: 0, traffic: 0 };
            groups[intent].count++;
            groups[intent].traffic += kw.traffic_volume_etv || 0;
        }
        const total = keywords.length;
        return Object.entries(groups)
            .filter(([key]) => key !== 'unknown')
            .map(([intent, { count, traffic }]) => ({
                intent,
                label: INTENT_LABELS[intent] || intent,
                color: INTENT_COLORS[intent] || '#999',
                percentage: Math.round((count / total) * 1000) / 10,
                count,
                traffic: Math.round(traffic),
            }))
            .sort((a, b) => b.percentage - a.percentage);
    }, [keywords]);

    // Position distribution from API
    const posDistribution = useMemo(() => {
        const pd = ad?.charts?.position_distribution;
        if (!pd) return [];
        const entries = [
            { range: '1-3', value: pd.top_1_3 || 0 },
            { range: '4-10', value: pd.top_4_10 || 0 },
            { range: '11-20', value: pd.top_11_20 || 0 },
            { range: '21-50', value: pd.top_21_50 || 0 },
            { range: '51-100', value: pd.top_51_100 || 0 },
        ];
        const maxVal = Math.max(...entries.map(e => e.value), 1);
        return entries.map(e => ({ ...e, percentage: (e.value / maxVal) * 100 }));
    }, [ad]);

    // Historical traffic filtered by time range
    const historicalData = useMemo(() => {
        return filterByTimeRange(ad?.charts?.historical_traffic || [], timeRangeLabel);
    }, [ad, timeRangeLabel]);

    // ── Traffic chart path ──────────────────────────────────────────────
    const trafficChart = useMemo(() => {
        if (!historicalData.length) return null;
        const maxT = Math.max(...historicalData.map(h => h.traffic_volume || 0), 1);
        const W = 900, H = 140;
        const step = W / Math.max(historicalData.length - 1, 1);
        const points = historicalData.map((h, i) => {
            const x = i * step;
            const y = H - ((h.traffic_volume || 0) / maxT) * (H - 10);
            return `${x},${y}`;
        });
        const linePath = 'M' + points.join(' L');
        const areaPath = linePath + ` L${W},${H} L0,${H} Z`;
        return { linePath, areaPath, maxT };
    }, [historicalData]);

    // Competition map scaling - show ALL 10 competitors with smaller circles
    const compMap = useMemo(() => {
        const topCompetitors = competitors.slice(0, 10);
        if (!topCompetitors.length) return { data: [], maxX: 1000, maxY: 7000 };
        const maxX = Math.max(...topCompetitors.map(c => c.search_engine_keywords || 0), 100);
        const maxY = Math.max(...topCompetitors.map(c => c.total_traffic || 0), 100);
        return {
            data: topCompetitors.map((c, i) => ({
                ...c,
                color: COMP_COLORS[i % COMP_COLORS.length],
                xPct: ((c.search_engine_keywords || 0) / maxX) * 85 + 7,
                yPct: ((c.total_traffic || 0) / maxY) * 80 + 7,
                // 10% smaller circles
                size: Math.max(18, Math.min(70, Math.sqrt((c.total_traffic || 0)) * 1.2)),
            })),
            maxX, maxY,
        };
    }, [competitors]);

    // ── RENDER ───────────────────────────────────────────────────────────
    return (
        <div id="domain-overview-page" className={styles.page}>

            {isLoading && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: '30px 0', color: '#6b7280' }}>
                    <Loader2 size={20} style={{ animation: 'spin 1s linear infinite' }} />
                    <span style={{ fontSize: 14 }}>Analizando dominio...</span>
                </div>
            )}
            {error && (
                <div style={{ margin: '16px 28px', padding: '12px 16px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, color: '#b91c1c', fontSize: 13 }}>
                    ⚠️ {error}
                </div>
            )}

            {/* Show empty state until a domain is analyzed */}
            {!hasData && !isLoading && (
                <div style={{ padding: '80px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                    <div style={{ marginBottom: 32, textAlign: 'center' }}>
                        <h1 style={{ fontSize: 32, fontWeight: 700, color: '#1a1a1a', marginBottom: 12 }}>Visión general de dominio</h1>
                        <p style={{ fontSize: 16, color: '#4a4a4a', maxWidth: 600 }}>Descubre las métricas SEO clave de cualquier dominio y descubre insights en segundos.</p>
                    </div>
                    <DomainSearchForm onSubmit={analyzeDomain} isLoading={isLoading} defaultDomain={currentDomain} />
                </div>
            )}

            {hasData && (
                <>
                    {/* ── PAGE HEADER ── */}
                    <div id="domain-overview-header" className={styles.pageHeader}>
                        <div className={styles.breadcrumb}>
                            <a href="/domain-analytics" style={{ textDecoration: 'none', color: 'inherit' }}>Inicio</a> <span>&gt;</span> <span style={{ textDecoration: 'none', color: 'inherit' }}>SEO</span> <span>&gt;</span> <span>Visión general de dominio</span>
                        </div>
                        <div className={styles.domainTitle}>
                            Visión general de dominio:&nbsp;
                            <a href={`https://${displayDomain}`} className={styles.domainLink} target="_blank" rel="noreferrer">
                                {displayDomain} <ExternalLink size={14} />
                            </a>
                        </div>
                    </div>

                    {/* ── SEO METRICS CARD ── */}
                    <div id="domain-overview-main-grid" className={styles.mainGrid}>
                        <div className={`${styles.card} ${styles.seoCard}`}>
                            <span className={styles.badgeSeo}>SEO</span>
                            <div className={styles.seoMetricsGrid}>
                                {/* Authority Score */}
                                <div className={styles.seoMetric}>
                                    <div className={styles.seoMetricLabel}>Authority Score <span className={styles.helpCircle}>?</span></div>
                                    <div className={styles.seoMetricValue}>
                                        {ov.authority_score}
                                        <span className={`${styles.badgeQuality} ${getAuthorityBadge(ov.authority_score).className}`}>
                                            {getAuthorityBadge(ov.authority_score).label}
                                        </span>
                                    </div>
                                </div>
                                {/* Organic Traffic */}
                                <div className={styles.seoMetric}>
                                    <div className={styles.seoMetricLabel}>Tráfico Orgánico <span className={styles.helpCircle}>?</span></div>
                                    <div className={styles.seoMetricValue}>
                                        {fmt(ov.organic_traffic)}
                                        <span className={`${styles.change} ${ov.traffic_trend_pct >= 0 ? styles.pos : ''}`}>
                                            {ov.traffic_trend_pct >= 0 ? '+' : ''}{ov.traffic_trend_pct} %
                                        </span>
                                    </div>
                                </div>
                                {/* Ref Domains */}
                                <div className={styles.seoMetric}>
                                    <div className={styles.seoMetricLabel}>Dominios De Ref. <span className={styles.helpCircle}>?</span></div>
                                    <div className={styles.seoMetricValue}>N/A</div>
                                </div>
                            </div>
                            <div className={styles.seoMetricsGrid2}>
                                {/* Organic Keywords */}
                                <div className={styles.seoMetric2}>
                                    <div className={styles.seoMetricLabel}>Palabras Clave Orgánicas<span className={styles.helpCircle}>?</span></div>
                                    <div className={styles.seoMetricValue}>
                                        {fmt(ov.organic_keywords)}
                                        <span className={`${styles.change} ${ov.keywords_trend_pct >= 0 ? styles.pos : ''}`}>
                                            {ov.keywords_trend_pct >= 0 ? '+' : ''}{ov.keywords_trend_pct} %
                                        </span>
                                    </div>
                                </div>
                                {/* Backlinks */}
                                <div className={styles.seoMetric2}>
                                    <div className={styles.seoMetricLabel}>Backlinks<span className={styles.helpCircle}>?</span></div>
                                    <div className={styles.seoMetricValue}>N/A</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* ── TRAFFIC CHART (full width, no country panel) ── */}
                    <div id="domain-overview-charts-panel" className={styles.outerCard}>
                        <div className={styles.topBar}>
                            <div className={styles.timeRange}>
                                {['6M', '1A', '2A', 'Todo el tiempo'].map(t => (
                                    <span key={t} className={t === timeRangeLabel ? styles.timeActive : ''} onClick={() => setTimeRangeLabel(t)}>
                                        {t}
                                    </span>
                                ))}
                            </div>
                        </div>

                        <div style={{ padding: '0 24px 24px', width: '100%' }}>
                            <div id="domain-overview-traffic-section" className={styles.chartSection} style={{ width: '100%' }}>
                                <div className={styles.chartTitle}>Tráfico</div>
                                {trafficChart ? (
                                    <div className={styles.chartPlaceholder}>
                                        {/* Y-axis labels */}
                                        <div style={{ position: 'absolute', left: 0, top: 0, bottom: 30, width: 50, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', alignItems: 'flex-end', paddingRight: 8, fontSize: 10, color: '#9aa0a6' }}>
                                            <span>{fmt(trafficChart.maxT)}</span>
                                            <span>{fmt(Math.round(trafficChart.maxT / 2))}</span>
                                            <span>0</span>
                                        </div>
                                        <svg viewBox="0 0 900 140" preserveAspectRatio="none" width="100%" height="140" style={{ marginLeft: 50 }}>
                                            <defs>
                                                <linearGradient id="blueGradDO" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="0%" stopColor="#4db6f5" stopOpacity="0.5" />
                                                    <stop offset="100%" stopColor="#4db6f5" stopOpacity="0.05" />
                                                </linearGradient>
                                            </defs>
                                            {[0, 35, 70, 105, 140].map(y => (
                                                <line key={y} x1="0" y1={y} x2="900" y2={y} stroke="#f0f2f5" strokeWidth="1" />
                                            ))}
                                            <path d={trafficChart.areaPath} fill="url(#blueGradDO)" />
                                            <path d={trafficChart.linePath} fill="none" stroke="#4db6f5" strokeWidth="2" />
                                            {historicalData.map((h, i) => {
                                                const x = i * (900 / Math.max(historicalData.length - 1, 1));
                                                const y = 140 - ((h.traffic_volume || 0) / trafficChart.maxT) * (140 - 10);
                                                const hoverR = hoveredPoint?.data.date === h.date;
                                                return (
                                                    <g key={h.date} onMouseEnter={() => handlePointEnter(x, y, h)} onMouseLeave={handlePointLeave}>
                                                        <circle cx={x} cy={y} r={16} fill="transparent" cursor="crosshair" />
                                                        <circle cx={x} cy={y} r={hoverR ? 5 : 2} fill="#4db6f5" stroke="#fff" strokeWidth={hoverR ? 2 : 1} style={{ transition: 'all 0.1s', pointerEvents: 'none' }} />
                                                    </g>
                                                );
                                            })}
                                        </svg>
                                        <div className={styles.xAxis} style={{ marginLeft: 50 }}>
                                            {historicalData.filter((_, i) => i % Math.max(1, Math.floor(historicalData.length / 8)) === 0).map(h => (
                                                <span key={h.date}>{h.date}</span>
                                            ))}
                                        </div>
                                        {/* Hover Tooltip - persistent */}
                                        {hoveredPoint && (
                                            <PersistentTooltip
                                                onMouseEnter={handleTooltipEnter}
                                                onMouseLeave={handleTooltipLeave}
                                                style={{
                                                    left: hoveredPoint.x + 50,
                                                    bottom: 140 - hoveredPoint.y + 30,
                                                    transform: 'translateX(-50%)',
                                                }}
                                            >
                                                <div style={{ fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 4, paddingBottom: 4, borderBottom: '1px solid #f3f4f6' }}>
                                                    Mes: {new Date(hoveredPoint.data.date + '-01').toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }).replace(/^\w/, c => c.toUpperCase())}
                                                </div>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 2 }}>
                                                    <span style={{ color: '#6b7280' }}>Tráfico:</span>
                                                    <span style={{ fontWeight: 600, color: '#3b82f6' }}>{hoveredPoint.data.traffic_volume.toLocaleString('es-MX')}</span>
                                                </div>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                                                    <span style={{ color: '#6b7280' }}>Keywords:</span>
                                                    <span style={{ fontWeight: 600, color: '#10b981' }}>{hoveredPoint.data.keywords_count.toLocaleString('es-MX')}</span>
                                                </div>
                                                {/* Arrow */}
                                                <div style={{ position: 'absolute', bottom: -5, left: '50%', transform: 'translateX(-50%) rotate(45deg)', width: 10, height: 10, background: '#fff', borderRight: '1px solid #e5e7eb', borderBottom: '1px solid #e5e7eb' }} />
                                            </PersistentTooltip>
                                        )}
                                    </div>
                                ) : (
                                    <div style={{ color: '#9ca3af', textAlign: 'center', padding: 40 }}>Sin datos de tráfico histórico</div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* ── ORGANIC KEYWORDS TABLE ── */}
                    <div style={{ margin: '0 28px 14px' }}>
                        <div className={styles.card}>
                            <div className={styles.cardTitle}>
                                Mejores palabras clave orgánicas <span className={styles.cardTitleCount}>{ov.organic_keywords}</span>
                            </div>
                            <table className={styles.kwTable}>
                                <thead>
                                    <tr>
                                        <th>Palabra clave</th>
                                        <th>Inte…</th>
                                        <th>Pos.</th>
                                        <th>Volumen</th>
                                        <th>CPC (U…</th>
                                        <th>Tráfico <ArrowDownWideNarrow size={9} color="#9aa0a6" /></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {keywords.slice(0, 20).map((kw, i) => (
                                        <tr key={i}>
                                            <td><span
                                                style={{ cursor: 'pointer', color: '#1a73e8', textDecoration: 'none' }}
                                                onClick={() => navigate(`/keyword-overview/results?q=${encodeURIComponent(kw.keyword)}&country=${encodeURIComponent(currentCountry)}&lang=Español`)}
                                                onMouseOver={(e) => (e.currentTarget.style.textDecoration = 'underline')}
                                                onMouseOut={(e) => (e.currentTarget.style.textDecoration = 'none')}
                                            >{kw.keyword}</span></td>
                                            <td style={{ textAlign: 'right' }}>
                                                <IntentBadge intent={(kw.intent || 'informational') as SearchIntent} size="sm" />
                                            </td>
                                            <td style={{ textAlign: 'right' }}>{kw.position}</td>
                                            <td style={{ textAlign: 'right' }}>{(kw.search_volume || 0).toLocaleString('es-MX')}</td>
                                            <td style={{ textAlign: 'right' }}>{(kw.cpc || 0).toFixed(2)}</td>
                                            <td style={{ textAlign: 'right' }}>{(kw.traffic_volume_etv || 0).toFixed(2)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {/* Navigate to Organic Positioning - Posiciones tab */}
                            <button className={styles.btnBlue} onClick={() => navigate('/organic-positioning?tab=posiciones')}>Ver detalles</button>
                        </div>
                    </div>

                    {/* ── INTENT + POSITION DISTRIBUTION ── */}
                    <div className={styles.grid2col}>
                        {/* Intent Distribution */}
                        <div className={styles.card}>
                            <div className={styles.cardTitle} style={{ marginBottom: 14 }}>Palabras clave por intención</div>
                            {intentData.length > 0 && (
                                <div className={styles.intentStackedBar}>
                                    {intentData.map((row, i) => (
                                        <div key={i} style={{ width: `${row.percentage}%`, height: '100%', background: row.color }} />
                                    ))}
                                </div>
                            )}
                            <table className={styles.intentTable}>
                                <thead>
                                    <tr><th>Intención</th><th>%</th><th>Palabras clave</th><th>Tráfico</th></tr>
                                </thead>
                                <tbody>
                                    {intentData.map((row, i) => (
                                        <tr key={i}>
                                            <td>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                                                    <div style={{ width: 10, height: 10, borderRadius: '50%', background: row.color, flexShrink: 0 }} />
                                                    {row.label}
                                                </div>
                                            </td>
                                            <td style={{ textAlign: 'right', color: row.color, fontWeight: 500 }}>{row.percentage} %</td>
                                            <td style={{ textAlign: 'right' }}>{row.count}</td>
                                            <td style={{ textAlign: 'right' }}>{fmt(row.traffic)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {/* Navigate to Organic Positioning - Posiciones tab */}
                            <div style={{ marginTop: 16 }}>
                                <button className={styles.btnBlue} onClick={() => navigate('/organic-positioning?tab=posiciones')}>Ver detalles</button>
                            </div>
                        </div>

                        {/* Position Distribution - with hover tooltips instead of numbers above bars */}
                        <div className={styles.card}>
                            <div className={styles.cardTitle} style={{ marginBottom: 12 }}>Distribución de las posiciones orgánicas</div>
                            {posDistribution.length > 0 && (
                                <div style={{ position: 'relative', paddingLeft: 42 }}>
                                    <div style={{ position: 'absolute', left: 0, top: 0, height: 156, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', alignItems: 'flex-end', paddingRight: 6, fontSize: 11, color: '#9aa0a6' }}>
                                        <span>{Math.max(...posDistribution.map(p => p.value))}</span>
                                        <span>{Math.round(Math.max(...posDistribution.map(p => p.value)) / 2)}</span>
                                        <span>0</span>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'flex-end', height: 156, gap: 8 }}>
                                        {posDistribution.map((bar, i) => (
                                            <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%', position: 'relative' }}>
                                                <div
                                                    onMouseEnter={() => handlePosBarEnter(i, bar.value, bar.range)}
                                                    onMouseLeave={handlePosBarLeave}
                                                    style={{
                                                        width: '60%',
                                                        height: Math.max(2, (bar.percentage / 100) * 156),
                                                        background: '#4db6f5',
                                                        borderRadius: '2px 2px 0 0',
                                                        transition: 'height 0.3s ease',
                                                        cursor: 'crosshair',
                                                    }}
                                                />
                                                {/* Tooltip for position bar */}
                                                {hoveredPosBar?.index === i && (
                                                    <PersistentTooltip
                                                        onMouseEnter={handlePosTooltipEnter}
                                                        onMouseLeave={handlePosTooltipLeave}
                                                        style={{
                                                            bottom: Math.max(2, (bar.percentage / 100) * 156) + 10,
                                                            left: '50%',
                                                            transform: 'translateX(-50%)',
                                                            minWidth: 130,
                                                            whiteSpace: 'nowrap',
                                                        }}
                                                    >
                                                        <div style={{ fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 2 }}>
                                                            Posición {bar.range}
                                                        </div>
                                                        <div style={{ fontSize: 12, color: '#6b7280' }}>
                                                            Palabras clave: <span style={{ fontWeight: 600, color: '#3b82f6' }}>{bar.value}</span>
                                                        </div>
                                                        <div style={{ position: 'absolute', bottom: -5, left: '50%', transform: 'translateX(-50%) rotate(45deg)', width: 10, height: 10, background: '#fff', borderRight: '1px solid #e5e7eb', borderBottom: '1px solid #e5e7eb' }} />
                                                    </PersistentTooltip>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                    <div style={{ height: 1, background: '#e0e3e8' }} />
                                    <div style={{ display: 'flex', gap: 8, paddingTop: 5 }}>
                                        {posDistribution.map((bar, i) => (
                                            <div key={i} style={{ flex: 1, textAlign: 'center', fontSize: 11, color: '#5f6368' }}>{bar.range}</div>
                                        ))}
                                    </div>
                                </div>
                            )}
                            <div style={{ textAlign: 'center', fontSize: 11, color: '#9aa0a6', marginTop: 10 }}>
                                Posiciones en las SERP de Google
                            </div>
                        </div>
                    </div>

                    {/* ── COMPETITORS TABLE + BUBBLE MAP ── */}
                    <div className={styles.grid2col}>
                        <div className={styles.card}>
                            <div className={styles.cardTitle} style={{ marginBottom: 14 }}>
                                Principales competidores orgánicos <span className={styles.cardTitleCount}>{competitors.length}</span>
                            </div>
                            <table className={styles.compTable}>
                                <thead>
                                    <tr>
                                        <th>Competidor</th>
                                        <th>Nivel de comp. <ArrowDownWideNarrow size={10} color="#9aa0a6" /></th>
                                        <th>Pal. clave comunes</th>
                                        <th>Pal. clave en buscadores</th>
                                        <th>Tráfico org.</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {competitors.slice(0, 10).map((c, i) => (
                                        <tr key={i}>
                                            <td>
                                                {/* Domain link opens in new tab */}
                                                <a
                                                    href={`https://${c.competitor_domain}`}
                                                    className={styles.compLink}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                >
                                                    {c.competitor_domain} <ExternalLink size={10} color="#9aa0a6" />
                                                </a>
                                            </td>
                                            <td style={{ textAlign: 'right' }}><CompetitorLevelBar value={c.competitiveness_level_pct} /></td>
                                            <td style={{ textAlign: 'right', color: '#1a73e8', fontWeight: 500 }}>{c.common_keywords}</td>
                                            <td style={{ textAlign: 'right', color: '#1a73e8', fontWeight: 500 }}>{fmt(c.search_engine_keywords)}</td>
                                            <td style={{ textAlign: 'right' }}>{fmt(c.total_traffic)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {/* Navigate to Organic Positioning - Competidores tab */}
                            <div style={{ marginTop: 16 }}>
                                <button className={styles.btnBlue} onClick={() => navigate('/organic-positioning?tab=competidores')}>Ver detalles</button>
                            </div>
                        </div>

                        {/* Competition Bubble Map - all 10 circles with tooltips */}
                        <div className={styles.card}>
                            <div className={styles.cardTitle} style={{ marginBottom: 12 }}>Mapa de posicionamiento de la competencia</div>
                            <div className={styles.scatterLegend}>
                                {compMap.data.map((p, i) => (
                                    <div key={i} className={styles.scatterLegendItem}>
                                        <div style={{ width: 10, height: 10, borderRadius: '50%', background: p.color, flexShrink: 0 }} />
                                        {p.competitor_domain}
                                    </div>
                                ))}
                            </div>
                            <div style={{ position: 'relative' }}>
                                <div style={{ position: 'absolute', left: -8, top: '50%', transform: 'translateY(-50%) rotate(-90deg)', fontSize: 11, color: '#9aa0a6', whiteSpace: 'nowrap' }}>
                                    Tráfico orgánico
                                </div>
                                {/* Y-axis labels */}
                                <div style={{ position: 'absolute', left: 14, top: 0, bottom: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', fontSize: 10, color: '#9aa0a6' }}>
                                    <span>{fmt(compMap.maxY)}</span><span>{fmt(Math.round(compMap.maxY / 2))}</span><span>0</span>
                                </div>
                                <div className={styles.scatterChart} style={{ marginLeft: 40 }}>
                                    {/* Grid lines */}
                                    {[0, 25, 50, 75, 100].map(p => (
                                        <div key={`h${p}`} style={{ position: 'absolute', left: 0, right: 0, bottom: `${p}%`, height: 1, background: '#f0f2f5' }} />
                                    ))}
                                    {compMap.data.map((p, i) => (
                                        <div
                                            key={i}
                                            onMouseEnter={() => handleBubbleEnter(i)}
                                            onMouseLeave={handleBubbleLeave}
                                            style={{
                                                position: 'absolute',
                                                width: p.size,
                                                height: p.size,
                                                borderRadius: '50%',
                                                background: p.color,
                                                opacity: 0.7,
                                                left: `${p.xPct}%`,
                                                bottom: `${p.yPct}%`,
                                                transform: 'translate(-50%, 50%)',
                                                transition: 'all 0.3s ease',
                                                cursor: 'pointer',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                fontSize: 10,
                                                fontWeight: 700,
                                                color: '#fff',
                                                zIndex: hoveredBubble === i ? 5 : 1,
                                            }}
                                        >
                                            +
                                            {/* Bubble tooltip */}
                                            {hoveredBubble === i && (
                                                <PersistentTooltip
                                                    onMouseEnter={handleBubbleTooltipEnter}
                                                    onMouseLeave={handleBubbleTooltipLeave}
                                                    style={{
                                                        bottom: p.size + 10,
                                                        left: '50%',
                                                        transform: 'translateX(-50%)',
                                                        minWidth: 170,
                                                        whiteSpace: 'nowrap',
                                                    }}
                                                >
                                                    <div style={{ fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 4, paddingBottom: 4, borderBottom: '1px solid #f3f4f6' }}>
                                                        {p.competitor_domain}
                                                    </div>
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 2 }}>
                                                        <span style={{ color: '#6b7280' }}>Tráfico orgánico:</span>
                                                        <span style={{ fontWeight: 600, color: '#3b82f6' }}>{fmt(p.total_traffic)}</span>
                                                    </div>
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                                                        <span style={{ color: '#6b7280' }}>Palabras clave:</span>
                                                        <span style={{ fontWeight: 600, color: '#10b981' }}>{fmt(p.search_engine_keywords)}</span>
                                                    </div>
                                                    <div style={{ position: 'absolute', bottom: -5, left: '50%', transform: 'translateX(-50%) rotate(45deg)', width: 10, height: 10, background: '#fff', borderRight: '1px solid #e5e7eb', borderBottom: '1px solid #e5e7eb' }} />
                                                </PersistentTooltip>
                                            )}
                                        </div>
                                    ))}
                                </div>
                                <div className={styles.scatterXAxis} style={{ marginLeft: 40 }}>
                                    {[0, Math.round(compMap.maxX * 0.25), Math.round(compMap.maxX * 0.5), Math.round(compMap.maxX * 0.75), compMap.maxX].map(v => (
                                        <span key={v}>{fmt(v)}</span>
                                    ))}
                                </div>
                                <div style={{ textAlign: 'center', fontSize: 11, color: '#9aa0a6', marginTop: 18, marginLeft: 42 }}>
                                    Palabras clave orgánicas
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}
            <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
        </div>
    );
};

export default DomainOverview;
