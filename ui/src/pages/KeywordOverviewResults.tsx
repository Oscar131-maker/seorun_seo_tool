import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { ExternalLink, Loader2 } from 'lucide-react';
import { KDIndicator, IntentBadge, TrendBarChart } from '../components/shared';
import { useSearch } from '../context/SearchContext';
import { fetchKeywordResearch, fetchSearchById } from '../services/api';
import { keywordOverviewMock } from '../data/mockData';

/* ─── helpers ────────────────────────────────────────────────────────── */
const fmt = (n: number): string => {
    if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace('.0', '') + 'M';
    if (n >= 1_000) return (n / 1_000).toFixed(1).replace('.0', '') + 'K';
    return n.toLocaleString('es-ES');
};

/* Styles */
const card: React.CSSProperties = {
    background: 'var(--white)',
    border: '1px solid var(--neutral-200)',
    borderRadius: 'var(--radius-md)',
    padding: 20,
};

const sectionTitle: React.CSSProperties = {
    fontSize: 15,
    fontWeight: 700,
    color: 'var(--neutral-900)',
    marginBottom: 14,
};

const miniTableRow: React.CSSProperties = {
    display: 'grid',
    gridTemplateColumns: '1fr 70px 40px',
    alignItems: 'center',
    padding: '6px 0',
    borderBottom: '1px solid var(--neutral-100)',
    fontSize: 13,
    gap: 8,
};

/* ─── Page component ─────────────────────────────────────────────────── */
const KeywordOverviewResults: React.FC = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const query = searchParams.get('q') || '';
    const countryParam = searchParams.get('country') || 'España';
    const langParam = searchParams.get('lang') || 'Español';
    const searchIdParam = searchParams.get('searchId') || '';
    const navigate = useNavigate();
    const { searchState, setData } = useSearch();
    const [serpTab, setSerpTab] = useState(0);
    const [isLoadingLocal, setIsLoadingLocal] = useState(false);
    const [errorLocal, setErrorLocal] = useState<string | null>(null);

    // Use API data if available, fallback to mock
    const data = searchState.data || null;
    const useMock = !data;

    // ── ALL data derivations (must be before any return) ────────────────
    const m = data?.metrics || keywordOverviewMock.metrics;
    const countryDistribution = data?.countryDistribution || keywordOverviewMock.countryDistribution;
    const variations = data?.variations || keywordOverviewMock.variations;
    const questions = data?.questions || keywordOverviewMock.questions;
    const serpResults = data?.serpResults || keywordOverviewMock.serpResults;
    const monthlySearches = data?.metrics?.trend
        ? data.metrics.trend.map((v: number, i: number) => ({ year: 2025, month: i + 1, search_volume: v }))
        : [
            { year: 2025, month: 1, search_volume: 590 },
            { year: 2025, month: 2, search_volume: 720 },
            { year: 2025, month: 3, search_volume: 880 },
            { year: 2025, month: 4, search_volume: 880 },
            { year: 2025, month: 5, search_volume: 720 },
            { year: 2025, month: 6, search_volume: 590 },
            { year: 2025, month: 7, search_volume: 320 },
            { year: 2025, month: 8, search_volume: 260 },
            { year: 2025, month: 9, search_volume: 1600 },
            { year: 2025, month: 10, search_volume: 390 },
            { year: 2025, month: 11, search_volume: 480 },
            { year: 2025, month: 12, search_volume: 320 },
        ];

    const allKeywords = data?.allKeywords || [];

    // SERP tab filtering — MUST be called before any conditional return
    const filteredSerp = useMemo(() => {
        const start = serpTab * 10 + 1;
        const end = start + 9;
        return serpResults.filter((s: any) => s.position >= start && s.position <= end);
    }, [serpTab, serpResults]);

    // Get flag for current country from config
    const countryFlagMap: Record<string, string> = {
        'España': '🇪🇸', 'México': '🇲🇽', 'Argentina': '🇦🇷', 'Colombia': '🇨🇴',
        'Chile': '🇨🇱', 'Perú': '🇵🇪', 'Ecuador': '🇪🇨', 'Venezuela': '🇻🇪',
        'Guatemala': '🇬🇹', 'Cuba': '🇨🇺', 'Bolivia': '🇧🇴', 'Honduras': '🇭🇳',
        'Paraguay': '🇵🇾', 'El Salvador': '🇸🇻', 'Nicaragua': '🇳🇮', 'Costa Rica': '🇨🇷',
        'Panamá': '🇵🇦', 'Uruguay': '🇺🇾', 'Puerto Rico': '🇵🇷', 'República Dominicana': '🇩🇴',
        'Estados Unidos': '🇺🇸', 'Reino Unido': '🇬🇧', 'Canadá': '🇨🇦', 'Brasil': '🇧🇷',
        'Francia': '🇫🇷', 'Alemania': '🇩🇪', 'Italia': '🇮🇹', 'Portugal': '🇵🇹',
        'Países Bajos': '🇳🇱', 'Bélgica': '🇧🇪', 'Suiza': '🇨🇭', 'Austria': '🇦🇹',
        'Suecia': '🇸🇪', 'Noruega': '🇳🇴', 'Dinamarca': '🇩🇰', 'Finlandia': '🇫🇮',
        'Polonia': '🇵🇱', 'Irlanda': '🇮🇪', 'Rumanía': '🇷🇴', 'Hungría': '🇭🇺',
        'Grecia': '🇬🇷', 'Bulgaria': '🇧🇬', 'Croacia': '🇭🇷', 'Eslovaquia': '🇸🇰',
        'Eslovenia': '🇸🇮', 'Lituania': '🇱🇹', 'Letonia': '🇱🇻', 'Estonia': '🇪🇪',
        'Serbia': '🇷🇸', 'Ucrania': '🇺🇦', 'República Checa': '🇨🇿',
    };
    const countryFlag = countryFlagMap[countryParam] || '🌍';

    // ── Fetch data from API or DB ────────────────────────────────────────
    useEffect(() => {
        if (!query) return;

        // If data is already loaded for this exact search, skip
        const dataSearchId = data?.searchId;
        if (searchIdParam && dataSearchId && String(dataSearchId) === searchIdParam) return;
        if (!searchIdParam && data) {
            const currentKey = `${query}|${countryParam}|${langParam}`;
            const dataKey = `${data.metrics?.keyword}|${data._country}|${data._language}`;
            if (currentKey === dataKey) return;
        }

        const fetchData = async () => {
            setIsLoadingLocal(true);
            setErrorLocal(null);
            // Clear stale data immediately
            setData(null);

            try {
                let result: any;

                if (searchIdParam) {
                    // ── LOAD FROM DATABASE (FREE — no DataForSEO cost) ──
                    result = await fetchSearchById(parseInt(searchIdParam, 10));
                } else {
                    // ── NEW SEARCH (costs DataForSEO credits) ──
                    result = await fetchKeywordResearch({
                        keyword: query,
                        country: countryParam,
                        language: langParam,
                    });
                }

                // Tag result with query params for cache-key comparison
                result._country = countryParam;
                result._language = langParam;
                setData(result);

                // If this was a new search and we got a searchId back, add it to URL
                // so refreshing the page loads from DB instead of re-querying
                if (!searchIdParam && result.searchId) {
                    setSearchParams(prev => {
                        prev.set('searchId', String(result.searchId));
                        return prev;
                    }, { replace: true });
                }
            } catch (err: any) {
                console.error('Error fetching keyword data:', err);
                setErrorLocal(err.message || 'Error al consultar la API');
            } finally {
                setIsLoadingLocal(false);
            }
        };

        fetchData();
    }, [query, countryParam, langParam]);

    // ── Loading state ───────────────────────────────────────────────────
    if (isLoadingLocal) {
        return (
            <div style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                height: '60vh', gap: 16,
            }}>
                <Loader2 size={40} style={{ color: 'var(--primary-600)', animation: 'spin 1s linear infinite' }} />
                <p style={{ fontSize: 16, color: 'var(--neutral-600)', fontWeight: 500 }}>
                    Analizando "<strong>{query}</strong>" en {countryParam}...
                </p>
                <p style={{ fontSize: 13, color: 'var(--neutral-400)' }}>
                    Consultando DataForSEO API — esto puede tardar unos segundos
                </p>
                <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
            </div>
        );
    }

    // ── Error state ─────────────────────────────────────────────────────
    if (errorLocal) {
        return (
            <div style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                height: '60vh', gap: 12,
            }}>
                <div style={{
                    width: 56, height: 56, borderRadius: '50%',
                    background: 'var(--error-100)', display: 'flex',
                    alignItems: 'center', justifyContent: 'center',
                    fontSize: 24,
                }}>⚠️</div>
                <p style={{ fontSize: 16, fontWeight: 600, color: 'var(--neutral-800)' }}>Error en la consulta</p>
                <p style={{ fontSize: 13, color: 'var(--neutral-500)', maxWidth: 400, textAlign: 'center' }}>
                    {errorLocal}
                </p>
                <button
                    onClick={() => window.location.reload()}
                    style={{
                        marginTop: 8, padding: '8px 20px', fontSize: 13, fontWeight: 600,
                        background: 'var(--primary-600)', color: 'white',
                        borderRadius: 'var(--radius-md)', cursor: 'pointer',
                    }}
                >
                    Reintentar
                </button>
            </div>
        );
    }

    // ── Data ready ──────────────────────────────────────────────────────

    return (
        <div id="kor-page" className="kor-page" style={{ padding: '20px 24px 60px', maxWidth: 1200, margin: '0 auto' }}>
            {/* Breadcrumb & Title */}
            <div id="kor-breadcrumb" className="kor-breadcrumb" style={{ marginBottom: 8, fontSize: 12, color: 'var(--neutral-400)' }}>
                <a href="/keyword-overview" onClick={() => sessionStorage.removeItem('semrush_search_state')} style={{ textDecoration: 'none', color: 'inherit' }}>Inicio</a> &gt; SEO &gt; Visión general de palabras clave
            </div>
            <h1 id="kor-title" className="kor-title" style={{ fontSize: 20, fontWeight: 700, marginBottom: 4, color: 'var(--neutral-900)' }}>
                Visión general de palabras clave: <span id="kor-keyword" className="kor-keyword">{query || m.keyword}</span>
            </h1>
            <div id="kor-meta" className="kor-meta" style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20, fontSize: 12, color: 'var(--neutral-500)' }}>
                <span className="kor-country">{countryFlag} {countryParam}</span>
                <span>•</span>
                <span className="kor-lang">{langParam}</span>
                {!useMock && <span style={{ color: 'var(--success-500)', fontWeight: 600, marginLeft: 8 }}>● Datos en vivo</span>}
            </div>

            {/* METRICS ROW — 3-column layout */}
            <div
                id="kor-metrics" className="kor-metrics"
                style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1.2fr 1fr',
                    gap: 12,
                    marginBottom: 24,
                }}
            >
                {/* LEFT COLUMN: Volumen + KD */}
                <div id="kor-left-col" className="kor-left-col" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {/* Volumen */}
                    <div id="kor-vol-card" className="kor-card kor-vol-card" style={card}>
                        <span className="kor-card-label" style={{ fontSize: 12, color: 'var(--neutral-500)', fontWeight: 500 }}>
                            Volumen
                        </span>
                        <div className="kor-vol-row" style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
                            <span id="kor-vol-value" className="kor-vol-value" style={{ fontSize: 28, fontWeight: 800, color: 'var(--neutral-900)' }}>
                                {fmt(m.volume)}
                            </span>
                            <span className="kor-vol-flag" style={{ fontSize: 16 }}>{countryFlag}</span>
                        </div>
                    </div>

                    {/* Dificultad */}
                    <div id="kor-kd-card" className="kor-card kor-kd-card" style={card}>
                        <span className="kor-card-label" style={{ fontSize: 12, color: 'var(--neutral-500)', fontWeight: 500, display: 'block', marginBottom: 8 }}>
                            Dificultad de la palabra clave
                        </span>
                        <div className="kor-kd-row" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                            <div className="kor-kd-inner" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <span id="kor-kd-value" className="kor-kd-value" style={{ fontSize: 28, fontWeight: 800, color: 'var(--neutral-900)' }}>
                                    {m.kd} %
                                </span>
                                <KDIndicator value={m.kd} size={48} strokeWidth={6} showLabel={false} />
                            </div>
                        </div>
                        {(() => {
                            const kd = m.kd;
                            const { label, color } = kd <= 14
                                ? { label: 'Muy fácil', color: '#1DB954' }
                                : kd <= 29
                                    ? { label: 'Fácil', color: '#2EC4B6' }
                                    : kd <= 49
                                        ? { label: 'Posible', color: '#E2B93B' }
                                        : kd <= 69
                                            ? { label: 'Difícil', color: '#F97316' }
                                            : kd <= 84
                                                ? { label: 'Más difícil', color: '#E8451A' }
                                                : { label: 'Muy difícil', color: '#DC2626' };
                            return (
                                <>
                                    <span
                                        id="kor-kd-level" className="kor-kd-level"
                                        style={{
                                            display: 'inline-block',
                                            marginTop: 4,
                                            fontSize: 12,
                                            fontWeight: 600,
                                            color,
                                        }}
                                    >
                                        {label}
                                    </span>
                                    <p id="kor-kd-desc" className="kor-kd-desc" style={{ fontSize: 11, color: 'var(--neutral-400)', marginTop: 4, lineHeight: 1.4 }}>
                                        Necesitarás un esfuerzo {label.toLowerCase()} de SEO para posicionarte.
                                    </p>
                                </>
                            );
                        })()}
                    </div>
                </div>

                {/* CENTER COLUMN: Volumen global with country bars */}
                <div id="kor-global-card" className="kor-card kor-global-card" style={card}>
                    <span className="kor-card-label" style={{ fontSize: 12, color: 'var(--neutral-500)', fontWeight: 500 }}>
                        Volumen global
                    </span>
                    <div id="kor-global-value" className="kor-global-value" style={{ fontSize: 28, fontWeight: 800, color: 'var(--neutral-900)', marginTop: 6, marginBottom: 14 }}>
                        {fmt(countryDistribution.reduce((sum: number, c: any) => sum + (c.volume || 0), 0))}
                    </div>
                    <div className="kor-countries" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {countryDistribution.slice(0, 5).map((c: any) => {
                            const maxVol = countryDistribution[0]?.volume || 1;
                            const barPct = Math.max(5, (c.volume / maxVol) * 100);
                            return (
                                <div
                                    key={c.countryCode}
                                    className="kor-country-row"
                                    style={{
                                        display: 'grid',
                                        gridTemplateColumns: '54px 1fr 50px',
                                        alignItems: 'center',
                                        gap: 8,
                                        fontSize: 12,
                                    }}
                                >
                                    <div className="kor-country-info" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                                        <span className="kor-country-flag" style={{ fontSize: 14 }}>{c.flagEmoji}</span>
                                        <span className="kor-country-code" style={{ fontWeight: 500, color: 'var(--neutral-700)' }}>
                                            {c.countryCode.toUpperCase()}
                                        </span>
                                    </div>
                                    <div
                                        style={{
                                            height: 10,
                                            background: 'var(--neutral-100)',
                                            borderRadius: 3,
                                            overflow: 'hidden',
                                        }}
                                    >
                                        <div
                                            style={{
                                                height: '100%',
                                                width: `${barPct}%`,
                                                background: '#3B82F6',
                                                borderRadius: 3,
                                                transition: 'width 0.3s ease',
                                            }}
                                        />
                                    </div>
                                    <span className="kor-country-vol" style={{ textAlign: 'right', fontWeight: 500, color: 'var(--neutral-700)' }}>
                                        {fmt(c.volume)}
                                    </span>
                                </div>
                            );
                        })}
                        {/* "Otras" row */}
                        {countryDistribution.length > 5 && (
                            <div
                                style={{
                                    display: 'grid',
                                    gridTemplateColumns: '54px 1fr 50px',
                                    alignItems: 'center',
                                    gap: 8,
                                    fontSize: 12,
                                    borderTop: '1px solid var(--neutral-100)',
                                    paddingTop: 6,
                                    marginTop: 2,
                                }}
                            >
                                <span style={{ fontWeight: 500, color: 'var(--neutral-500)' }}>Otras</span>
                                <div style={{ height: 10, background: 'var(--neutral-100)', borderRadius: 3, overflow: 'hidden' }}>
                                    <div style={{
                                        height: '100%',
                                        width: `${Math.max(5, ((countryDistribution.slice(5).reduce((s: number, c: any) => s + c.volume, 0)) / (countryDistribution[0]?.volume || 1)) * 100)}%`,
                                        background: '#3B82F6',
                                        borderRadius: 3,
                                    }} />
                                </div>
                                <span style={{ textAlign: 'right', fontWeight: 500, color: 'var(--neutral-700)' }}>
                                    {fmt(countryDistribution.slice(5).reduce((s: number, c: any) => s + c.volume, 0))}
                                </span>
                            </div>
                        )}
                    </div>
                </div>

                {/* RIGHT COLUMN: Intención + Tendencia */}
                <div id="kor-right-col" className="kor-right-col" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {/* Intención */}
                    <div id="kor-intent-card" className="kor-card kor-intent-card" style={card}>
                        <span className="kor-card-label" style={{ fontSize: 12, color: 'var(--neutral-500)', fontWeight: 500, display: 'block', marginBottom: 8 }}>
                            Intención
                        </span>
                        <IntentBadge intent={m.intent as any} size="md" />
                    </div>

                    {/* Tendencia */}
                    <div id="kor-trend-card" className="kor-card kor-trend-card" style={{ ...card, flex: 1 }}>
                        <span className="kor-card-label" style={{ fontSize: 12, color: 'var(--neutral-500)', fontWeight: 500, display: 'block', marginBottom: 12 }}>
                            Tendencia
                        </span>
                        <TrendBarChart
                            data={monthlySearches}
                            width={260}
                            height={110}
                        />
                    </div>
                </div>
            </div>

            {/* ─── Ideas de palabras clave ──── */}
            <h2 id="kor-ideas-title" className="kor-ideas-title" style={{ fontSize: 16, fontWeight: 700, color: 'var(--neutral-900)', marginBottom: 12 }}>
                Ideas de palabras clave
            </h2>
            <div
                id="kor-ideas" className="kor-ideas"
                style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 12,
                    marginBottom: 28,
                }}
            >
                {/* Variations */}
                <div id="kor-var-card" className="kor-card kor-var-card" style={card}>
                    <div className="kor-var-header" style={{ ...sectionTitle, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span className="kor-section-title">Variaciones de la palabra clave</span>
                    </div>
                    <div className="kor-var-stats" style={{ fontSize: 12, color: 'var(--neutral-500)', marginBottom: 10, display: 'flex', gap: 8 }}>
                        <span className="kor-var-count" style={{ fontWeight: 700, color: 'var(--primary-600)', fontSize: 20 }}>
                            {fmt(allKeywords.length || variations.length * 450)}
                        </span>
                        <span className="kor-var-total">
                            Volumen total: {fmt(variations.reduce((s: number, v: any) => s + (v.volume || 0), 0))}
                        </span>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--neutral-500)', display: 'grid', gridTemplateColumns: '1fr 60px 30px', marginBottom: 4, paddingBottom: 6, borderBottom: '1px solid var(--neutral-100)' }}>
                        <span>Palabra clave</span>
                        <span className="text-right">Volumen</span>
                        <span className="text-right">KD%</span>
                    </div>
                    {variations.slice(0, 6).map((v: any) => (
                        <div key={v.keyword} className="kor-var-row" style={miniTableRow}>
                            <span className="kor-var-kw" style={{ color: 'var(--info-500)', cursor: 'pointer', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {v.keyword}
                            </span>
                            <span className="kor-var-vol text-right">{fmt(v.volume)}</span>
                            <span className="kor-var-kd text-right" style={{ fontWeight: 500 }}>{v.kd}</span>
                        </div>
                    ))}
                    <button
                        id="kor-var-btn" className="kor-var-btn"
                        onClick={() => navigate('/keyword-magic?tab=all')}
                        style={{
                            marginTop: 10,
                            fontSize: 12,
                            color: 'var(--info-500)',
                            fontWeight: 500,
                            padding: '6px 12px',
                            border: '1px solid var(--neutral-200)',
                            borderRadius: 'var(--radius-sm)',
                            cursor: 'pointer',
                        }}
                    >
                        Ver las {fmt(allKeywords.length || variations.length * 450)} palabras clave
                    </button>
                </div>

                {/* Questions */}
                <div id="kor-q-card" className="kor-card kor-q-card" style={card}>
                    <div className="kor-q-header kor-section-title" style={sectionTitle}>Preguntas</div>
                    <div className="kor-q-stats" style={{ fontSize: 12, color: 'var(--neutral-500)', marginBottom: 10, display: 'flex', gap: 8 }}>
                        <span className="kor-q-count" style={{ fontWeight: 700, color: 'var(--primary-600)', fontSize: 20 }}>{questions.length}</span>
                        <span className="kor-q-total">Volumen total: {fmt(questions.reduce((s: number, q: any) => s + (q.volume || 0), 0))}</span>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--neutral-500)', display: 'grid', gridTemplateColumns: '1fr 60px 30px', marginBottom: 4, paddingBottom: 6, borderBottom: '1px solid var(--neutral-100)' }}>
                        <span>Palabra Clave</span>
                        <span className="text-right">Volumen</span>
                        <span className="text-right">KD%</span>
                    </div>
                    {questions.slice(0, 5).map((q: any) => (
                        <div key={q.keyword} className="kor-q-row" style={miniTableRow}>
                            <span className="kor-q-kw" style={{ color: 'var(--info-500)', cursor: 'pointer', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {q.keyword}
                            </span>
                            <span className="kor-q-vol text-right">{fmt(q.volume)}</span>
                            <span className="kor-q-kd text-right" style={{ fontWeight: 500 }}>
                                {q.kd || 'n/d'} <span style={{ color: 'var(--neutral-300)' }}>⬤</span>
                            </span>
                        </div>
                    ))}
                    <button
                        id="kor-q-btn" className="kor-q-btn"
                        onClick={() => navigate('/keyword-magic?tab=questions')}
                        style={{
                            marginTop: 10,
                            fontSize: 12,
                            color: 'var(--info-500)',
                            fontWeight: 500,
                            padding: '6px 12px',
                            border: '1px solid var(--neutral-200)',
                            borderRadius: 'var(--radius-sm)',
                            cursor: 'pointer',
                        }}
                    >
                        Ver las {questions.length} preguntas
                    </button>
                </div>
            </div>

            {/* ─── Análisis de SERP ──── */}
            <div id="kor-serp" className="kor-card kor-serp" style={{ ...card, marginBottom: 28 }}>
                <div className="kor-serp-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                    <h2 id="kor-serp-title" className="kor-serp-title" style={{ fontSize: 16, fontWeight: 700, color: 'var(--neutral-900)' }}>
                        Análisis de SERP
                    </h2>
                </div>

                {/* SERP meta */}
                <div id="kor-serp-meta" className="kor-serp-meta" style={{ display: 'flex', gap: 32, marginBottom: 14, fontSize: 12, color: 'var(--neutral-500)' }}>
                    <div>
                        <span style={{ color: 'var(--neutral-400)' }}>Media del top 10</span>
                        <div style={{ display: 'flex', gap: 20, marginTop: 2 }}>
                            <span>DM <b style={{ color: 'var(--neutral-900)' }}>
                                {serpResults.length > 0
                                    ? Math.round(serpResults.slice(0, 10).reduce((s: number, r: any) => s + (r.authorityScore || 0), 0) / Math.min(10, serpResults.length))
                                    : 0
                                }
                            </b></span>
                            <span>Tráfico de búsqueda <b style={{ color: 'var(--neutral-900)' }}>
                                {fmt(serpResults.slice(0, 10).reduce((s: number, r: any) => s + (r.searchTraffic || 0), 0))}
                            </b></span>
                        </div>
                    </div>
                </div>

                {/* Tab nav */}
                <div id="kor-serp-tabs" className="kor-serp-tabs" style={{ display: 'flex', gap: 0, borderBottom: '1px solid var(--neutral-200)', marginBottom: 12 }}>
                    {[{ l: '1-10', page: 0 }, { l: '11-20', page: 1 }, { l: '21-30', page: 2 }].map(t => (
                        <button
                            key={t.l}
                            onClick={() => setSerpTab(t.page)}
                            style={{
                                padding: '6px 14px',
                                fontSize: 12,
                                fontWeight: serpTab === t.page ? 600 : 400,
                                color: serpTab === t.page ? 'var(--primary-600)' : 'var(--neutral-500)',
                                borderBottom: serpTab === t.page ? '2px solid var(--primary-600)' : '2px solid transparent',
                                marginBottom: -1,
                            }}
                        >
                            {t.l}
                        </button>
                    ))}
                </div>

                {/* SERP table */}
                <div className="kor-serp-wrap" style={{ overflowX: 'auto' }}>
                    <table id="kor-serp-table" className="kor-serp-table" style={{ width: '100%', fontSize: 13 }}>
                        <thead>
                            <tr style={{ borderBottom: '1px solid var(--neutral-200)' }}>
                                <th style={{ textAlign: 'left', padding: '8px 6px', fontWeight: 600, color: 'var(--neutral-600)', fontSize: 11 }}>#</th>
                                <th style={{ textAlign: 'left', padding: '8px 6px', fontWeight: 600, color: 'var(--neutral-600)', fontSize: 11 }}>Dominio</th>
                                <th style={{ textAlign: 'right', padding: '8px 6px', fontWeight: 600, color: 'var(--neutral-600)', fontSize: 11 }}>DM</th>
                                <th style={{ textAlign: 'right', padding: '8px 6px', fontWeight: 600, color: 'var(--neutral-600)', fontSize: 11 }}>Backlinks</th>
                                <th style={{ textAlign: 'right', padding: '8px 6px', fontWeight: 600, color: 'var(--neutral-600)', fontSize: 11 }}>Tráfico</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredSerp.map((s: any) => (
                                <tr
                                    key={s.position}
                                    className="serp-row"
                                    style={{ borderBottom: '1px solid var(--neutral-100)' }}
                                    onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--neutral-50)')}
                                    onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}
                                >
                                    <td className="serp-pos" style={{ padding: '10px 6px', fontWeight: 600, color: 'var(--neutral-700)' }}>{s.position}</td>
                                    <td className="serp-domain-cell" style={{ padding: '10px 6px' }}>
                                        <div className="serp-domain-wrap" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                            <span className="serp-domain" style={{ fontWeight: 500, color: 'var(--neutral-900)' }}>{s.domain}</span>
                                            <a
                                                className="serp-url"
                                                href={s.url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                style={{
                                                    fontSize: 11,
                                                    color: 'var(--info-500)',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: 3,
                                                    maxWidth: 300,
                                                    overflow: 'hidden',
                                                    textOverflow: 'ellipsis',
                                                    whiteSpace: 'nowrap',
                                                }}
                                            >
                                                {s.url} <ExternalLink size={10} />
                                            </a>
                                        </div>
                                    </td>
                                    <td className="serp-as" style={{ padding: '10px 6px', textAlign: 'right', fontWeight: 500 }}>{s.authorityScore}</td>
                                    <td className="serp-bl" style={{ padding: '10px 6px', textAlign: 'right', color: 'var(--info-500)' }}>{fmt(s.backlinks)}</td>
                                    <td className="serp-traffic" style={{ padding: '10px 6px', textAlign: 'right', color: 'var(--info-500)' }}>{fmt(Math.round(s.searchTraffic || 0))}</td>
                                </tr>
                            ))}
                            {filteredSerp.length === 0 && (
                                <tr>
                                    <td colSpan={5} style={{ padding: 20, textAlign: 'center', color: 'var(--neutral-400)', fontSize: 13 }}>
                                        No hay resultados SERP para este rango
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

        </div>
    );
};

export default KeywordOverviewResults;
