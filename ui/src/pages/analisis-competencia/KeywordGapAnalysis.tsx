import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { ChevronDown, Search, Download, ChevronsLeft, ChevronsRight, Loader2, X, Filter, Plus } from 'lucide-react';
import { databases } from '../../config/navigation';
import { exportToExcel } from '../../utils/export';
import { IntentBadge } from '../../components/shared';
import { useDomain } from '../../context/DomainContext';
import { fetchKeywordGap } from '../../services/api';
import { useNavigate } from 'react-router-dom';
import type { KeywordGapType } from '../../types/seo';
import styles from './KeywordGapAnalysis.module.css';

const ROWS_PER_PAGE = 20;
const DOMAIN_COLORS = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6'];

// English → Spanish state mapping (backend sends Spanish states)
const STATE_TO_SEGMENT: Record<string, KeywordGapType> = {
    'Compartidas': 'shared',
    'Faltantes': 'missing',
    'Débiles': 'weak',
    'Fuertes': 'strong',
    'Únicas': 'unique',
    'Desconocido': 'all',
};

const fmt = (n: number): string => {
    if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace('.', ',') + 'M';
    if (n >= 1_000) return (n / 1_000).toFixed(1).replace('.', ',') + 'K';
    return n.toLocaleString('es-MX');
};

/* ─── Filter dropdown (matching KeyWordMagicTool style) ─────────── */
interface FilterDropdownProps {
    label: string;
    isOpen: boolean;
    onToggle: () => void;
    onClose?: () => void;
    isActive: boolean;
    children: React.ReactNode;
}

const FilterDropdown: React.FC<FilterDropdownProps> = ({ label, isOpen, onToggle, isActive, children }) => {
    const ref = useState<HTMLDivElement | null>(null);

    return (
        <div ref={(el) => { (ref as any)[1] = el; }} style={{ position: 'relative', display: 'inline-block' }}>
            <button
                className={styles.filterDropdown}
                onClick={onToggle}
                style={{
                    color: isActive ? '#1a73e8' : '#3c4043',
                    borderColor: isActive ? '#1a73e8' : '#c5cad3',
                    backgroundColor: isActive ? '#e8f0fe' : '#fff',
                    fontWeight: isActive ? 600 : 400,
                    display: 'flex', alignItems: 'center', gap: 5,
                }}
            >
                {isActive && <Filter size={9} />}
                {label} <ChevronDown size={10} />
            </button>
            {isOpen && (
                <div
                    onClick={(e) => e.stopPropagation()}
                    style={{
                        position: 'absolute', top: '100%', left: 0,
                        marginTop: 4, backgroundColor: '#fff', border: '1px solid #c5cad3',
                        borderRadius: 4, boxShadow: '0 6px 20px rgba(0,0,0,0.12)', zIndex: 60,
                        padding: 12, minWidth: 220,
                    }}
                >
                    {children}
                </div>
            )}
        </div>
    );
};

/* ─── Range Filter ──────────────────────────────────────────────── */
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
                            }}>{p.label}</button>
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
                <button onClick={onClear} style={{ fontSize: 11, color: '#d93025', marginTop: 4, border: 'none', background: 'none', cursor: 'pointer' }}>
                    <X size={10} style={{ verticalAlign: 'middle', marginRight: 2 }} />Limpiar filtro
                </button>
            )}
        </div>
    );
};

/* ─── Multi-select filter ───────────────────────────────────────── */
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
            <button onClick={onClear} style={{ fontSize: 11, color: '#d93025', marginTop: 8, border: 'none', background: 'none', cursor: 'pointer' }}>
                <X size={10} style={{ verticalAlign: 'middle', marginRight: 2 }} />Limpiar filtro
            </button>
        )}
    </div>
);

/* ─── Active filter pills ───────────────────────────────────────── */
interface ActiveFilterPillsProps {
    filters: { label: string; onClear: () => void }[];
    onClearAll: () => void;
}
const ActiveFilterPills: React.FC<ActiveFilterPillsProps> = ({ filters, onClearAll }) => {
    if (filters.length === 0) return null;
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
            {filters.map((f, i) => (
                <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, padding: '3px 8px', borderRadius: 3, background: '#e8f0fe', color: '#1a73e8', fontWeight: 500 }}>
                    {f.label}
                    <X size={10} style={{ cursor: 'pointer' }} onClick={f.onClear} />
                </span>
            ))}
            <button onClick={onClearAll} style={{ fontSize: 11, color: '#6b7280', border: 'none', background: 'none', cursor: 'pointer', textDecoration: 'underline', fontFamily: 'inherit' }}>
                Limpiar todo
            </button>
        </div>
    );
};


// ═══════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════

const KeywordGapAnalysis: React.FC = () => {
    const { currentDomain, currentCountry, gapState, setGapState } = useDomain();
    const navigate = useNavigate();
    const [activeSegment, setActiveSegment] = useState<KeywordGapType>('missing');
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [gapError, setGapError] = useState<string | null>(null);
    const [keywordFilter, setKeywordFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);

    // Filter state (multi-select style)
    const [openDropdown, setOpenDropdown] = useState<string | null>(null);
    const closeDropdown = useCallback(() => setOpenDropdown(null), []);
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

    // Initial form state (lifted to top-level to respect Rules of Hooks)
    const [formRows, setFormRows] = useState<{ domain: string; isOwn: boolean }[]>([
        { domain: currentDomain || '', isOwn: true },
        { domain: '', isOwn: false },
    ]);
    const [formCountry, setFormCountry] = useState('México');
    const [showCountryDropdown, setShowCountryDropdown] = useState(false);
    const [countrySearch, setCountrySearch] = useState('');
    const countryDropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!showCountryDropdown) return;
        const handler = (e: MouseEvent) => {
            if (countryDropdownRef.current && !countryDropdownRef.current.contains(e.target as Node)) {
                setShowCountryDropdown(false);
            }
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, [showCountryDropdown]);

    const activeCountryObj = databases.find(d => d.name === formCountry) || databases.find(d => d.name === 'México') || databases[0];
    const filteredCountries = databases.filter(c => c.name.toLowerCase().includes(countrySearch.toLowerCase()));

    // Active filter pills
    const activeFilterPills = useMemo(() => {
        const pills: { label: string; onClear: () => void }[] = [];
        if (posMin !== null || posMax !== null) pills.push({ label: `Pos: ${posMin ?? '∗'}–${posMax ?? '∗'}`, onClear: () => { setPosMin(null); setPosMax(null); } });
        if (volMin !== null || volMax !== null) pills.push({ label: `Vol: ${volMin ?? '∗'}–${volMax ?? '∗'}`, onClear: () => { setVolMin(null); setVolMax(null); } });
        if (kdMin !== null || kdMax !== null) pills.push({ label: `KD: ${kdMin ?? '∗'}–${kdMax ?? '∗'}`, onClear: () => { setKdMin(null); setKdMax(null); } });
        if (intentFilters.length > 0) pills.push({ label: `Intención: ${intentFilters.join(', ')}`, onClear: () => setIntentFilters([]) });
        return pills;
    }, [posMin, posMax, volMin, volMax, kdMin, kdMax, intentFilters]);

    const clearAllFilters = useCallback(() => {
        setPosMin(null); setPosMax(null); setVolMin(null); setVolMax(null); setKdMin(null); setKdMax(null); setIntentFilters([]);
    }, []);

    // Derive from context-persisted state
    const gapData = gapState?.data || null;
    const analyzedDomains = gapState?.analyzedDomains || [];

    // Inline input fields for new comparison when data exists
    const [inlineInputs, setInlineInputs] = useState<string[]>(analyzedDomains.length ? [...analyzedDomains] : []);
    const [inlineCountry, setInlineCountry] = useState('México');
    const [showInlineCountryDropdown, setShowInlineCountryDropdown] = useState(false);
    const inlineCountryDropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!showInlineCountryDropdown) return;
        const handler = (e: MouseEvent) => {
            if (inlineCountryDropdownRef.current && !inlineCountryDropdownRef.current.contains(e.target as Node)) {
                setShowInlineCountryDropdown(false);
            }
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, [showInlineCountryDropdown]);

    const activeInlineCountryObj = databases.find(d => d.name === inlineCountry) || databases.find(d => d.name === 'México') || databases[0];

    const handleGapAnalysis = async (domains: string[], country: string) => {
        if (domains.length < 2) return;
        setIsAnalyzing(true);
        setGapError(null);
        try {
            const cleanDomains = domains.map(d => d.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, ''));
            const data = await fetchKeywordGap({
                main_domain: cleanDomains[0],
                competitors: cleanDomains.slice(1),
                country,
            });
            // Persist in context so data survives navigation
            setGapState({ data, analyzedDomains: cleanDomains });
            setInlineInputs(cleanDomains);
            setCurrentPage(1);
        } catch (err: any) {
            setGapError(err.message || 'Error en análisis de brecha');
        } finally {
            setIsAnalyzing(false);
        }
    };

    const handleInlineCompare = async () => {
        const validDomains = inlineInputs.filter(d => d.trim());
        if (validDomains.length < 2) return;
        await handleGapAnalysis(validDomains, inlineCountry);
    };

    const addInlineInput = () => {
        if (inlineInputs.length < 5) setInlineInputs([...inlineInputs, '']);
    };

    const removeInlineInput = (index: number) => {
        if (index > 0 && inlineInputs.length > 2) setInlineInputs(inlineInputs.filter((_, i) => i !== index));
    };

    const updateInlineInput = (index: number, value: string) => {
        const updated = [...inlineInputs];
        updated[index] = value;
        setInlineInputs(updated);
    };

    // Form row helpers (top-level)
    const addFormRow = () => {
        if (formRows.length < 5) setFormRows([...formRows, { domain: '', isOwn: false }]);
    };

    const removeFormRow = (index: number) => {
        if (!formRows[index].isOwn) setFormRows(formRows.filter((_, i) => i !== index));
    };

    const updateFormDomain = (index: number, value: string) => {
        const updated = [...formRows];
        updated[index].domain = value;
        setFormRows(updated);
    };

    const submitForm = () => {
        const domains = formRows.map(r => r.domain).filter(Boolean);
        handleGapAnalysis(domains, formCountry);
    };

    const hasData = !!gapData && analyzedDomains.length >= 2;
    const mainDomain = analyzedDomains[0] || '';
    const competitors = analyzedDomains.slice(1);

    // ── Segment counts ─────────────────────────────────────────────────
    const table = gapData?.table || [];

    const segmentCounts = useMemo(() => {
        const counts: Record<KeywordGapType, number> = {
            shared: 0, missing: 0, weak: 0, strong: 0, unique: 0, all: 0,
        };
        for (const kw of table) {
            const stateStr = kw.state || '';
            if (stateStr.includes('Compartidas')) counts.shared++;
            if (stateStr.includes('Faltantes')) counts.missing++;
            if (stateStr.includes('Débiles')) counts.weak++;
            if (stateStr.includes('Fuertes')) counts.strong++;
            if (stateStr.includes('Únicas')) counts.unique++;
            counts.all++;
        }
        return counts;
    }, [table]);

    // ── Filtered keywords ─────────────────────────────────────────────
    const filteredKeywords = useMemo(() => {
        let items = table;
        // Filter by segment
        if (activeSegment !== 'all') {
            const spanishState = Object.entries(STATE_TO_SEGMENT).find(([_, v]) => v === activeSegment)?.[0];
            if (spanishState) {
                items = items.filter((kw: any) => (kw.state || '').includes(spanishState));
            }
        }
        // Filter by keyword text
        if (keywordFilter.trim()) {
            const q = keywordFilter.toLowerCase();
            items = items.filter((kw: any) => kw.keyword?.toLowerCase().includes(q));
        }
        // Range filters
        if (posMin !== null) items = items.filter((kw: any) => (kw.positions?.[mainDomain] || 0) >= posMin);
        if (posMax !== null) items = items.filter((kw: any) => (kw.positions?.[mainDomain] || 0) <= posMax);
        if (volMin !== null) items = items.filter((kw: any) => (kw.search_volume || 0) >= volMin);
        if (volMax !== null) items = items.filter((kw: any) => (kw.search_volume || 0) <= volMax);
        if (kdMin !== null) items = items.filter((kw: any) => (kw.keyword_difficulty || 0) >= kdMin);
        if (kdMax !== null) items = items.filter((kw: any) => (kw.keyword_difficulty || 0) <= kdMax);
        if (intentFilters.length > 0) {
            const intentMap: Record<string, string> = { Informativa: 'informational', Navegación: 'navigational', Comercial: 'commercial', Transaccional: 'transactional' };
            const mapped = intentFilters.map(f => intentMap[f] || f);
            items = items.filter((kw: any) => mapped.includes(kw.intent));
        }
        return items;
    }, [table, activeSegment, keywordFilter, posMin, posMax, volMin, volMax, kdMin, kdMax, intentFilters, mainDomain]);

    // Keep all global filters but ignore activeSegment
    const exportKeywords = useMemo(() => {
        let items = table;
        if (keywordFilter.trim()) {
            const q = keywordFilter.toLowerCase();
            items = items.filter((kw: any) => kw.keyword?.toLowerCase().includes(q));
        }
        if (posMin !== null) items = items.filter((kw: any) => (kw.positions?.[mainDomain] || 0) >= posMin);
        if (posMax !== null) items = items.filter((kw: any) => (kw.positions?.[mainDomain] || 0) <= posMax);
        if (volMin !== null) items = items.filter((kw: any) => (kw.search_volume || 0) >= volMin);
        if (volMax !== null) items = items.filter((kw: any) => (kw.search_volume || 0) <= volMax);
        if (kdMin !== null) items = items.filter((kw: any) => (kw.keyword_difficulty || 0) >= kdMin);
        if (kdMax !== null) items = items.filter((kw: any) => (kw.keyword_difficulty || 0) <= kdMax);
        if (intentFilters.length > 0) {
            const intentMap: Record<string, string> = { Informativa: 'informational', Navegación: 'navigational', Comercial: 'commercial', Transaccional: 'transactional' };
            const mapped = intentFilters.map(f => intentMap[f] || f);
            items = items.filter((kw: any) => mapped.includes(kw.intent));
        }
        return items;
    }, [table, keywordFilter, posMin, posMax, volMin, volMax, kdMin, kdMax, intentFilters, mainDomain]);

    const totalPages = Math.max(1, Math.ceil(filteredKeywords.length / ROWS_PER_PAGE));
    const pageKeywords = filteredKeywords.slice((currentPage - 1) * ROWS_PER_PAGE, currentPage * ROWS_PER_PAGE);

    // ── Venn diagram data (dynamic based on number of domains) ──────
    const venn = gapData?.venn_diagram || {};
    const mainUniqueKey = `unique_${mainDomain.replace(/\./g, '_')}`;

    const segments = [
        { id: 'missing', label: 'Faltantes', count: segmentCounts.missing },
        { id: 'weak', label: 'Débiles', count: segmentCounts.weak },
        { id: 'strong', label: 'Fuertes', count: segmentCounts.strong },
        { id: 'unique', label: 'Únicas', count: segmentCounts.unique },
        { id: 'all', label: 'Todas', count: segmentCounts.all },
    ];

    // ── Dynamic Venn SVG ────────────────────────────────────────────
    const renderDynamicVenn = () => {
        const allDomains = [mainDomain, ...competitors];
        const total = allDomains.length;
        if (total < 2) return null;

        const svgW = 220, svgH = 180;
        const cx = svgW / 2, cy = svgH / 2;
        // Place circles in arc
        const radius = total <= 2 ? 50 : total <= 3 ? 42 : 38;
        const spread = total <= 2 ? 30 : total <= 3 ? 35 : 40;

        const circles = allDomains.map((d, i) => {
            const angle = (i / total) * Math.PI * 2 - Math.PI / 2;
            const x = cx + Math.cos(angle) * spread;
            const y = cy + Math.sin(angle) * spread;
            return { domain: d, x, y, color: DOMAIN_COLORS[i % DOMAIN_COLORS.length] };
        });

        return (
            <svg width={svgW} height={svgH} viewBox={`0 0 ${svgW} ${svgH}`}>
                {circles.map((c, i) => (
                    <circle key={i} cx={c.x} cy={c.y} r={radius} fill={c.color} opacity={0.25} stroke={c.color} strokeWidth={2} />
                ))}
                {/* Center overlap label */}
                <text x={cx} y={cy + 4} textAnchor="middle" fontSize="13" fontWeight="700" fill="#374151">
                    {fmt(venn.shared_keywords_count || 0)}
                </text>
            </svg>
        );
    };

    // ── Initial form (only when no data) ────────────────────────────
    const renderInitialForm = () => {
        return (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 20px' }}>
                <div style={{ background: '#fff', borderRadius: 16, padding: '48px 52px 44px', width: '100%', maxWidth: 860, boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
                    <h1 style={{ fontSize: 32, fontWeight: 800, color: '#111827', textAlign: 'center', marginBottom: 10 }}>Brecha de palabras clave</h1>
                    <p style={{ fontSize: 15, color: '#6b7280', textAlign: 'center', marginBottom: 34 }}>Encuentra las palabras clave por las que posicionan tus competidores pero tú no.</p>

                    {formRows.map((row, i) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, border: '1.5px solid #d1d5db', borderRadius: 8, padding: '0 12px', height: 46, background: '#fff' }}>
                                {row.isOwn ? (
                                    <span style={{ background: '#dbeafe', color: '#2563eb', fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 20, flexShrink: 0 }}>Tú</span>
                                ) : (
                                    <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#d1d5db', flexShrink: 0 }} />
                                )}
                                <input type="text" value={row.domain} onChange={(e) => updateFormDomain(i, e.target.value)}
                                    placeholder={row.isOwn ? '' : 'Añade un dominio'} spellCheck={false}
                                    style={{ border: 'none', outline: 'none', fontSize: 14, color: '#1a1a1a', flex: 1, background: 'transparent', fontFamily: 'inherit' }} />
                                {row.domain && (
                                    <button onClick={() => row.isOwn ? updateFormDomain(i, '') : removeFormRow(i)}
                                        style={{ color: '#9ca3af', cursor: 'pointer', padding: 2, background: 'none', border: 'none' }}>
                                        <X size={14} />
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 20 }}>
                        {formRows.length < 5 && (
                            <button onClick={addFormRow} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, fontWeight: 600, color: '#2563eb', cursor: 'pointer', background: 'none', border: 'none', fontFamily: 'inherit' }}>
                                <Plus size={16} /> Añade hasta 4 competidores
                            </button>
                        )}
                        <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginLeft: 'auto' }}>
                            <div ref={countryDropdownRef} style={{ position: 'relative' }}>
                                <div onClick={() => setShowCountryDropdown(!showCountryDropdown)} style={{ display: 'flex', alignItems: 'center', gap: 7, border: '1.5px solid #d1d5db', borderRadius: 8, padding: '0 14px', height: 46, fontSize: 14, fontWeight: 600, color: '#374151', background: '#fff', cursor: 'pointer' }}>
                                    <span style={{ fontSize: 18 }}>{activeCountryObj.flagEmoji}</span>{formCountry}<ChevronDown size={12} color="#6b7280" />
                                </div>
                                {showCountryDropdown && (
                                    <div style={{ position: 'absolute', top: '100%', right: 0, marginTop: 4, background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, boxShadow: '0 4px 16px rgba(0,0,0,0.1)', zIndex: 50, minWidth: 200, maxHeight: 280, overflowY: 'auto', padding: '4px 0' }}>
                                        <div style={{ padding: '8px 12px', borderBottom: '1px solid #e5e7eb', position: 'sticky', top: 0, background: '#fff', zIndex: 2 }}>
                                            <input 
                                                autoFocus
                                                type="text" 
                                                placeholder="Buscar país..." 
                                                value={countrySearch}
                                                onChange={(e) => setCountrySearch(e.target.value)}
                                                style={{ width: '100%', padding: '6px 8px', fontSize: 13, border: '1px solid #d1d5db', borderRadius: 4, outline: 'none' }}
                                                onClick={(e) => e.stopPropagation()}
                                            />
                                        </div>
                                        {filteredCountries.length === 0 ? (
                                            <div style={{ padding: '12px', fontSize: 13, color: '#6b7280', textAlign: 'center' }}>Sin resultados</div>
                                        ) : (
                                            filteredCountries.map(c => (
                                                <div key={c.code} onClick={() => { setFormCountry(c.name); setShowCountryDropdown(false); setCountrySearch(''); }} style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '8px 14px', background: c.name === formCountry ? '#f3f4f6' : 'transparent', cursor: 'pointer', fontSize: 13, color: '#374151', fontFamily: 'inherit', textAlign: 'left' }}>
                                                    <span style={{ fontSize: 16 }}>{c.flagEmoji}</span>
                                                    {c.name}
                                                </div>
                                            ))
                                        )}
                                    </div>
                                )}
                            </div>
                            <button onClick={submitForm} style={{ background: '#0fb9a0', color: '#fff', border: 'none', borderRadius: 8, padding: '0 28px', height: 46, fontSize: 15, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                                {isAnalyzing ? 'Analizando...' : 'Analizar brecha'}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div id="keyword-gap-analysis-page" className={styles.page}>
            {isAnalyzing && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: '20px 0', color: '#6b7280' }}>
                    <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} />
                    <span style={{ fontSize: 14 }}>Analizando brecha de palabras clave...</span>
                </div>
            )}
            {gapError && (
                <div style={{ margin: '16px 28px', padding: '12px 16px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, color: '#b91c1c', fontSize: 13 }}>
                    ⚠️ {gapError}
                </div>
            )}

            <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>

            {/* Show form only when no data */}
            {!hasData && !isAnalyzing && !gapError && renderInitialForm()}

            {hasData && (
                <>
                    {/* Inline inputs for new comparison */}
                    <div style={{ padding: '16px 28px', borderBottom: '1px solid #e5e7eb', background: '#fafbfc' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            {inlineInputs.map((val, i) => (
                                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, border: '1px solid #d1d5db', borderRadius: 6, padding: '0 10px', height: 36, background: '#fff', minWidth: 160 }}>
                                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: DOMAIN_COLORS[i % DOMAIN_COLORS.length], flexShrink: 0 }} />
                                    {i === 0 && <span style={{ fontSize: 10, color: '#2563eb', fontWeight: 600, flexShrink: 0 }}>Tú</span>}
                                    <input
                                        type="text" value={val}
                                        onChange={(e) => updateInlineInput(i, e.target.value)}
                                        placeholder="dominio.com"
                                        style={{ border: 'none', outline: 'none', fontSize: 13, color: '#1a1a1a', flex: 1, background: 'transparent', fontFamily: 'inherit', minWidth: 100 }}
                                    />
                                    {i > 0 && inlineInputs.length > 2 && (
                                        <X size={12} color="#9ca3af" style={{ cursor: 'pointer', flexShrink: 0 }} onClick={() => removeInlineInput(i)} />
                                    )}
                                </div>
                            ))}
                            {inlineInputs.length < 5 && (
                                <button onClick={addInlineInput} style={{ display: 'flex', alignItems: 'center', gap: 4, border: '1px dashed #d1d5db', borderRadius: 6, padding: '0 12px', height: 36, background: 'transparent', fontSize: 12, color: '#6b7280', cursor: 'pointer', fontFamily: 'inherit' }}>
                                    <Plus size={14} /> Agregar
                                </button>
                            )}
                            <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, alignItems: 'center' }}>
                                <div ref={inlineCountryDropdownRef} style={{ position: 'relative' }}>
                                    <div onClick={() => setShowInlineCountryDropdown(!showInlineCountryDropdown)} style={{ display: 'flex', alignItems: 'center', gap: 6, border: '1px solid #d1d5db', borderRadius: 6, padding: '0 12px', height: 36, fontSize: 13, fontWeight: 500, color: '#374151', background: '#fff', cursor: 'pointer' }}>
                                        <span style={{ fontSize: 16 }}>{activeInlineCountryObj.flagEmoji}</span>
                                        <ChevronDown size={12} color="#6b7280" />
                                    </div>
                                    {showInlineCountryDropdown && (
                                        <div style={{ position: 'absolute', top: '100%', right: 0, marginTop: 4, background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, boxShadow: '0 4px 16px rgba(0,0,0,0.1)', zIndex: 50, minWidth: 160, maxHeight: 280, overflowY: 'auto', padding: '4px 0' }}>
                                            {databases.map(c => (
                                                <div key={c.code} onClick={() => { setInlineCountry(c.name); setShowInlineCountryDropdown(false); }} style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '8px 14px', background: c.name === inlineCountry ? '#f3f4f6' : 'transparent', cursor: 'pointer', fontSize: 13, color: '#374151', fontFamily: 'inherit', textAlign: 'left' }}>
                                                    <span style={{ fontSize: 16 }}>{c.flagEmoji}</span>
                                                    {c.name}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                                <button onClick={handleInlineCompare} disabled={isAnalyzing}
                                    style={{ background: '#0fb9a0', color: '#fff', border: 'none', borderRadius: 6, padding: '0 18px', height: 36, fontSize: 13, fontWeight: 600, cursor: isAnalyzing ? 'wait' : 'pointer', fontFamily: 'inherit', flexShrink: 0 }}>
                                    {isAnalyzing ? 'Analizando...' : 'Analizar brecha'}
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Header */}
                    <div className={styles.pageHeader}>
                        <div className={styles.breadcrumb}>
                            <div className={styles.breadcrumbLeft}>
                                <a href="/domain-analytics" style={{ textDecoration: 'none', color: 'inherit' }}>Inicio</a><span className={styles.sep}>›</span>
                                <span style={{ textDecoration: 'none', color: 'inherit' }}>SEO</span><span className={styles.sep}>›</span>
                                <span style={{ textDecoration: 'none', color: 'inherit' }}>Visión general de dominio</span><span className={styles.sep}>›</span>
                                <span className={styles.current}>Brecha de palabras clave</span>
                            </div>
                        </div>
                        <div className={styles.titleRow}>
                            <h1>Brecha de palabras clave</h1>
                        </div>
                    </div>

                    {/* Filter Row - multi-select style matching KeywordMagicTool */}
                    <div className={styles.filterRow}>
                        <div className={styles.searchInputWrap}>
                            <input
                                className={styles.searchInput}
                                type="text"
                                placeholder="Filtrar por palabra clave"
                                value={keywordFilter}
                                onChange={(e) => { setKeywordFilter(e.target.value); setCurrentPage(1); }}
                            />
                            <Search size={12} className={styles.searchIcon} />
                        </div>
                        <FilterDropdown label="Posición" isOpen={openDropdown === 'pos'} onToggle={() => setOpenDropdown(openDropdown === 'pos' ? null : 'pos')} onClose={closeDropdown} isActive={posMin !== null || posMax !== null}>
                            <RangeFilter presets={[{ label: 'Top 3', min: 1, max: 3 }, { label: 'Top 10', min: 1, max: 10 }, { label: 'Top 20', min: 1, max: 20 }, { label: '#21-50', min: 21, max: 50 }, { label: '#51-100', min: 51, max: 100 }]}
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
                    <div style={{ padding: '0 28px' }}>
                        <ActiveFilterPills filters={activeFilterPills} onClearAll={clearAllFilters} />
                    </div>

                    {/* Main Content Grid */}
                    <div className={styles.mainContent}>
                        {/* Left: Opportunities - 10 results, no "Ver detalles" button */}
                        <div className={styles.opportunitiesCard}>
                            <div className={styles.cardHeader}>
                                <span className={styles.cardTitle}>Principales oportunidades</span>
                                <span className={styles.youBadge}>Tú</span>
                            </div>
                            <div className={styles.oppTabs}>
                                <button className={`${styles.oppTab} ${activeSegment === 'missing' ? styles.active : ''}`} onClick={() => setActiveSegment('missing')}>
                                    Faltantes
                                </button>
                                <button className={`${styles.oppTab} ${activeSegment === 'weak' ? styles.active : ''}`} onClick={() => setActiveSegment('weak')}>
                                    Débiles
                                </button>
                            </div>
                            <div className={styles.oppTable}>
                                <div className={styles.oppTableHeader}>
                                    <span>Palabra clave</span>
                                    <span>Volumen</span>
                                </div>
                                {/* Show 10 results instead of 5 */}
                                {filteredKeywords.slice(0, 10).map((kw: any, i: number) => (
                                    <div className={styles.oppRow} key={i}>
                                        <span
                                            className={styles.oppKw}
                                            style={{ cursor: 'pointer', color: '#1a73e8' }}
                                            onClick={() => navigate(`/keyword-magic?q=${encodeURIComponent(kw.keyword)}&country=${encodeURIComponent(currentCountry || 'México')}&lang=Español`)}
                                            onMouseOver={(e) => (e.currentTarget.style.textDecoration = 'underline')}
                                            onMouseOut={(e) => (e.currentTarget.style.textDecoration = 'none')}
                                        >
                                            {kw.keyword}
                                        </span>
                                        <span className={styles.oppVol}>{fmt(kw.search_volume || 0)}</span>
                                    </div>
                                ))}
                            </div>
                            {/* "Ver detalles" button removed */}
                        </div>

                        {/* Right: Dynamic Venn diagram */}
                        <div className={styles.vennCard}>
                            <div className={styles.vennCardTitle}>Superposición de palabras clave</div>
                            <div className={styles.vennContent}>
                                <div style={{ display: 'flex', justifyContent: 'center', padding: '10px 0' }}>
                                    {renderDynamicVenn()}
                                </div>
                                <div className={styles.vennLegend}>
                                    <div className={styles.vennLegendItem}>
                                        <div style={{ width: 14, height: 14, borderRadius: '50%', background: DOMAIN_COLORS[0], opacity: 0.6, flexShrink: 0 }} />
                                        <span className={styles.dname}>{mainDomain}</span>
                                        <span className={styles.count}>{fmt(venn[mainUniqueKey] || 0)}</span>
                                    </div>
                                    {competitors.map((c, i) => {
                                        const compKey = `unique_${c.replace(/\./g, '_')}`;
                                        return (
                                            <div key={c} className={styles.vennLegendItem}>
                                                <div style={{ width: 14, height: 14, borderRadius: '50%', background: DOMAIN_COLORS[(i + 1) % DOMAIN_COLORS.length], opacity: 0.6, flexShrink: 0 }} />
                                                <span className={styles.dname}>{c}</span>
                                                <span className={styles.count}>{fmt(venn[compKey] || 0)}</span>
                                            </div>
                                        );
                                    })}
                                    <div className={styles.vennLegendItem} style={{ marginTop: 4, paddingTop: 4, borderTop: '1px solid #e5e7eb' }}>
                                        <span style={{ fontSize: 12, color: '#6b7280' }}>Compartidas</span>
                                        <span className={styles.count} style={{ marginLeft: 'auto' }}>{fmt(venn.shared_keywords_count || 0)}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Details Section */}
                    <div className={styles.detailsSection}>
                        <div className={styles.detailsHeader}>
                            <div className={styles.detailsTitleRow}>
                                <span className={styles.detailsTitle}>Detalles de palabras clave de:</span>
                                <div className={styles.domainSelect}>
                                    <span className={`${styles.dot} ${styles.dotBlue}`} />
                                    {mainDomain}
                                </div>
                                <span className={styles.youBadgeSm}>Tú</span>
                            </div>
                            <div className={styles.detailsActions}>
                                <button className={styles.btnExportTbl} onClick={() => {
                                    const headers = ['Palabra clave', 'Detalles', 'Intención', mainDomain, ...competitors, 'Volumen', 'KD%', 'CPC'];
                                    const data = exportKeywords.map((kw: any) => [
                                        kw.keyword,
                                        kw.state || '-',
                                        kw.intent || 'informational',
                                        kw.positions?.[mainDomain] || '-',
                                        ...competitors.map((c: string) => kw.positions?.[c] || '-'),
                                        kw.search_volume || 0,
                                        kw.keyword_difficulty || 0,
                                        kw.cpc || 0
                                    ]);
                                    exportToExcel(`brecha_palabras_clave_${mainDomain}`, headers, data);
                                }}><Download size={12} /> Exportar</button>
                            </div>
                        </div>

                        {/* Segment Tabs */}
                        <div className={styles.segmentTabs}>
                            {segments.map(t => (
                                <div
                                    key={t.id}
                                    className={`${styles.segTab} ${activeSegment === t.id ? styles.active : ''}`}
                                    onClick={() => { setActiveSegment(t.id as KeywordGapType); setCurrentPage(1); }}
                                >
                                    {t.label} <span className={styles.count}>{fmt(t.count)}</span>
                                </div>
                            ))}
                        </div>

                        {/* Data Table - no checkboxes, no SVG icons, keywords link to KeywordMagicTool */}
                        <div className={styles.dataTableWrap}>
                            <table className={styles.dataTable}>
                                <thead>
                                    <tr>
                                        <th>Palabra clave</th>
                                        <th>Intención</th>
                                        <th style={{ color: '#3b82f6' }}>● {mainDomain.length > 14 ? mainDomain.substring(0, 11) + '...' : mainDomain}</th>
                                        {competitors.map((c, i) => (
                                            <th key={c} style={{ color: ['#22c55e', '#f59e0b', '#ef4444', '#8b5cf6'][i] || '#6b7280' }}>
                                                ● {c.length > 14 ? c.substring(0, 11) + '...' : c}
                                            </th>
                                        ))}
                                        <th className={`${styles.sortActive} ${styles.right}`}>Volumen <ChevronDown size={9} className={styles.sortArrow} /></th>
                                        <th className={styles.right}>KD%</th>
                                        <th className={styles.right}>CPC</th>
                                        <th className={styles.right}>Comp.</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {pageKeywords.map((kw: any, i: number) => (
                                        <tr key={i}>
                                            <td>
                                                {/* Keyword links to KeywordMagicTool with same keyword, language and country */}
                                                <span
                                                    style={{ cursor: 'pointer', color: '#1a73e8', textDecoration: 'none' }}
                                                    onClick={() => navigate(`/keyword-magic?q=${encodeURIComponent(kw.keyword)}&country=${encodeURIComponent(currentCountry || 'México')}&lang=Español`)}
                                                    onMouseOver={(e) => (e.currentTarget.style.textDecoration = 'underline')}
                                                    onMouseOut={(e) => (e.currentTarget.style.textDecoration = 'none')}
                                                >
                                                    {kw.keyword}
                                                </span>
                                            </td>
                                            <td>
                                                <IntentBadge intent={kw.intent || 'unknown'} />
                                            </td>
                                            {/* Main domain position */}
                                            <td className={styles.rankYou} style={{ textAlign: 'center' }}>
                                                {kw.positions?.[mainDomain] || '—'}
                                            </td>
                                            {/* Competitor positions */}
                                            {competitors.map(c => (
                                                <td key={c} style={{ textAlign: 'center' }}>
                                                    {kw.positions?.[c] ? (
                                                        <span className={styles.rankHighlight}>{kw.positions[c]}</span>
                                                    ) : '—'}
                                                </td>
                                            ))}
                                            <td className={styles.volCell}>{fmt(kw.search_volume || 0)}</td>
                                            <td>
                                                <div className={styles.kdCell}>
                                                    {kw.keyword_difficulty || 0}
                                                    <span className={`${styles.kdDot} ${(kw.keyword_difficulty || 0) > 69 ? styles.kdRed : (kw.keyword_difficulty || 0) > 49 ? styles.kdOrange : styles.kdGreen}`} />
                                                </div>
                                            </td>
                                            <td className={styles.numCell}>{(kw.cpc || 0).toFixed(2).replace('.', ',')}</td>
                                            <td className={styles.numCell}>{(kw.competitive_density || 0).toFixed(2).replace('.', ',')}</td>
                                        </tr>
                                    ))}
                                    {pageKeywords.length === 0 && (
                                        <tr>
                                            <td colSpan={5 + competitors.length} style={{ textAlign: 'center', padding: 30, color: '#9ca3af' }}>
                                                No se encontraron palabras clave en este segmento.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        <div className={styles.pagination}>
                            <button
                                className={`${styles.pagBtn} ${currentPage <= 1 ? styles.disabled : ''}`}
                                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                disabled={currentPage <= 1}
                            >
                                <ChevronsLeft size={12} /> Anterior
                            </button>
                            <button
                                className={`${styles.pagBtn} ${currentPage >= totalPages ? styles.disabled : styles.activeBtn}`}
                                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                disabled={currentPage >= totalPages}
                            >
                                Siguiente <ChevronsRight size={12} />
                            </button>
                            <div className={styles.pagPage}>
                                Página: <input
                                    className={styles.pagInput}
                                    type="text"
                                    value={currentPage}
                                    onChange={e => {
                                        const v = parseInt(e.target.value) || 1;
                                        setCurrentPage(Math.max(1, Math.min(totalPages, v)));
                                    }}
                                /> de <strong>{totalPages}</strong>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default KeywordGapAnalysis;
