import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { exportToExcel } from '../../utils/export';
import {
    Search, Filter, ArrowDownWideNarrow, ChevronDown, LayoutGrid, ExternalLink, Download, X
} from 'lucide-react';
import {
    TabGroup, IntentBadge, CompetitorLevelBar, DomainSearchForm
} from '../../components/shared';
import { useDomain, type DomainAnalysisData } from '../../context/DomainContext';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
    organicMetricsMock,
    organicStackedBarsMock
} from '../../data/mock/competitorMockData';
import type { SearchIntent } from '../../types/seo';
import styles from './OrganicPositioning.module.css';

const fmt = (n: number) => n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1_000 ? `${(n / 1_000).toFixed(1)}K` : n.toLocaleString('es-MX');

function getKDColor(kd: number) {
    if (kd <= 14) return '#1DB954';
    if (kd <= 29) return '#2EC4B6';
    if (kd <= 49) return '#E2B93B';
    if (kd <= 69) return '#F97316';
    if (kd <= 84) return '#E8451A';
    return '#DC2626';
}

/* ─── Filter dropdown component ─────────────────────────────────────── */
interface FilterDropdownProps {
    label: string;
    isOpen: boolean;
    onToggle: () => void;
    onClose: () => void;
    isActive: boolean;
    children: React.ReactNode;
}

const FilterDropdown: React.FC<FilterDropdownProps> = ({ label, isOpen, onToggle, onClose, isActive, children }) => {
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!isOpen) return;
        const handler = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) onClose();
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, [isOpen, onClose]);

    return (
        <div ref={ref} style={{ position: 'relative', display: 'inline-block' }}>
            <button
                className={styles.filterBtn}
                onClick={onToggle}
                style={{
                    color: isActive ? 'var(--primary-600)' : '#3c4043',
                    borderColor: isActive ? 'var(--primary-400)' : '#c5cad3',
                    backgroundColor: isActive ? 'var(--primary-50)' : '#fff',
                    fontWeight: isActive ? 600 : 400,
                }}
            >
                {isActive && <Filter size={9} />}
                {label} <ChevronDown size={10} />
            </button>
            {isOpen && (
                <div
                    style={{
                        position: 'absolute', top: '100%', left: 0,
                        marginTop: 4, backgroundColor: '#fff', border: '1px solid #c5cad3',
                        borderRadius: 4, boxShadow: '0 6px 20px rgba(0,0,0,0.12)', zIndex: 60,
                        padding: 12, minWidth: 220, maxWidth: 'calc(100vw - 16px)',
                    }}
                >
                    {children}
                </div>
            )}
        </div>
    );
};

/* ─── Range Filter UI ───────────────────────────────────────────────── */
interface RangeFilterProps {
    presets: { label: string; min: number; max: number }[];
    currentMin: number | null;
    currentMax: number | null;
    onApply: (min: number | null, max: number | null) => void;
    onClear: () => void;
}
const RangeFilter: React.FC<RangeFilterProps> = ({ presets, currentMin, currentMax, onApply, onClear }) => {
    const [customMin, setCustomMin] = useState('');
    const [customMax, setCustomMax] = useState('');
    const isActive = currentMin !== null || currentMax !== null;

    return (
        <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 8 }}>
                {presets.map(p => {
                    const active = currentMin === p.min && currentMax === p.max;
                    return (
                        <button key={p.label} onClick={() => onApply(p.min, p.max)}
                            style={{
                                fontSize: 11, padding: '4px 8px', borderRadius: 3, border: '1px solid',
                                borderColor: active ? '#1a73e8' : '#c5cad3', background: active ? '#e8f0fe' : '#fff',
                                color: active ? '#1a73e8' : '#3c4043', cursor: 'pointer', fontFamily: 'inherit',
                            }}
                        >{p.label}</button>
                    );
                })}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11 }}>
                <input type="number" placeholder="Min" value={customMin} onChange={e => setCustomMin(e.target.value)}
                    style={{ width: 60, padding: '4px 6px', borderRadius: 3, border: '1px solid #c5cad3', fontSize: 11, fontFamily: 'inherit' }} />
                <span>—</span>
                <input type="number" placeholder="Max" value={customMax} onChange={e => setCustomMax(e.target.value)}
                    style={{ width: 60, padding: '4px 6px', borderRadius: 3, border: '1px solid #c5cad3', fontSize: 11, fontFamily: 'inherit' }} />
                <button onClick={() => onApply(customMin ? +customMin : null, customMax ? +customMax : null)}
                    style={{ fontSize: 11, padding: '4px 8px', borderRadius: 3, background: '#1a73e8', color: '#fff', border: 'none', cursor: 'pointer', fontFamily: 'inherit' }}>
                    Aplicar
                </button>
            </div>
            {isActive && (
                <button onClick={onClear} style={{ fontSize: 11, color: '#d93025', marginTop: 4, textAlign: 'left', border: 'none', background: 'none', cursor: 'pointer' }}>
                    <X size={10} style={{ verticalAlign: 'middle', marginRight: 2 }} />Limpiar filtro
                </button>
            )}
        </div>
    );
};

/* ─── Multi-select intent filter ────────────────────────────────────── */
interface MultiSelectFilterProps {
    options: { label: string; value: string }[];
    selected: string[];
    onToggle: (value: string) => void;
    onClear: () => void;
}
const MultiSelectFilter: React.FC<MultiSelectFilterProps> = ({ options, selected, onToggle, onClear }) => (
    <div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {options.map(opt => (
                <label key={opt.value} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer', color: '#3c4043' }}>
                    <input type="checkbox" checked={selected.includes(opt.value)} onChange={() => onToggle(opt.value)} style={{ cursor: 'pointer' }} />
                    {opt.label}
                </label>
            ))}
        </div>
        {selected.length > 0 && (
            <button onClick={onClear} style={{ fontSize: 11, color: '#d93025', marginTop: 8, textAlign: 'left', border: 'none', background: 'none', cursor: 'pointer' }}>
                <X size={10} style={{ verticalAlign: 'middle', marginRight: 2 }} />Limpiar filtro
            </button>
        )}
    </div>
);

/* ─── Active filter pills ───────────────────────────────────────────── */
interface ActiveFilterPillsProps {
    filters: { label: string; onClear: () => void }[];
    onClearAll: () => void;
}
const ActiveFilterPills: React.FC<ActiveFilterPillsProps> = ({ filters, onClearAll }) => {
    if (filters.length === 0) return null;
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
            {filters.map((f, i) => (
                <span key={i} style={{
                    display: 'inline-flex', alignItems: 'center', gap: 4,
                    fontSize: 11, padding: '3px 8px', borderRadius: 3,
                    background: '#e8f0fe', color: '#1a73e8', fontWeight: 500,
                }}>
                    {f.label}
                    <X size={10} style={{ cursor: 'pointer' }} onClick={f.onClear} />
                </span>
            ))}
            <button onClick={onClearAll} style={{
                fontSize: 11, color: '#6b7280', border: 'none', background: 'none',
                cursor: 'pointer', textDecoration: 'underline', fontFamily: 'inherit',
            }}>
                Limpiar todo
            </button>
        </div>
    );
};

// ═══════════════════════════════════════════════════════════════════════════
// PAGE COMPONENT
// ═══════════════════════════════════════════════════════════════════════════

const ITEMS_PER_PAGE = 10;
const COMP_PER_PAGE = 50;

const OrganicPositioning: React.FC = () => {
    const { analyzeDomain, isLoading: domainLoading, currentDomain, currentCountry, analysisData } = useDomain();
    const ad = analysisData as DomainAnalysisData | null;
    const hasData = !!ad;
    const displayDomain = ad?.domain || '';

    const [searchParams] = useSearchParams();
    const tabParam = searchParams.get('tab');
    const [activeTab, setActiveTab] = useState(tabParam === 'competidores' ? 1 : 0);
    const [hoveredSerpRow, setHoveredSerpRow] = useState<number | null>(null);
    const [searchFilter, setSearchFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const navigate = useNavigate();

    // Update tab from URL param
    useEffect(() => {
        if (tabParam === 'competidores') setActiveTab(1);
        else if (tabParam === 'posiciones') setActiveTab(0);
    }, [tabParam]);

    const [openDropdown, setOpenDropdown] = useState<string | null>(null);
    const closeDropdown = useCallback(() => setOpenDropdown(null), []);

    // ── Positions tab filters (multi-select) ────────────────────────
    const [posMin, setPosMin] = useState<number | null>(null);
    const [posMax, setPosMax] = useState<number | null>(null);
    const [volMin, setVolMin] = useState<number | null>(null);
    const [volMax, setVolMax] = useState<number | null>(null);
    const [kdMin, setKdMin] = useState<number | null>(null);
    const [kdMax, setKdMax] = useState<number | null>(null);
    const [intentFilters, setIntentFilters] = useState<string[]>([]);

    const toggleIntent = useCallback((val: string) => {
        setIntentFilters(prev => prev.includes(val) ? prev.filter(v => v !== val) : [...prev, val]);
    }, []);

    // ── Competitors tab filters ─────────────────────────────────────
    const [compOpenDropdown, setCompOpenDropdown] = useState<string | null>(null);
    const closeCompDropdown = useCallback(() => setCompOpenDropdown(null), []);
    const [compSortDir, setCompSortDir] = useState<'asc' | 'desc'>('desc'); // Competition Level sort
    const [compCommonKwMin, setCompCommonKwMin] = useState<number | null>(null);
    const [compCommonKwMax, setCompCommonKwMax] = useState<number | null>(null);
    const [compSeKwMin, setCompSeKwMin] = useState<number | null>(null);
    const [compSeKwMax, setCompSeKwMax] = useState<number | null>(null);
    const [compTrafficMin, setCompTrafficMin] = useState<number | null>(null);
    const [compTrafficMax, setCompTrafficMax] = useState<number | null>(null);
    const [compPage, setCompPage] = useState(1);

    // Position chart tooltips
    const [hoveredBar, setHoveredBar] = useState<number | null>(null);
    const barTooltipTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

    const handleBarEnter = useCallback((idx: number) => {
        if (barTooltipTimeout.current) clearTimeout(barTooltipTimeout.current);
        setHoveredBar(idx);
    }, []);
    const handleBarLeave = useCallback(() => {
        barTooltipTimeout.current = setTimeout(() => setHoveredBar(null), 150);
    }, []);
    const handleBarTooltipEnter = useCallback(() => {
        if (barTooltipTimeout.current) clearTimeout(barTooltipTimeout.current);
    }, []);
    const handleBarTooltipLeave = useCallback(() => {
        setHoveredBar(null);
    }, []);

    // ── Data from API ─────────────────────────────────────────────────
    const allKeywords = ad?.tables?.top_keywords || [];
    const competitors = ad?.tables?.top_competitors || [];

    // ── Filtered keywords (drives both chart and table) ─────────────
    const filteredKeywords = useMemo(() => {
        let kws = [...allKeywords];
        if (searchFilter) kws = kws.filter(k => k.keyword.toLowerCase().includes(searchFilter.toLowerCase()));
        if (posMin !== null) kws = kws.filter(k => k.position >= posMin);
        if (posMax !== null) kws = kws.filter(k => k.position <= posMax);
        if (volMin !== null) kws = kws.filter(k => (k.search_volume || 0) >= volMin);
        if (volMax !== null) kws = kws.filter(k => (k.search_volume || 0) <= volMax);
        if (kdMin !== null) kws = kws.filter(k => (k.kd || 0) >= kdMin);
        if (kdMax !== null) kws = kws.filter(k => (k.kd || 0) <= kdMax);
        if (intentFilters.length > 0) {
            const intentMap: Record<string, string> = { Informativa: 'informational', Navegación: 'navigational', Comercial: 'commercial', Transaccional: 'transactional' };
            const mapped = intentFilters.map(f => intentMap[f] || f);
            kws = kws.filter(k => mapped.includes(k.intent));
        }
        return kws;
    }, [allKeywords, searchFilter, posMin, posMax, volMin, volMax, kdMin, kdMax, intentFilters]);

    // ── Filtered competitors ────────────────────────────────────────
    const filteredCompetitors = useMemo(() => {
        let comps = [...competitors];
        if (compCommonKwMin !== null) comps = comps.filter(c => c.common_keywords >= compCommonKwMin);
        if (compCommonKwMax !== null) comps = comps.filter(c => c.common_keywords <= compCommonKwMax);
        if (compSeKwMin !== null) comps = comps.filter(c => c.search_engine_keywords >= compSeKwMin);
        if (compSeKwMax !== null) comps = comps.filter(c => c.search_engine_keywords <= compSeKwMax);
        if (compTrafficMin !== null) comps = comps.filter(c => c.total_traffic >= compTrafficMin);
        if (compTrafficMax !== null) comps = comps.filter(c => c.total_traffic <= compTrafficMax);
        // Sort by competition level
        comps.sort((a, b) => compSortDir === 'desc'
            ? b.competitiveness_level_pct - a.competitiveness_level_pct
            : a.competitiveness_level_pct - b.competitiveness_level_pct
        );
        return comps;
    }, [competitors, compCommonKwMin, compCommonKwMax, compSeKwMin, compSeKwMax, compTrafficMin, compTrafficMax, compSortDir]);

    // Reset page when filters change
    useEffect(() => { setCurrentPage(1); }, [searchFilter, posMin, posMax, volMin, volMax, kdMin, kdMax, intentFilters]);
    useEffect(() => { setCompPage(1); }, [compCommonKwMin, compCommonKwMax, compSeKwMin, compSeKwMax, compTrafficMin, compTrafficMax, compSortDir]);

    // ── Metrics ─────────────────────────────────────────────────────
    const totalKeywords = ad?.overview?.organic_keywords || 0;
    const keywordsTrend = ad?.overview?.keywords_trend_pct || 0;
    const totalTraffic = ad?.overview?.organic_traffic || 0;
    const trafficTrend = ad?.overview?.traffic_trend_pct || 0;
    const totalCPC = useMemo(() => allKeywords.reduce((sum, k) => sum + (k.cpc || 0), 0), [allKeywords]);

    // ── Stacked bar distribution (from filtered keywords) ──────────
    const posDistData = useMemo(() => {
        const groups = { top3: 0, pos4_10: 0, pos11_20: 0, pos21_50: 0, pos51_100: 0, serp: 0 };
        for (const k of filteredKeywords) {
            if (k.position <= 3) groups.top3++;
            else if (k.position <= 10) groups.pos4_10++;
            else if (k.position <= 20) groups.pos11_20++;
            else if (k.position <= 50) groups.pos21_50++;
            else groups.pos51_100++;
            if (k.serp_features && k.serp_features.length > 0) groups.serp++;
        }
        return groups;
    }, [filteredKeywords]);

    // ── Pagination ──────────────────────────────────────────────────
    const totalPages = Math.max(1, Math.ceil(filteredKeywords.length / ITEMS_PER_PAGE));
    const paginatedKeywords = filteredKeywords.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

    const compTotalPages = Math.max(1, Math.ceil(filteredCompetitors.length / COMP_PER_PAGE));
    const paginatedCompetitors = filteredCompetitors.slice((compPage - 1) * COMP_PER_PAGE, compPage * COMP_PER_PAGE);

    const getPageButtons = (total: number, current: number) => {
        const btns: (number | string)[] = [];
        if (total <= 7) {
            for (let i = 1; i <= total; i++) btns.push(i);
        } else {
            btns.push(1);
            if (current > 3) btns.push('...');
            for (let i = Math.max(2, current - 1); i <= Math.min(total - 1, current + 1); i++) btns.push(i);
            if (current < total - 2) btns.push('...');
            btns.push(total);
        }
        return btns;
    };

    // ── Active filter pills for Positions tab ───────────────────────
    const posActiveFilters = useMemo(() => {
        const pills: { label: string; onClear: () => void }[] = [];
        if (posMin !== null || posMax !== null) pills.push({ label: `Pos: ${posMin ?? '∗'}–${posMax ?? '∗'}`, onClear: () => { setPosMin(null); setPosMax(null); } });
        if (volMin !== null || volMax !== null) pills.push({ label: `Vol: ${volMin ?? '∗'}–${volMax ?? '∗'}`, onClear: () => { setVolMin(null); setVolMax(null); } });
        if (kdMin !== null || kdMax !== null) pills.push({ label: `KD: ${kdMin ?? '∗'}–${kdMax ?? '∗'}`, onClear: () => { setKdMin(null); setKdMax(null); } });
        if (intentFilters.length > 0) pills.push({ label: `Intención: ${intentFilters.join(', ')}`, onClear: () => setIntentFilters([]) });
        return pills;
    }, [posMin, posMax, volMin, volMax, kdMin, kdMax, intentFilters]);

    const clearAllPosFilters = useCallback(() => {
        setPosMin(null); setPosMax(null); setVolMin(null); setVolMax(null); setKdMin(null); setKdMax(null); setIntentFilters([]);
    }, []);

    // ── Active filter pills for Competitors tab ─────────────────────
    const compActiveFilters = useMemo(() => {
        const pills: { label: string; onClear: () => void }[] = [];
        if (compSortDir !== 'desc') pills.push({ label: 'Competencia: Asc.', onClear: () => setCompSortDir('desc') });
        if (compCommonKwMin !== null || compCommonKwMax !== null) pills.push({ label: `PC comunes: ${compCommonKwMin ?? '∗'}–${compCommonKwMax ?? '∗'}`, onClear: () => { setCompCommonKwMin(null); setCompCommonKwMax(null); } });
        if (compSeKwMin !== null || compSeKwMax !== null) pills.push({ label: `PC buscadores: ${compSeKwMin ?? '∗'}–${compSeKwMax ?? '∗'}`, onClear: () => { setCompSeKwMin(null); setCompSeKwMax(null); } });
        if (compTrafficMin !== null || compTrafficMax !== null) pills.push({ label: `Tráfico: ${compTrafficMin ?? '∗'}–${compTrafficMax ?? '∗'}`, onClear: () => { setCompTrafficMin(null); setCompTrafficMax(null); } });
        return pills;
    }, [compSortDir, compCommonKwMin, compCommonKwMax, compSeKwMin, compSeKwMax, compTrafficMin, compTrafficMax]);

    const clearAllCompFilters = useCallback(() => {
        setCompSortDir('desc'); setCompCommonKwMin(null); setCompCommonKwMax(null); setCompSeKwMin(null); setCompSeKwMax(null); setCompTrafficMin(null); setCompTrafficMax(null);
    }, []);

    // ═══════════════════════════════════════════════════════════════
    // POSITIONS TAB
    // ═══════════════════════════════════════════════════════════════
    const renderPositionsTab = () => (
        <>
            {/* Filter row */}
            <div className={styles.filterBar}>
                <div className={styles.searchBox}>
                    <input type="text" placeholder="Filtrar por palabra clave" value={searchFilter} onChange={(e) => setSearchFilter(e.target.value)} />
                    <Search size={13} color="#9aa0a6" style={{ cursor: 'pointer', flexShrink: 0 }} />
                </div>
                <FilterDropdown label="Posiciones" isOpen={openDropdown === 'pos'} onToggle={() => setOpenDropdown(openDropdown === 'pos' ? null : 'pos')} onClose={closeDropdown} isActive={posMin !== null || posMax !== null}>
                    <RangeFilter presets={[{ label: 'Top 3', min: 1, max: 3 }, { label: 'Top 10', min: 1, max: 10 }, { label: 'Top 20', min: 1, max: 20 }, { label: 'Top 50', min: 1, max: 50 }, { label: '#11-20', min: 11, max: 20 }, { label: '#21-50', min: 21, max: 50 }, { label: '#51-100', min: 51, max: 100 }]}
                        currentMin={posMin} currentMax={posMax}
                        onApply={(min, max) => { setPosMin(min); setPosMax(max); closeDropdown(); }}
                        onClear={() => { setPosMin(null); setPosMax(null); }} />
                </FilterDropdown>
                <FilterDropdown label="Volumen" isOpen={openDropdown === 'vol'} onToggle={() => setOpenDropdown(openDropdown === 'vol' ? null : 'vol')} onClose={closeDropdown} isActive={volMin !== null || volMax !== null}>
                    <RangeFilter presets={[{ label: '0-100', min: 0, max: 100 }, { label: '100-1K', min: 100, max: 1000 }, { label: '1K-10K', min: 1000, max: 10000 }, { label: '10K+', min: 10000, max: 999999 }]}
                        currentMin={volMin} currentMax={volMax}
                        onApply={(min, max) => { setVolMin(min); setVolMax(max); closeDropdown(); }}
                        onClear={() => { setVolMin(null); setVolMax(null); }} />
                </FilterDropdown>
                <FilterDropdown label="KD" isOpen={openDropdown === 'kd'} onToggle={() => setOpenDropdown(openDropdown === 'kd' ? null : 'kd')} onClose={closeDropdown} isActive={kdMin !== null || kdMax !== null}>
                    <RangeFilter presets={[{ label: 'Fácil (0-29)', min: 0, max: 29 }, { label: 'Media (30-49)', min: 30, max: 49 }, { label: 'Difícil (50-69)', min: 50, max: 69 }, { label: 'Muy difícil (70-100)', min: 70, max: 100 }]}
                        currentMin={kdMin} currentMax={kdMax}
                        onApply={(min, max) => { setKdMin(min); setKdMax(max); closeDropdown(); }}
                        onClear={() => { setKdMin(null); setKdMax(null); }} />
                </FilterDropdown>
                <FilterDropdown label="Intención" isOpen={openDropdown === 'intent'} onToggle={() => setOpenDropdown(openDropdown === 'intent' ? null : 'intent')} onClose={closeDropdown} isActive={intentFilters.length > 0}>
                    <MultiSelectFilter
                        options={[
                            { label: 'Informativa', value: 'Informativa' },
                            { label: 'Navegación', value: 'Navegación' },
                            { label: 'Comercial', value: 'Comercial' },
                            { label: 'Transaccional', value: 'Transaccional' },
                        ]}
                        selected={intentFilters}
                        onToggle={toggleIntent}
                        onClear={() => setIntentFilters([])}
                    />
                </FilterDropdown>
            </div>

            {/* Active filter pills */}
            <ActiveFilterPills filters={posActiveFilters} onClearAll={clearAllPosFilters} />

            {/* Metrics strip */}
            <div id="organic-positioning-metrics-strip" className={styles.metricsStrip}>
                <div className={styles.metricBox}>
                    <div className={styles.metricBoxLabel}>Palabras clave</div>
                    <div className={styles.metricBoxValue}>
                        {hasData ? fmt(totalKeywords) : organicMetricsMock.keywords.toLocaleString()}
                        {hasData ? (
                            <span className={keywordsTrend >= 0 ? styles.metricPos : styles.metricNeg}>
                                {keywordsTrend >= 0 ? '+' : ''}{keywordsTrend} %
                            </span>
                        ) : <span className={styles.metricNeg}>{organicMetricsMock.keywordsChange}</span>}
                    </div>
                </div>
                <div className={styles.metricBox}>
                    <div className={styles.metricBoxLabel}>Tráfico</div>
                    <div className={styles.metricBoxValue}>
                        {hasData ? fmt(totalTraffic) : organicMetricsMock.traffic}
                        {hasData ? (
                            <span className={trafficTrend >= 0 ? styles.metricPos : styles.metricNeg}>
                                {trafficTrend >= 0 ? '+' : ''}{trafficTrend} %
                            </span>
                        ) : <span className={styles.metricNeg}>{organicMetricsMock.trafficChange}</span>}
                    </div>
                </div>
                <div className={styles.metricBox}>
                    <div className={styles.metricBoxLabel}>Coste de tráfico</div>
                    <div className={styles.metricBoxValue}>
                        {hasData ? `${fmt(Math.round(totalCPC))} US$` : organicMetricsMock.trafficCost}
                    </div>
                </div>
            </div>

            {/* Stacked bar chart card - with tooltips instead of numbers above bars */}
            <div className={styles.chartCard}>
                <div className={styles.chartCardTitle}>Distribución de posiciones e intención de palabras clave</div>
                <div className={styles.chartLegend}>
                    {[
                        { label: 'Top 3', color: '#fbbc05' },
                        { label: '4-10', color: '#1a73e8' },
                        { label: '11-20', color: '#4285f4' },
                        { label: '21-50', color: '#74aafc' },
                        { label: '51-100', color: '#b8d0fd' },
                        { label: 'Funcionalidades SERP', color: '#34a853' },
                    ].map(({ label, color }) => (
                        <div key={label} className={styles.chartLegendItem}>
                            <div style={{ width: 10, height: 10, borderRadius: 2, background: color }} />
                            <span>{label}</span>
                        </div>
                    ))}
                </div>
                {hasData ? (
                    <div className={styles.stackedBarsContainer}>
                        <div style={{ display: 'flex', alignItems: 'flex-end', height: 160, gap: 4, padding: '0 20px' }}>
                            {(() => {
                                const total = posDistData.top3 + posDistData.pos4_10 + posDistData.pos11_20 + posDistData.pos21_50 + posDistData.pos51_100;
                                if (total === 0) return <div style={{ color: '#9ca3af', fontSize: 13, padding: 20 }}>Sin datos</div>;
                                const segments = [
                                    { val: posDistData.top3, c: '#fbbc05', label: 'Top 3', range: '1-3' },
                                    { val: posDistData.pos4_10, c: '#1a73e8', label: '4-10', range: '4-10' },
                                    { val: posDistData.pos11_20, c: '#4285f4', label: '11-20', range: '11-20' },
                                    { val: posDistData.pos21_50, c: '#74aafc', label: '21-50', range: '21-50' },
                                    { val: posDistData.pos51_100, c: '#b8d0fd', label: '51-100', range: '51-100' },
                                    { val: posDistData.serp, c: '#34a853', label: 'SERP', range: 'SF' },
                                ];
                                return segments.map((seg, i) => (
                                    <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%', position: 'relative' }}>
                                        <div
                                            onMouseEnter={() => handleBarEnter(i)}
                                            onMouseLeave={handleBarLeave}
                                            style={{
                                                width: '70%', height: Math.max(2, (seg.val / total) * 140),
                                                background: seg.c, borderRadius: '2px 2px 0 0', transition: 'height 0.3s',
                                                cursor: 'crosshair',
                                            }}
                                        />
                                        {/* Persistent tooltip */}
                                        {hoveredBar === i && (
                                            <div
                                                onMouseEnter={handleBarTooltipEnter}
                                                onMouseLeave={handleBarTooltipLeave}
                                                style={{
                                                    position: 'absolute',
                                                    bottom: Math.max(2, (seg.val / total) * 140) + 10,
                                                    left: '50%',
                                                    transform: 'translateX(-50%)',
                                                    background: '#fff',
                                                    border: '1px solid #e5e7eb',
                                                    boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                                                    borderRadius: 6,
                                                    padding: '8px 12px',
                                                    zIndex: 10,
                                                    minWidth: 140,
                                                    whiteSpace: 'nowrap',
                                                }}
                                            >
                                                <div style={{ fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 2 }}>
                                                    Posición {seg.label}
                                                </div>
                                                <div style={{ fontSize: 12, color: '#6b7280' }}>
                                                    Palabras clave: <span style={{ fontWeight: 600, color: seg.c }}>{seg.val}</span>
                                                </div>
                                                <div style={{ position: 'absolute', bottom: -5, left: '50%', transform: 'translateX(-50%) rotate(45deg)', width: 10, height: 10, background: '#fff', borderRight: '1px solid #e5e7eb', borderBottom: '1px solid #e5e7eb' }} />
                                            </div>
                                        )}
                                    </div>
                                ));
                            })()}
                        </div>
                        <div style={{ height: 1, background: '#e0e3e8', margin: '0 20px' }} />
                        <div style={{ display: 'flex', gap: 4, padding: '5px 20px', fontSize: 11, color: '#5f6368' }}>
                            {['1-3', '4-10', '11-20', '21-50', '51-100', 'SF'].map(l => (
                                <div key={l} style={{ flex: 1, textAlign: 'center' }}>{l}</div>
                            ))}
                        </div>
                    </div>
                ) : (
                    <div className={styles.stackedBarsContainer}>
                        <svg viewBox="0 0 800 160" preserveAspectRatio="none" width="100%" height="160">
                            {organicStackedBarsMock.map((entry, i) => {
                                const x = i * (800 / organicStackedBarsMock.length) + 4;
                                const w = (800 / organicStackedBarsMock.length) - 8;
                                const total = entry.top3 + entry.pos4_10 + entry.pos11_20 + entry.pos21_50 + entry.pos51_100 + entry.serpFeatures;
                                const scale = 158 / total;
                                let yOffset = 0;
                                const segments = [
                                    { val: entry.pos51_100, c: '#b8d0fd' }, { val: entry.pos21_50, c: '#74aafc' },
                                    { val: entry.pos11_20, c: '#4285f4' }, { val: entry.pos4_10, c: '#1a73e8' },
                                    { val: entry.top3, c: '#fbbc05' }, { val: entry.serpFeatures, c: '#34a853' },
                                ];
                                return segments.map((seg, j) => {
                                    const h = seg.val * scale;
                                    const y = yOffset;
                                    yOffset += h;
                                    return <rect key={`${i}-${j}`} x={x} y={y} width={w} height={Math.max(1, h)} fill={seg.c} rx={j === 0 ? 2 : 0} />;
                                });
                            })}
                        </svg>
                    </div>
                )}
            </div>

            {/* Position Table - with CPC column */}
            <div id="organic-positioning-table-wrapper" className={styles.positionTableWrapper}>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
                    <button onClick={() => {
                        const headers = ['Palabra clave', 'Intención', 'Posicionamiento', 'Search Features', 'Tráfico', 'Tráfico %', 'CPC', 'Volumen', 'KD', 'Url', 'Actualización'];
                        const data = filteredKeywords.map((kw: any) => [
                            kw.keyword,
                            kw.intent || 'informational',
                            kw.position,
                            (kw.serp_features || []).join(', '),
                            kw.traffic_volume_etv || 0,
                            ((kw.traffic_share_percentage || 0).toFixed(2)) + '%',
                            kw.cpc || 0,
                            kw.search_volume || 0,
                            kw.kd || 0,
                            kw.url || '',
                            kw.last_updated ? new Date(kw.last_updated).toLocaleDateString('es-MX') : '—'
                        ]);
                        exportToExcel(`posicionamiento_${displayDomain}_posiciones`, headers, data);
                    }} style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#fff', border: '1px solid #d1d5db', borderRadius: 4, padding: '4px 10px', fontSize: 13, cursor: 'pointer', fontWeight: 600, color: '#374151', fontFamily: 'inherit' }}>
                        <Download size={14} /> Exportar
                    </button>
                </div>
                <table id="organic-positioning-table" className={styles.positionTable}>
                    <thead>
                        <tr>
                            <th>Palabra clave</th>
                            <th>Intención</th>
                            <th>Pos. <ArrowDownWideNarrow size={9} /></th>
                            <th>SF</th>
                            <th>Tráfico (%)</th>
                            <th>CPC</th>
                            <th>Vol.</th>
                            <th>KD</th>
                            <th>URL</th>
                            <th style={{ fontSize: 11 }}>Actualizado</th>
                        </tr>
                    </thead>
                    <tbody>
                        {paginatedKeywords.map((row: any, i: number) => {
                            const kw = row.keyword;
                            const intent = row.intent || 'informational';
                            const position = row.position;
                            const serpCount = row.serp_features?.length || 0;
                            const serpList = row.serp_features || [];
                            const traffic = row.traffic_volume_etv || 0;
                            const trafficPct = (row.traffic_share_percentage || 0).toFixed(2);
                            const cpc = row.cpc || 0;
                            const vol = row.search_volume || 0;
                            const kd = row.kd || 0;
                            const url = row.url || '';
                            const lastUpdated = row.last_updated ? new Date(row.last_updated).toLocaleDateString('es-MX') : '—';

                            return (
                                <tr key={i}>
                                    <td>
                                        <span
                                            style={{ cursor: 'pointer', color: '#1a73e8', textDecoration: 'none' }}
                                            onClick={() => navigate(`/keyword-overview/results?q=${encodeURIComponent(kw)}&country=${encodeURIComponent(currentCountry || 'España')}&lang=Español`)}
                                            onMouseOver={(e) => (e.currentTarget.style.textDecoration = 'underline')}
                                            onMouseOut={(e) => (e.currentTarget.style.textDecoration = 'none')}
                                        >
                                            {kw}
                                        </span>
                                    </td>
                                    <td>
                                        <div className={styles.intentCell}>
                                            <IntentBadge intent={intent as SearchIntent} size="sm" />
                                        </div>
                                    </td>
                                    <td>
                                        <span className={position <= 3 ? styles.posGold : position <= 10 ? styles.posBlue : ''}>
                                            {position}
                                        </span>
                                    </td>
                                    <td>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, position: 'relative' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'default', position: 'relative' }}
                                                onMouseEnter={() => setHoveredSerpRow(i)}
                                                onMouseLeave={() => setHoveredSerpRow(null)}>
                                                <LayoutGrid size={14} style={{ color: 'var(--neutral-400)' }} />
                                                <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--neutral-600)' }}>{serpCount}</span>
                                                {hoveredSerpRow === i && serpList.length > 0 && (
                                                    <div style={{ position: 'absolute', top: '100%', marginTop: 8, left: '50%', transform: 'translateX(-50%)', backgroundColor: '#fff', border: '1px solid #e0e3e8', borderRadius: 6, boxShadow: '0 4px 16px rgba(0,0,0,0.12)', padding: '8px 12px', zIndex: 100, whiteSpace: 'nowrap', minWidth: 180 }}>
                                                        {serpList.map((sf: string, idx: number) => (
                                                            <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 0', fontSize: 12, color: '#374151' }}>
                                                                <span>{sf}</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </td>
                                    <td>
                                        <div className={styles.trafficCell}>
                                            <span style={{ fontWeight: 500 }}>{typeof traffic === 'number' ? traffic.toLocaleString('es-MX') : traffic}</span>
                                            <span style={{ color: '#9aa0a6', fontSize: 11 }}>({trafficPct}%)</span>
                                        </div>
                                    </td>
                                    <td style={{ fontWeight: 500, color: '#374151' }}>{cpc.toFixed(2).replace('.', ',')}</td>
                                    <td>{typeof vol === 'number' ? vol.toLocaleString('es-MX') : vol}</td>
                                    <td>
                                        <div style={{ display: 'flex', justifyContent: 'flex-start', alignItems: 'center', gap: 4 }}>
                                            <span style={{ color: getKDColor(kd), fontWeight: 600, fontSize: 12 }}>{kd}</span>
                                            <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: getKDColor(kd), display: 'inline-block' }} />
                                        </div>
                                    </td>
                                    <td>
                                        {url && (
                                            <a href={url.startsWith('http') ? url : `https://${url}`} className={styles.urlCell} target="_blank" rel="noreferrer" title={url}>
                                                {url.length > 28 ? url.substring(0, 28) + '...' : url}
                                                <ExternalLink size={10} color="#9aa0a6" />
                                            </a>
                                        )}
                                    </td>
                                    <td className={styles.dateCell}>{lastUpdated}</td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {/* Pagination */}
            <div className={styles.pagination}>
                <span className={styles.pageMeta}>
                    Mostrando <strong>{filteredKeywords.length === 0 ? 0 : ((currentPage - 1) * ITEMS_PER_PAGE) + 1}-{Math.min(currentPage * ITEMS_PER_PAGE, filteredKeywords.length)}</strong> de <strong>{filteredKeywords.length}</strong>
                </span>
                <div className={styles.pager}>
                    <button disabled={currentPage <= 1} onClick={() => setCurrentPage(p => Math.max(1, p - 1))}>◀</button>
                    {getPageButtons(totalPages, currentPage).map((v, i) => (
                        <button key={i} className={v === currentPage ? styles.pageActive : ''} onClick={() => typeof v === 'number' && setCurrentPage(v)}>
                            {v}
                        </button>
                    ))}
                    <button disabled={currentPage >= totalPages} onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}>▶</button>
                </div>
                <div className={styles.pageSize}>
                    {ITEMS_PER_PAGE} / página <ChevronDown size={10} />
                </div>
            </div>
        </>
    );

    // ═══════════════════════════════════════════════════════════════
    // COMPETITORS TAB
    // ═══════════════════════════════════════════════════════════════
    const renderCompetitorsTab = () => (
        <>
            {/* Filter bar for competitors */}
            <div className={styles.filterBar}>
                <FilterDropdown label="Nivel de competencia" isOpen={compOpenDropdown === 'compLevel'} onToggle={() => setCompOpenDropdown(compOpenDropdown === 'compLevel' ? null : 'compLevel')} onClose={closeCompDropdown} isActive={compSortDir !== 'desc'}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer', color: '#3c4043' }}>
                            <input type="radio" name="compSort" checked={compSortDir === 'desc'} onChange={() => { setCompSortDir('desc'); closeCompDropdown(); }} />
                            Mayor a menor
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer', color: '#3c4043' }}>
                            <input type="radio" name="compSort" checked={compSortDir === 'asc'} onChange={() => { setCompSortDir('asc'); closeCompDropdown(); }} />
                            Menor a mayor
                        </label>
                    </div>
                </FilterDropdown>
                <FilterDropdown label="Pal. clave comunes" isOpen={compOpenDropdown === 'commonKw'} onToggle={() => setCompOpenDropdown(compOpenDropdown === 'commonKw' ? null : 'commonKw')} onClose={closeCompDropdown} isActive={compCommonKwMin !== null || compCommonKwMax !== null}>
                    <RangeFilter
                        presets={[{ label: '1-10', min: 1, max: 10 }, { label: '10-50', min: 10, max: 50 }, { label: '50-100', min: 50, max: 100 }, { label: '100+', min: 100, max: 999999 }]}
                        currentMin={compCommonKwMin} currentMax={compCommonKwMax}
                        onApply={(min, max) => { setCompCommonKwMin(min); setCompCommonKwMax(max); closeCompDropdown(); }}
                        onClear={() => { setCompCommonKwMin(null); setCompCommonKwMax(null); }}
                    />
                </FilterDropdown>
                <FilterDropdown label="Pal. clave en buscadores" isOpen={compOpenDropdown === 'seKw'} onToggle={() => setCompOpenDropdown(compOpenDropdown === 'seKw' ? null : 'seKw')} onClose={closeCompDropdown} isActive={compSeKwMin !== null || compSeKwMax !== null}>
                    <RangeFilter
                        presets={[{ label: '0-100', min: 0, max: 100 }, { label: '100-1K', min: 100, max: 1000 }, { label: '1K-10K', min: 1000, max: 10000 }, { label: '10K+', min: 10000, max: 999999 }]}
                        currentMin={compSeKwMin} currentMax={compSeKwMax}
                        onApply={(min, max) => { setCompSeKwMin(min); setCompSeKwMax(max); closeCompDropdown(); }}
                        onClear={() => { setCompSeKwMin(null); setCompSeKwMax(null); }}
                    />
                </FilterDropdown>
                <FilterDropdown label="Tráfico orgánico" isOpen={compOpenDropdown === 'traffic'} onToggle={() => setCompOpenDropdown(compOpenDropdown === 'traffic' ? null : 'traffic')} onClose={closeCompDropdown} isActive={compTrafficMin !== null || compTrafficMax !== null}>
                    <RangeFilter
                        presets={[{ label: '0-100', min: 0, max: 100 }, { label: '100-1K', min: 100, max: 1000 }, { label: '1K-10K', min: 1000, max: 10000 }, { label: '10K-100K', min: 10000, max: 100000 }, { label: '100K+', min: 100000, max: 999999999 }]}
                        currentMin={compTrafficMin} currentMax={compTrafficMax}
                        onApply={(min, max) => { setCompTrafficMin(min); setCompTrafficMax(max); closeCompDropdown(); }}
                        onClear={() => { setCompTrafficMin(null); setCompTrafficMax(null); }}
                    />
                </FilterDropdown>
            </div>

            {/* Active filter pills */}
            <ActiveFilterPills filters={compActiveFilters} onClearAll={clearAllCompFilters} />

            <div className={styles.metricsStrip}>
                <div className={styles.metricBox}>
                    <div className={styles.metricBoxLabel}>Palabras clave</div>
                    <div className={styles.metricBoxValue}>
                        {hasData ? fmt(totalKeywords) : '305'}
                        {hasData && <span className={keywordsTrend >= 0 ? styles.metricPos : styles.metricNeg}>{keywordsTrend >= 0 ? '+' : ''}{keywordsTrend} %</span>}
                    </div>
                </div>
                <div className={styles.metricBox}>
                    <div className={styles.metricBoxLabel}>Tráfico</div>
                    <div className={styles.metricBoxValue}>
                        {hasData ? fmt(totalTraffic) : '2,9K'}
                        {hasData && <span className={trafficTrend >= 0 ? styles.metricPos : styles.metricNeg}>{trafficTrend >= 0 ? '+' : ''}{trafficTrend} %</span>}
                    </div>
                </div>
                <div className={styles.metricBox}>
                    <div className={styles.metricBoxLabel}>Coste de tráfico</div>
                    <div className={styles.metricBoxValue}>{hasData ? `${fmt(Math.round(totalCPC))} US$` : '2,8K US$'}</div>
                </div>
            </div>

            <div id="organic-positioning-competitors-card" className={styles.compCard}>
                <div className={styles.tableHeader}>
                    <div className={styles.compTitle} style={{ marginBottom: 0 }}>
                        Competidores orgánicos <span style={{ fontWeight: 400, color: '#5f6368' }}>{filteredCompetitors.length}</span>
                    </div>
                    <button className={styles.btnExportSm} onClick={() => {
                        const headers = ['Dominio', 'Nivel de competencia', 'Palabras clave comunes', 'Pal. clave en buscadores', 'Tráfico orgánico'];
                        const data = filteredCompetitors.map((c: any) => [
                            hasData ? c.competitor_domain : c.domain,
                            (hasData ? c.competitiveness_level_pct : c.competitionLevel) + '%',
                            hasData ? c.common_keywords : c.commonKeywords,
                            hasData ? c.search_engine_keywords : c.organicKeywords,
                            hasData ? c.total_traffic : c.organicTraffic
                        ]);
                        exportToExcel(`posicionamiento_${displayDomain}_competidores`, headers, data);
                    }}>
                        <Download size={12} /> Exportar
                    </button>
                </div>
                <table className={styles.compTable}>
                    <thead>
                        <tr>
                            <th>Dominio</th>
                            <th>Nivel de competencia <ArrowDownWideNarrow size={10} /></th>
                            <th>Pal. clave comunes</th>
                            <th>Pal. clave en buscadores</th>
                            <th>Tráfico orgánico</th>
                        </tr>
                    </thead>
                    <tbody>
                        {paginatedCompetitors.map((c: any, i: number) => (
                            <tr key={i}>
                                <td>
                                    {/* Domain link opens in new tab */}
                                    <a
                                        href={`https://${hasData ? c.competitor_domain : c.domain}`}
                                        className={styles.kwLink}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        {hasData ? c.competitor_domain : c.domain} <ExternalLink size={10} color="#9aa0a6" />
                                    </a>
                                </td>
                                <td><CompetitorLevelBar value={hasData ? c.competitiveness_level_pct : c.competitionLevel} /></td>
                                <td className={styles.tdBlue}>{hasData ? c.common_keywords : c.commonKeywords}</td>
                                <td className={styles.tdBlueLight}>{hasData ? fmt(c.search_engine_keywords) : c.organicKeywords}</td>
                                <td>{hasData ? fmt(c.total_traffic) : c.organicTraffic}</td>
                            </tr>
                        ))}
                        {paginatedCompetitors.length === 0 && (
                            <tr>
                                <td colSpan={5} style={{ textAlign: 'center', padding: 30, color: '#9ca3af' }}>
                                    No se encontraron competidores con los filtros seleccionados.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>

                {/* Competitors pagination (50 per page) */}
                {filteredCompetitors.length > COMP_PER_PAGE && (
                    <div className={styles.pagination}>
                        <span className={styles.pageMeta}>
                            Mostrando <strong>{((compPage - 1) * COMP_PER_PAGE) + 1}-{Math.min(compPage * COMP_PER_PAGE, filteredCompetitors.length)}</strong> de <strong>{filteredCompetitors.length}</strong>
                        </span>
                        <div className={styles.pager}>
                            <button disabled={compPage <= 1} onClick={() => setCompPage(p => Math.max(1, p - 1))}>◀</button>
                            {getPageButtons(compTotalPages, compPage).map((v, i) => (
                                <button key={i} className={v === compPage ? styles.pageActive : ''} onClick={() => typeof v === 'number' && setCompPage(v)}>
                                    {v}
                                </button>
                            ))}
                            <button disabled={compPage >= compTotalPages} onClick={() => setCompPage(p => Math.min(compTotalPages, p + 1))}>▶</button>
                        </div>
                        <div className={styles.pageSize}>
                            {COMP_PER_PAGE} / página <ChevronDown size={10} />
                        </div>
                    </div>
                )}
            </div>
        </>
    );

    return (
        <div id="organic-positioning-page" className={styles.page}>
            {!hasData ? (
                <div style={{ padding: '80px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                    <div style={{ marginBottom: 32, textAlign: 'center' }}>
                        <h1 style={{ fontSize: 32, fontWeight: 700, color: '#1a1a1a', marginBottom: 12 }}>Investigación orgánica</h1>
                        <p style={{ fontSize: 16, color: '#4a4a4a', maxWidth: 600 }}>Descubre las mejores palabras clave de tus competidores para encontrar oportunidades orgánicas.</p>
                    </div>
                    <DomainSearchForm onSubmit={analyzeDomain} isLoading={domainLoading} defaultDomain={currentDomain} />
                </div>
            ) : (
                <>
                    {/* Header */}
                    <div id="organic-positioning-header" className={styles.header}>
                        <div className={styles.breadcrumb}>
                            <a href="/domain-analytics" style={{ textDecoration: 'none', color: 'inherit' }}>Inicio</a> <span>&gt;</span>
                            <span style={{ textDecoration: 'none', color: 'inherit' }}>SEO</span> <span>&gt;</span>
                            <span>Investigación orgánica</span>
                        </div>
                        <div className={styles.domainTitle}>
                            Investigación orgánica:&nbsp;
                            <a href={`https://${displayDomain || 'example.com'}`} className={styles.domainLink} target="_blank" rel="noreferrer">
                                {displayDomain || '—'} <ExternalLink size={14} />
                            </a>
                        </div>
                    </div>

                    {/* Main Tabs */}
                    <div style={{ padding: '0 28px' }}>
                        <TabGroup tabs={['Posiciones', 'Competidores']} activeIndex={activeTab} onTabChange={setActiveTab} variant="underline" />
                    </div>

                    {/* Tab Content */}
                    <div style={{ padding: '20px 28px 40px' }}>
                        {activeTab === 0 && renderPositionsTab()}
                        {activeTab === 1 && renderCompetitorsTab()}
                    </div>
                </>
            )}
        </div>
    );
};

export default OrganicPositioning;
