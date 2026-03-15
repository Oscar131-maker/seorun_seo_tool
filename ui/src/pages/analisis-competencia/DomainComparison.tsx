import { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import { ExternalLink, Check, Loader2, X, Plus, ChevronDown, Download } from 'lucide-react';
import { databases } from '../../config/navigation';
import { exportToExcel } from '../../utils/export';
import { useDomain } from '../../context/DomainContext';
import { fetchDomainComparison } from '../../services/api';
import styles from './DomainComparison.module.css';

const DOMAIN_COLORS = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6'];
const TIME_RANGES = ['6M', '1A', '2A', 'Todo el tiempo'] as const;
type TimeRange = typeof TIME_RANGES[number];

const fmt = (n: number): string => {
    if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace('.', ',') + 'M';
    if (n >= 1_000) return (n / 1_000).toFixed(1).replace('.', ',') + 'K';
    return n.toLocaleString('es-MX');
};

/** Filter chart data based on time range */
function filterByTimeRange(data: any[], rangeKey: TimeRange): any[] {
    if (rangeKey === 'Todo el tiempo') return data;
    const now = new Date();
    let months = 6;
    if (rangeKey === '1A') months = 12;
    else if (rangeKey === '2A') months = 24;
    const cutoff = new Date(now.getFullYear(), now.getMonth() - months, 1);
    return data.filter(d => new Date(d.date + '-01') >= cutoff);
}

// ═══════════════════════════════════════════════════════════════════════════
// PERSISTENT TOOLTIP COMPONENT (matches DomainOverview style)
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
            zIndex: 10,
            minWidth: 180,
            pointerEvents: 'auto',
            ...style,
        }}
    >
        {children}
    </div>
);

// ═══════════════════════════════════════════════════════════════════════════
// COMPONENT
// ═══════════════════════════════════════════════════════════════════════════

const Component: React.FC = () => {
    const { currentDomain, comparisonState, setComparisonState } = useDomain();
    const [isComparing, setIsComparing] = useState(false);
    const [compError, setCompError] = useState<string | null>(null);

    // Use context-persisted state or fallback to local state
    const compData = comparisonState?.data || null;
    const domainNames = comparisonState?.domainNames || [];

    // Inline input fields for new comparison when data exists
    const [inlineInputs, setInlineInputs] = useState<string[]>(domainNames.length ? [...domainNames] : []);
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

    // Initial form state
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

    // Chart toggle state: which domains are visible in the chart
    const [visibleDomains, setVisibleDomains] = useState<Set<string>>(new Set(domainNames));

    // Time range filter for the chart
    const [timeRange, setTimeRange] = useState<TimeRange>('Todo el tiempo');

    // Tooltip state for the chart
    const [hoveredPoint, setHoveredPoint] = useState<{ x: number; y: number; date: string; values: Record<string, number> } | null>(null);
    const tooltipTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const clearTooltipTimeout = useCallback(() => {
        if (tooltipTimeoutRef.current) {
            clearTimeout(tooltipTimeoutRef.current);
            tooltipTimeoutRef.current = null;
        }
    }, []);

    const handlePointEnter = useCallback((x: number, y: number, date: string, values: Record<string, number>) => {
        clearTooltipTimeout();
        setHoveredPoint({ x, y, date, values });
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

    const handleCompare = async (domains: string[], country: string) => {
        if (domains.length < 2) return;
        setIsComparing(true);
        setCompError(null);
        try {
            const data = await fetchDomainComparison({
                main_domain: domains[0],
                competitors: domains.slice(1),
                country,
            });
            const cleanNames = domains.map(d => d.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, ''));
            // Persist in context
            setComparisonState({ data, domainNames: cleanNames });
            setInlineInputs(cleanNames);
            setVisibleDomains(new Set(cleanNames));
        } catch (err: any) {
            setCompError(err.message || 'Error al comparar dominios');
        } finally {
            setIsComparing(false);
        }
    };

    const handleInlineCompare = async () => {
        const validDomains = inlineInputs.filter(d => d.trim());
        if (validDomains.length < 2) return;
        await handleCompare(validDomains, inlineCountry);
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
        handleCompare(domains, formCountry);
    };

    // Toggle domain visibility in chart
    const toggleDomainVisibility = (domain: string) => {
        setVisibleDomains(prev => {
            const next = new Set(prev);
            if (next.has(domain)) {
                // Don't allow unchecking if only 1 domain is visible
                if (next.size > 1) next.delete(domain);
            } else {
                next.add(domain);
            }
            return next;
        });
    };

    const hasData = !!compData && domainNames.length >= 2;

    // ── Derive metrics from API data ─────────────────────────────────
    const matrix = compData?.matrix || {};
    const charts = compData?.charts || {};

    const comparisonRows = useMemo(() => {
        if (!hasData) return [];
        return [
            { label: 'Authority Score', key: 'authority_score' },
            { label: 'Tráfico orgánico', key: 'organic_traffic' },
            { label: 'Palabras clave orgánicas', key: 'organic_keywords' },
            { label: 'Backlinks', key: 'backlinks' },
            { label: 'Dominios de referencia', key: 'referring_domains' },
        ];
    }, [hasData]);

    // ── Traffic chart data with time range filter ─────────────────
    const allChartData = useMemo(() => {
        if (!hasData || !charts.historical_traffic) return [];
        const allDates = new Set<string>();
        for (const d of domainNames) {
            const hist = charts.historical_traffic[d] || [];
            for (const p of hist) allDates.add(p.date);
        }
        const sorted = Array.from(allDates).sort();
        return sorted.map(date => {
            const point: any = { date };
            for (const d of domainNames) {
                const hist = charts.historical_traffic[d] || [];
                const match = hist.find((h: any) => h.date === date);
                point[d] = match?.traffic_volume || 0;
            }
            return point;
        });
    }, [hasData, charts, domainNames]);

    // Apply time range filter
    const chartData = useMemo(() => {
        return filterByTimeRange(allChartData, timeRange);
    }, [allChartData, timeRange]);

    // ── SVG chart rendering with domain visibility & tooltips ──────
    const chartContainerRef = useRef<HTMLDivElement>(null);

    const renderTrafficChart = () => {
        if (!chartData.length || !domainNames.length) return null;

        const W = 960, H = 260, PAD_L = 60, PAD_R = 20, PAD_T = 20, PAD_B = 30;
        const chartW = W - PAD_L - PAD_R;
        const chartH = H - PAD_T - PAD_B;

        // Only compute max from visible domains
        const activeDomains = domainNames.filter(d => visibleDomains.has(d));
        let maxVal = 0;
        for (const pt of chartData) {
            for (const d of activeDomains) {
                if (pt[d] > maxVal) maxVal = pt[d];
            }
        }
        if (maxVal === 0) maxVal = 100;

        const xStep = chartW / Math.max(chartData.length - 1, 1);
        const getY = (val: number) => PAD_T + chartH - (val / maxVal) * chartH;

        return (
            <svg
                className={styles.chartSvg}
                viewBox={`0 0 ${W} ${H + 20}`}
                style={{ width: '100%', height: 'auto' }}
            >
                {/* Grid lines */}
                {[0, 0.25, 0.5, 0.75, 1].map((pct, i) => {
                    const y = PAD_T + chartH * (1 - pct);
                    return (
                        <g key={i}>
                            <line x1={PAD_L} y1={y} x2={W - PAD_R} y2={y} stroke="#e8eaed" strokeWidth="1" strokeDasharray="4,4" />
                            <text x={PAD_L - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#9ca3af">
                                {fmt(Math.round(maxVal * pct))}
                            </text>
                        </g>
                    );
                })}

                {/* X-axis labels */}
                {chartData.map((pt, i) => {
                    if (chartData.length > 24 && i % 3 !== 0) return null;
                    return (
                        <text key={i} x={PAD_L + i * xStep} y={H + 10} textAnchor="middle" fontSize="10" fill="#9ca3af">
                            {pt.date}
                        </text>
                    );
                })}

                {/* Lines per VISIBLE domain */}
                {activeDomains.map((d, _di) => {
                    const di = domainNames.indexOf(d);
                    const points = chartData.map((pt, i) =>
                        `${PAD_L + i * xStep},${getY(pt[d] || 0)}`
                    ).join(' ');
                    const fillPoints = `${PAD_L},${PAD_T + chartH} ${points} ${PAD_L + (chartData.length - 1) * xStep},${PAD_T + chartH}`;
                    const color = DOMAIN_COLORS[di % DOMAIN_COLORS.length];
                    return (
                        <g key={d}>
                            <polygon points={fillPoints} style={{ fill: `${color}10` }} />
                            <polyline fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" points={points} />
                        </g>
                    );
                })}

                {/* Invisible hover rects for each data point */}
                {chartData.map((pt, i) => {
                    const x = PAD_L + i * xStep;
                    const values: Record<string, number> = {};
                    for (const d of activeDomains) {
                        values[d] = pt[d] || 0;
                    }
                    return (
                        <rect
                            key={`hover-${i}`}
                            x={x - xStep / 2}
                            y={PAD_T}
                            width={xStep}
                            height={chartH}
                            fill="transparent"
                            onMouseEnter={() => {
                                // compute tooltip position relative to container
                                const containerRect = chartContainerRef.current?.getBoundingClientRect();
                                const svgEl = chartContainerRef.current?.querySelector('svg');
                                if (containerRect && svgEl) {
                                    const svgRect = svgEl.getBoundingClientRect();
                                    const scaleX = svgRect.width / W;
                                    const scaleY = svgRect.height / (H + 20);
                                    const tooltipX = (x) * scaleX;
                                    const tooltipY = PAD_T * scaleY;
                                    handlePointEnter(tooltipX, tooltipY, pt.date, values);
                                }
                            }}
                            onMouseLeave={handlePointLeave}
                        />
                    );
                })}

                {/* Hover vertical line */}
                {hoveredPoint && (() => {
                    const idx = chartData.findIndex(pt => pt.date === hoveredPoint.date);
                    if (idx === -1) return null;
                    const x = PAD_L + idx * xStep;
                    return <line x1={x} y1={PAD_T} x2={x} y2={PAD_T + chartH} stroke="#9ca3af" strokeWidth="1" strokeDasharray="3,3" />;
                })()}

                {/* Hover dots */}
                {hoveredPoint && (() => {
                    const idx = chartData.findIndex(pt => pt.date === hoveredPoint.date);
                    if (idx === -1) return null;
                    const x = PAD_L + idx * xStep;
                    return activeDomains.map(d => {
                        const di = domainNames.indexOf(d);
                        const val = chartData[idx]?.[d] || 0;
                        const y = getY(val);
                        const color = DOMAIN_COLORS[di % DOMAIN_COLORS.length];
                        return <circle key={`dot-${d}`} cx={x} cy={y} r={4} fill={color} stroke="#fff" strokeWidth={2} />;
                    });
                })()}
            </svg>
        );
    };

    // ── Initial form ────────────────────────────────────────────────
    const renderInitialForm = () => {
        return (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 20px' }}>
                <div style={{ background: '#fff', borderRadius: 16, padding: '48px 52px 44px', width: '100%', maxWidth: 860, boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
                    <h1 style={{ fontSize: 32, fontWeight: 800, color: '#111827', textAlign: 'center', marginBottom: 10, letterSpacing: -0.5 }}>Comparación de dominios</h1>
                    <p style={{ fontSize: 15, color: '#6b7280', textAlign: 'center', marginBottom: 34, fontWeight: 400, lineHeight: 1.5 }}>Compara las métricas SEO de tu dominio con las de tus competidores para encontrar oportunidades.</p>

                    {formRows.map((row, i) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, border: '1.5px solid #d1d5db', borderRadius: 8, padding: '0 12px', height: 46, background: '#fff' }}>
                                {row.isOwn ? (
                                    <span style={{ background: '#dbeafe', color: '#2563eb', fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 20, whiteSpace: 'nowrap', flexShrink: 0 }}>Tú</span>
                                ) : (
                                    <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#d1d5db', flexShrink: 0 }} />
                                )}
                                <input
                                    type="text" value={row.domain} onChange={(e) => updateFormDomain(i, e.target.value)}
                                    placeholder={row.isOwn ? '' : 'Añade un dominio'} spellCheck={false}
                                    style={{ border: 'none', outline: 'none', fontSize: 14, color: '#1a1a1a', flex: 1, background: 'transparent', fontFamily: 'inherit' }}
                                />
                                {row.domain && (
                                    <button onClick={() => row.isOwn ? updateFormDomain(i, '') : removeFormRow(i)}
                                        style={{ color: '#9ca3af', cursor: 'pointer', fontSize: 13, padding: 2, background: 'none', border: 'none', lineHeight: 1 }}>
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
                                {isComparing ? 'Comparando...' : 'Comparar'}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div id="domain-comparison-page" className={styles.page}>
            {isComparing && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: '20px 0', color: '#6b7280' }}>
                    <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} />
                    <span style={{ fontSize: 14 }}>Comparando dominios...</span>
                </div>
            )}
            {compError && (
                <div style={{ margin: '16px 28px', padding: '12px 16px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, color: '#b91c1c', fontSize: 13 }}>
                    ⚠️ {compError}
                </div>
            )}

            <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>

            {/* Show initial form only when there's no data */}
            {!hasData && !isComparing && !compError && renderInitialForm()}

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
                                <button onClick={handleInlineCompare} disabled={isComparing}
                                    style={{ background: '#0fb9a0', color: '#fff', border: 'none', borderRadius: 6, padding: '0 18px', height: 36, fontSize: 13, fontWeight: 600, cursor: isComparing ? 'wait' : 'pointer', fontFamily: 'inherit', flexShrink: 0 }}>
                                    {isComparing ? 'Comparando...' : 'Comparar'}
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Header */}
                    <div className={styles.pageHeader}>
                        <div className={styles.breadcrumb}>
                            <div className={styles.bcLeft}>
                                <a href="/domain-analytics" style={{ textDecoration: 'none', color: 'inherit' }}>Inicio</a><span className={styles.sep}>›</span>
                                <span style={{ textDecoration: 'none', color: 'inherit' }}>SEO</span><span className={styles.sep}>›</span>
                                <span style={{ textDecoration: 'none', color: 'inherit' }}>Visión general de dominio</span><span className={styles.sep}>›</span>
                                <span className={styles.cur}>Comparación de dominios</span>
                            </div>
                        </div>
                        <div className={styles.titleRow}>
                            <h1>Comparación de dominios: <span className={styles.domainName}>{domainNames[0]}</span> <ExternalLink className={styles.extLink} size={14} /></h1>
                        </div>
                    </div>

                    {/* Comparison Table */}
                    <div className={styles.cmpTableWrap}>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
                            <button onClick={() => {
                                const headers = ['Métrica', ...domainNames];
                                const data = comparisonRows.map(row => {
                                    const values = domainNames.map(d => (matrix[row.key] || {})[d] || 0);
                                    return [row.label, ...values];
                                });
                                exportToExcel(`comparacion_dominios`, headers, data);
                            }} style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#fff', border: '1px solid #d1d5db', borderRadius: 4, padding: '4px 10px', fontSize: 13, cursor: 'pointer', fontWeight: 600, color: '#374151', fontFamily: 'inherit' }}>
                                <Download size={14} /> Exportar
                            </button>
                        </div>
                        <table className={styles.cmpTable}>
                            <thead>
                                <tr>
                                    <th>Métrica</th>
                                    {domainNames.map((d, i) => (
                                        <th key={d} style={{ textAlign: 'right' }}>
                                            <div className={styles.domainCell} style={{ justifyContent: 'flex-end' }}>
                                                <span className={styles.dot} style={{ background: DOMAIN_COLORS[i], width: 8, height: 8 }} />
                                                <span>{d.length > 20 ? d.substring(0, 17) + '...' : d}</span>
                                            </div>
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {comparisonRows.map(row => {
                                    const values = domainNames.map(d => (matrix[row.key] || {})[d] || 0);
                                    const maxIdx = values.indexOf(Math.max(...values));
                                    return (
                                        <tr key={row.key}>
                                            <td style={{ fontWeight: 500, color: '#374151' }}>{row.label}</td>
                                            {values.map((val, vi) => (
                                                <td key={vi} className={styles.numCell} style={vi === maxIdx ? { background: '#f0fdf4' } : {}}>
                                                    <span className={vi === maxIdx ? styles.highlightGreen : ''}>
                                                        {fmt(val)}
                                                    </span>
                                                </td>
                                            ))}
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    {/* Stats Cards Row */}
                    <div className={styles.statsCards}>
                        {/* Traffic Share */}
                        <div className={styles.statCard}>
                            <div className={styles.statCardTitle}>Cuota de tráfico</div>
                            <div className={styles.donutWrap}>
                                <svg className={styles.donutSvg} width="90" height="90" viewBox="0 0 90 90">
                                    <circle cx="45" cy="45" r="32" fill="none" stroke="#e8eaed" strokeWidth="14" />
                                    {(() => {
                                        const shares = domainNames.map(d => charts.traffic_share?.[d] || 0);
                                        let offset = 0;
                                        const circumference = 2 * Math.PI * 32;
                                        return shares.map((pct, i) => {
                                            const dash = (pct / 100) * circumference;
                                            const el = (
                                                <circle key={i} cx="45" cy="45" r="32" fill="none"
                                                    stroke={DOMAIN_COLORS[i]} strokeWidth="14"
                                                    strokeDasharray={`${dash} ${circumference - dash}`}
                                                    strokeDashoffset={-offset}
                                                    transform="rotate(-90 45 45)" />
                                            );
                                            offset += dash;
                                            return el;
                                        });
                                    })()}
                                </svg>
                                <div className={styles.donutLegend}>
                                    {domainNames.map((d, i) => (
                                        <div key={d} className={styles.donutLegendItem}>
                                            <span className={styles.dotLg} style={{ background: DOMAIN_COLORS[i] }} />
                                            <span>{d.length > 18 ? d.substring(0, 15) + '...' : d}</span>
                                            <span className={styles.pct}>{Math.round(charts.traffic_share?.[d] || 0)} %</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Branded / Non-branded */}
                        <div className={styles.statCard}>
                            <div className={styles.statCardTitle}>Sin marca / De marca</div>
                            <div className={styles.brandRows}>
                                {domainNames.map((d) => {
                                    const bvn = charts.branded_vs_non_branded?.[d] || { branded: 0, non_branded: 100 };
                                    return (
                                        <div key={d} className={styles.brandRow}>
                                            <div className={styles.brandRowHeader}>
                                                <span className={styles.dname}>{d.length > 16 ? d.substring(0, 13) + '...' : d}</span>
                                                <div className={styles.brandRowPcts}>
                                                    <span>{Math.round(bvn.non_branded)} %</span>
                                                    <span style={{ color: '#9ca3af', fontWeight: 400 }}>{Math.round(bvn.branded)} %</span>
                                                </div>
                                            </div>
                                            <div className={styles.brandBarTrack}>
                                                <div className={styles.brandBarBlue} style={{ width: `${bvn.non_branded}%` }} />
                                                <div className={styles.brandBarLight} style={{ width: `${bvn.branded}%` }} />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Organic traffic distribution */}
                        <div className={styles.statCard}>
                            <div className={styles.statCardTitle}>Distribución de tráfico</div>
                            <div className={styles.paidRows}>
                                {domainNames.map((d, i) => {
                                    const traffic = (matrix.organic_traffic || {})[d] || 0;
                                    const totalTraffic = domainNames.reduce((s, dd) => s + ((matrix.organic_traffic || {})[dd] || 0), 0) || 1;
                                    const pct = Math.round((traffic / totalTraffic) * 100);
                                    return (
                                        <div key={d} className={styles.paidRow}>
                                            <div className={styles.paidRowHeader}>
                                                <span style={{ fontSize: 12, fontWeight: 500, color: '#374151' }}>{d.length > 16 ? d.substring(0, 13) + '...' : d}</span>
                                                <div style={{ display: 'flex', gap: 8, fontSize: 12, fontWeight: 600 }}>
                                                    <span>{fmt(traffic)}</span>
                                                    <span style={{ color: '#92400e' }}>{pct} %</span>
                                                </div>
                                            </div>
                                            <div className={styles.paidBarTrack}>
                                                <div className={styles.paidBarGold} style={{ width: `${pct}%`, background: DOMAIN_COLORS[i] }} />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    {/* Chart Section */}
                    <div className={styles.chartSection}>
                        <div className={styles.chartTopBar}>
                            <div className={styles.chartTabs}>
                                <div className={`${styles.chartTab} ${styles.active}`}>Orgánico</div>
                            </div>
                            {/* Time range filters */}
                            <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                                {TIME_RANGES.map(range => (
                                    <button
                                        key={range}
                                        onClick={() => setTimeRange(range)}
                                        style={{
                                            padding: '4px 12px',
                                            fontSize: 12,
                                            fontWeight: timeRange === range ? 600 : 400,
                                            color: timeRange === range ? '#fff' : '#6b7280',
                                            background: timeRange === range ? '#3b82f6' : 'transparent',
                                            border: timeRange === range ? 'none' : '1px solid #e5e7eb',
                                            borderRadius: 4,
                                            cursor: 'pointer',
                                            fontFamily: 'inherit',
                                            transition: 'all 0.15s ease',
                                        }}
                                    >
                                        {range}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Legend with checkboxes */}
                        <div className={styles.chartLegendRow}>
                            {domainNames.map((d, i) => {
                                const isVisible = visibleDomains.has(d);
                                return (
                                    <div
                                        key={d}
                                        className={styles.chartLegendItem}
                                        onClick={() => toggleDomainVisibility(d)}
                                        style={{ cursor: 'pointer', opacity: isVisible ? 1 : 0.4, userSelect: 'none', transition: 'opacity 0.2s ease' }}
                                    >
                                        <span
                                            className={styles.cbCheck}
                                            style={{
                                                background: isVisible ? DOMAIN_COLORS[i] : '#d1d5db',
                                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                width: 16, height: 16, borderRadius: 3,
                                                transition: 'background 0.15s ease',
                                            }}
                                        >
                                            {isVisible && <Check size={10} color="#fff" />}
                                        </span>
                                        <span style={{ fontSize: 12, color: isVisible ? '#374151' : '#9ca3af' }}>{d}</span>
                                    </div>
                                );
                            })}
                        </div>

                        <div className={styles.chartTitle}>Organic Traffic</div>
                        <div className={styles.chartContainer} ref={chartContainerRef} style={{ position: 'relative' }}>
                            {renderTrafficChart()}

                            {/* Persistent Tooltip */}
                            {hoveredPoint && (
                                <PersistentTooltip
                                    onMouseEnter={handleTooltipEnter}
                                    onMouseLeave={handleTooltipLeave}
                                    style={{
                                        left: hoveredPoint.x + 12,
                                        top: hoveredPoint.y,
                                    }}
                                >
                                    <div style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', marginBottom: 6 }}>
                                        {hoveredPoint.date}
                                    </div>
                                    {Object.entries(hoveredPoint.values).map(([domain, value]) => {
                                        const di = domainNames.indexOf(domain);
                                        const color = DOMAIN_COLORS[di % DOMAIN_COLORS.length];
                                        return (
                                            <div key={domain} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                                                <span style={{ width: 8, height: 8, borderRadius: '50%', background: color, flexShrink: 0 }} />
                                                <span style={{ fontSize: 12, color: '#374151', flex: 1 }}>
                                                    {domain.length > 20 ? domain.substring(0, 17) + '...' : domain}
                                                </span>
                                                <span style={{ fontSize: 12, fontWeight: 600, color: '#111827' }}>{fmt(value)}</span>
                                            </div>
                                        );
                                    })}
                                </PersistentTooltip>
                            )}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default Component;
