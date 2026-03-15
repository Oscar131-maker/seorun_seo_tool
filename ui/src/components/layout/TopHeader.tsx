import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Search, Calendar, ChevronDown, Globe, Languages, Clock } from 'lucide-react';
import { databases, languages } from '../../config/navigation';
import { useSearch } from '../../context/SearchContext';
import { useDomain } from '../../context/DomainContext';
import { fetchSearchHistory, fetchDomainHistory } from '../../services/api';

interface TopHeaderProps {
    initialKeyword?: string;
}

/* ── Map db/lang codes to the Spanish names the backend expects ─── */
const DB_CODE_TO_PAIS: Record<string, string> = {
    es: 'España', mx: 'México', ar: 'Argentina', co: 'Colombia',
    cl: 'Chile', pe: 'Perú', ec: 'Ecuador', ve: 'Venezuela',
    gt: 'Guatemala', cu: 'Cuba', bo: 'Bolivia', hn: 'Honduras',
    py: 'Paraguay', sv: 'El Salvador', ni: 'Nicaragua', cr: 'Costa Rica',
    pa: 'Panamá', uy: 'Uruguay', pr: 'Puerto Rico', do: 'República Dominicana',
    us: 'Estados Unidos', gb: 'Reino Unido', ca: 'Canadá', au: 'Australia',
    in: 'India', nz: 'Nueva Zelanda', ie: 'Irlanda', za: 'Sudáfrica',
    sg: 'Singapur', ph: 'Filipinas', ng: 'Nigeria', ke: 'Kenia',
    gh: 'Ghana', pk: 'Pakistán', jm: 'Jamaica', tt: 'Trinidad y Tobago',
    my: 'Malasia', hk: 'Hong Kong',
    fr: 'Francia', be: 'Bélgica', ch: 'Suiza', lu: 'Luxemburgo',
    sn: 'Senegal', ci: 'Costa de Marfil', cm: 'Camerún', mg: 'Madagascar',
    it: 'Italia', sm: 'San Marino', va: 'Ciudad del Vaticano', mt: 'Malta',
    br: 'Brasil', pt: 'Portugal', ao: 'Angola', mz: 'Mozambique',
    de: 'Alemania', at: 'Austria', nl: 'Países Bajos', se: 'Suecia',
    no: 'Noruega', dk: 'Dinamarca', fi: 'Finlandia', pl: 'Polonia',
    cz: 'República Checa', ro: 'Rumanía', hu: 'Hungría', gr: 'Grecia',
    bg: 'Bulgaria', hr: 'Croacia', sk: 'Eslovaquia', si: 'Eslovenia',
    lt: 'Lituania', lv: 'Letonia', ee: 'Estonia', rs: 'Serbia', ua: 'Ucrania',
};

const LANG_CODE_TO_IDIOMA: Record<string, string> = {
    es: 'Español', en: 'Inglés', pt: 'Portugués', fr: 'Francés',
    de: 'Alemán', it: 'Italiano', nl: 'Neerlandés', sv: 'Sueco',
    no: 'Noruego', da: 'Danés', fi: 'Finés', pl: 'Polaco',
    cs: 'Checo', ro: 'Rumano', hu: 'Húngaro', el: 'Griego',
    bg: 'Búlgaro', hr: 'Croata', sk: 'Eslovaco', sl: 'Esloveno',
    lt: 'Lituano', lv: 'Letón', et: 'Estonio', uk: 'Ucraniano', sr: 'Serbio',
};

// Reverse: from URL param back to code
const PAIS_TO_DB_CODE: Record<string, string> = {};
for (const [code, name] of Object.entries(DB_CODE_TO_PAIS)) PAIS_TO_DB_CODE[name] = code;
const IDIOMA_TO_LANG_CODE: Record<string, string> = {};
for (const [code, name] of Object.entries(LANG_CODE_TO_IDIOMA)) IDIOMA_TO_LANG_CODE[name] = code;

/* ── Format date ───────────────────────────────────────────────── */
function formatDateES(date: Date): string {
    const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
    return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

interface HistoryItem {
    id: number;
    created_at: string;
    // Keyword properties
    keyword?: string;
    country_name?: string;
    language_name?: string;
    volume?: number;
    // Domain properties
    domain?: string;
    location_name?: string;
}

const TopHeader: React.FC<TopHeaderProps> = ({ initialKeyword = '' }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const [searchParams] = useSearchParams();
    const { performSearch, searchState, setData } = useSearch();
    const { analyzeDomain, currentDomain } = useDomain();
    const [keyword, setKeyword] = useState(initialKeyword);

    const isDomainContext = /^\/(domain-|organic-|main-pages|keyword-gap-analysis)/.test(location.pathname);

    // ── Sync selectors with URL params & search state ─────────────────
    const urlCountry = searchParams.get('country') || '';
    const urlLang = searchParams.get('lang') || '';

    const initialDb = useMemo(() => {
        const code = PAIS_TO_DB_CODE[urlCountry] || PAIS_TO_DB_CODE[searchState.country] || 'es';
        return databases.find(d => d.code === code) || databases.find(d => d.code === 'es')!;
    }, [urlCountry, searchState.country]);

    const initialLang = useMemo(() => {
        const code = IDIOMA_TO_LANG_CODE[urlLang] || IDIOMA_TO_LANG_CODE[searchState.language] || 'es';
        return languages.find(l => l.code === code) || languages.find(l => l.code === 'es')!;
    }, [urlLang, searchState.language]);

    const [selectedDb, setSelectedDb] = useState(initialDb);
    const [selectedLang, setSelectedLang] = useState(initialLang);
    const [showDbDropdown, setShowDbDropdown] = useState(false);
    const [showLangDropdown, setShowLangDropdown] = useState(false);
    const [dbSearch, setDbSearch] = useState('');
    const [langSearch, setLangSearch] = useState('');

    // ── Search history state ──────────────────────────────────────────
    const [showHistory, setShowHistory] = useState(false);
    const [historyItems, setHistoryItems] = useState<HistoryItem[]>([]);
    const [historyLoaded, setHistoryLoaded] = useState(false);
    const searchBarRef = useRef<HTMLDivElement>(null);

    // Keep selectors in sync when URL changes
    useEffect(() => { setSelectedDb(initialDb); }, [initialDb]);
    useEffect(() => { setSelectedLang(initialLang); }, [initialLang]);

    // Sync keyword with search state
    useEffect(() => {
        if (isDomainContext) {
            if (currentDomain && currentDomain !== keyword) setKeyword(currentDomain);
        } else {
            if (searchState.lastKeyword && searchState.lastKeyword !== keyword) {
                setKeyword(searchState.lastKeyword);
            }
        }
    }, [searchState.lastKeyword, currentDomain, isDomainContext]);

    const dbRef = useRef<HTMLDivElement>(null);
    const langRef = useRef<HTMLDivElement>(null);

    // Close dropdowns on outside click
    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (dbRef.current && !dbRef.current.contains(e.target as Node)) setShowDbDropdown(false);
            if (langRef.current && !langRef.current.contains(e.target as Node)) setShowLangDropdown(false);
            if (searchBarRef.current && !searchBarRef.current.contains(e.target as Node)) setShowHistory(false);
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    // Load history when dropdown opens — always refresh for latest data
    const openHistory = async () => {
        setShowHistory(true);
        setShowDbDropdown(false);
        setShowLangDropdown(false);
        try {
            const items = isDomainContext ? await fetchDomainHistory(15) : await fetchSearchHistory(15);
            setHistoryItems(items);
            setHistoryLoaded(true);
        } catch {
            // silently fail
        }
    };

    const selectHistoryItem = (item: HistoryItem) => {
        setShowHistory(false);
        if (isDomainContext && item.domain) {
            setKeyword(item.domain);
            analyzeDomain(item.domain, item.location_name || 'México');
        } else if (item.keyword) {
            setKeyword(item.keyword);
            setData(null);
            performSearch(item.keyword, item.country_name || 'México', item.language_name || 'Español');
            navigate(
                `/keyword-overview/results?q=${encodeURIComponent(item.keyword)}&country=${encodeURIComponent(item.country_name || 'México')}&lang=${encodeURIComponent(item.language_name || 'Español')}&searchId=${item.id}`
            );
        }
    };

    const handleSearch = () => {
        if (keyword.trim()) {
            setShowHistory(false);
            const countryName = DB_CODE_TO_PAIS[selectedDb.code] || selectedDb.name;
            
            if (isDomainContext) {
                analyzeDomain(keyword.trim(), countryName);
            } else {
                const langName = LANG_CODE_TO_IDIOMA[selectedLang.code] || selectedLang.name;
                setData(null);
                performSearch(keyword.trim(), countryName, langName);
                // Invalidate history cache
                setHistoryLoaded(false);
                navigate(
                    `/keyword-overview/results?q=${encodeURIComponent(keyword.trim())}&country=${encodeURIComponent(countryName)}&lang=${encodeURIComponent(langName)}`
                );
            }
        }
    };

    // Filtered lists
    const filteredDbs = databases.filter(db =>
        db.name.toLowerCase().includes(dbSearch.toLowerCase()) ||
        db.code.toLowerCase().includes(dbSearch.toLowerCase())
    );

    const filteredLangs = languages.filter(l =>
        l.name.toLowerCase().includes(langSearch.toLowerCase()) ||
        l.nativeName.toLowerCase().includes(langSearch.toLowerCase())
    );

    // Group databases by region
    const dbByRegion = filteredDbs.reduce<Record<string, typeof databases>>((acc, db) => {
        const region = db.region;
        if (!acc[region]) acc[region] = [];
        acc[region].push(db);
        return acc;
    }, {});

    // Date
    const displayDate = useMemo(() => formatDateES(new Date()), [searchState.data]);

    const filteredHistory = useMemo(() => {
        if (!keyword.trim()) return historyItems;
        const q = keyword.trim().toLowerCase();
        return historyItems.filter(h => {
             const val = isDomainContext ? h.domain : h.keyword;
             return val?.toLowerCase().includes(q);
        });
    }, [keyword, historyItems, isDomainContext]);

    const dropdownStyle: React.CSSProperties = {
        position: 'absolute',
        top: '100%',
        right: 0,
        marginTop: 4,
        backgroundColor: 'var(--white)',
        border: '1px solid var(--neutral-200)',
        borderRadius: 'var(--radius-md)',
        boxShadow: 'var(--shadow-lg)',
        zIndex: 'var(--z-dropdown)' as unknown as number,
        maxHeight: 320,
        overflowY: 'auto',
    };

    const selectorBtnStyle: React.CSSProperties = {
        display: 'flex',
        alignItems: 'center',
        gap: 5,
        padding: '5px 10px',
        border: '1px solid var(--neutral-300)',
        borderRadius: 'var(--radius-sm)',
        fontSize: 12,
        color: 'var(--neutral-700)',
        backgroundColor: 'var(--white)',
        whiteSpace: 'nowrap',
        cursor: 'pointer',
    };

    const searchInputStyle: React.CSSProperties = {
        width: '100%',
        border: 'none',
        borderBottom: '1px solid var(--neutral-200)',
        outline: 'none',
        padding: '8px 10px',
        fontSize: 12,
        color: 'var(--neutral-800)',
        position: 'sticky',
        top: 0,
        background: 'var(--white)',
        zIndex: 1,
    };

    const isComparisonOrGap = /^\/(domain-comparison|keyword-gap-analysis)/.test(location.pathname);

    if (isComparisonOrGap) {
        return null; // El usuario pidió que no aparezca el top-bar aquí.
    }

    return (
        <header
            id="top-header" className="top-header"
            style={{
                height: 'var(--header-height)',
                display: 'flex',
                alignItems: 'center',
                padding: '0 16px',
                gap: 8,
                backgroundColor: 'var(--white)',
                borderBottom: '1px solid var(--neutral-200)',
                flexShrink: 0,
                zIndex: 'var(--z-sticky)' as unknown as number,
            }}
        >
            {/* Search input with history dropdown */}
            <div
                ref={searchBarRef}
                id="hdr-search-bar" className="hdr-search-bar"
                style={{
                    flex: 1,
                    maxWidth: 560,
                    position: 'relative',
                }}
            >
                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 0,
                        border: showHistory ? '2px solid var(--primary-400)' : '1px solid var(--neutral-300)',
                        borderRadius: 'var(--radius-md)',
                        overflow: 'hidden',
                        height: 34,
                        backgroundColor: 'var(--neutral-50)',
                        transition: 'border-color 0.15s',
                    }}
                >
                    <input
                        id="hdr-search-input" className="hdr-search-input"
                        type="text"
                        placeholder={isDomainContext ? "Ingresa un dominio" : "Introduce tu tarea, sitio web o palabra clave"}
                        value={keyword}
                        onChange={e => setKeyword(e.target.value)}
                        onFocus={!isDomainContext ? openHistory : undefined}
                        onKeyDown={e => e.key === 'Enter' && handleSearch()}
                        style={{
                            flex: 1,
                            border: 'none',
                            outline: 'none',
                            padding: '0 12px',
                            fontSize: 13,
                            backgroundColor: 'transparent',
                            color: 'var(--neutral-900)',
                        }}
                    />
                    <button
                        id="hdr-search-btn" className="hdr-search-btn"
                        onClick={handleSearch}
                        style={{
                            width: 36,
                            height: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            background: 'var(--primary-600)',
                            color: 'white',
                            borderRadius: 0,
                            flexShrink: 0,
                        }}
                    >
                        <Search size={16} />
                    </button>
                </div>

                {/* ─── History dropdown ──── */}
                {showHistory && (
                    <div
                        id="hdr-history-dropdown"
                        style={{
                            position: 'absolute',
                            top: '100%',
                            left: 0,
                            right: 0,
                            marginTop: 4,
                            backgroundColor: 'var(--white)',
                            border: '1px solid var(--neutral-200)',
                            borderRadius: 'var(--radius-md)',
                            boxShadow: '0 8px 24px rgba(0,0,0,0.1)',
                            zIndex: 200,
                            maxHeight: 340,
                            overflowY: 'auto',
                        }}
                    >
                        {filteredHistory.length === 0 && historyLoaded && (
                            <div style={{ padding: '16px', fontSize: 13, color: 'var(--neutral-400)', textAlign: 'center' }}>
                                No hay búsquedas recientes
                            </div>
                        )}
                        {!historyLoaded && (
                            <div style={{ padding: '16px', fontSize: 13, color: 'var(--neutral-400)', textAlign: 'center' }}>
                                Cargando historial...
                            </div>
                        )}
                        {filteredHistory.map(item => {
                            const title = isDomainContext ? item.domain : item.keyword;
                            const subtitle = isDomainContext ? item.location_name : `${item.country_name} · ${item.language_name}`;
                            if (!title) return null;
                            return (
                                <button
                                    key={`${item.id}-${title}`}
                                    onClick={() => selectHistoryItem(item)}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 10,
                                        padding: '10px 14px',
                                        width: '100%',
                                        fontSize: 13,
                                        color: 'var(--neutral-800)',
                                        backgroundColor: 'transparent',
                                        textAlign: 'left',
                                        transition: 'background 0.1s',
                                        borderBottom: '1px solid var(--neutral-50)',
                                    }}
                                    onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'var(--neutral-50)'; }}
                                    onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                                >
                                    <Clock size={14} style={{ color: 'var(--neutral-400)', flexShrink: 0 }} />
                                    <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                        {title}
                                    </span>
                                    <span style={{ fontSize: 11, color: 'var(--neutral-400)', whiteSpace: 'nowrap', flexShrink: 0 }}>
                                        {subtitle}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* ─── Country / Database selector ──── */}
            <div id="hdr-db-wrap" className="hdr-db-wrap" style={{ position: 'relative' }} ref={dbRef}>
                <button
                    id="hdr-db-btn" className="hdr-db-btn"
                    onClick={() => {
                        setShowDbDropdown(!showDbDropdown);
                        setShowLangDropdown(false);
                        setShowHistory(false);
                        setDbSearch('');
                    }}
                    style={selectorBtnStyle}
                >
                    <Globe size={13} style={{ color: 'var(--neutral-400)' }} />
                    <span>{selectedDb.flagEmoji}</span>
                    <span>{selectedDb.name}</span>
                    <ChevronDown size={11} />
                </button>
                {showDbDropdown && (
                    <div style={{ ...dropdownStyle, width: 240 }}>
                        <input
                            type="text"
                            placeholder="Buscar país..."
                            value={dbSearch}
                            onChange={e => setDbSearch(e.target.value)}
                            style={searchInputStyle}
                            autoFocus
                        />
                        {Object.entries(dbByRegion).map(([region, dbs]) => (
                            <div key={region}>
                                <div
                                    style={{
                                        padding: '6px 12px 4px',
                                        fontSize: 10,
                                        fontWeight: 700,
                                        textTransform: 'uppercase',
                                        letterSpacing: '0.6px',
                                        color: 'var(--neutral-400)',
                                        background: 'var(--neutral-50)',
                                        position: 'sticky',
                                        top: 33,
                                    }}
                                >
                                    {region}
                                </div>
                                {dbs.map(db => (
                                    <button
                                        key={db.code}
                                        onClick={() => {
                                            setSelectedDb(db);
                                            setShowDbDropdown(false);
                                        }}
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 8,
                                            padding: '7px 12px',
                                            width: '100%',
                                            fontSize: 13,
                                            color: selectedDb.code === db.code ? 'var(--primary-600)' : 'var(--neutral-800)',
                                            backgroundColor: selectedDb.code === db.code ? 'var(--primary-100)' : 'transparent',
                                            textAlign: 'left',
                                        }}
                                        onMouseEnter={e => {
                                            if (selectedDb.code !== db.code) e.currentTarget.style.backgroundColor = 'var(--neutral-50)';
                                        }}
                                        onMouseLeave={e => {
                                            if (selectedDb.code !== db.code) e.currentTarget.style.backgroundColor = 'transparent';
                                        }}
                                    >
                                        <span>{db.flagEmoji}</span>
                                        <span style={{ flex: 1 }}>{db.name}</span>
                                        {selectedDb.code === db.code && (
                                            <span style={{ color: 'var(--primary-600)', fontSize: 14 }}>✓</span>
                                        )}
                                    </button>
                                ))}
                            </div>
                        ))}
                        {filteredDbs.length === 0 && (
                            <div style={{ padding: '12px', fontSize: 12, color: 'var(--neutral-400)', textAlign: 'center' }}>
                                No se encontraron países
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* ─── Language selector ──── */}
            {!isDomainContext && (
                <div id="hdr-lang-wrap" className="hdr-lang-wrap" style={{ position: 'relative' }} ref={langRef}>
                    <button
                        id="hdr-lang-btn" className="hdr-lang-btn"
                        onClick={() => {
                            setShowLangDropdown(!showLangDropdown);
                            setShowDbDropdown(false);
                            setShowHistory(false);
                            setLangSearch('');
                        }}
                        style={selectorBtnStyle}
                    >
                        <Languages size={13} style={{ color: 'var(--neutral-400)' }} />
                        <span>{selectedLang.name}</span>
                        <ChevronDown size={11} />
                    </button>
                    {showLangDropdown && (
                        <div style={{ ...dropdownStyle, width: 220 }}>
                            <input
                                type="text"
                                placeholder="Buscar idioma..."
                                value={langSearch}
                                onChange={e => setLangSearch(e.target.value)}
                                style={searchInputStyle}
                                autoFocus
                            />
                            {filteredLangs.map(lang => (
                                <button
                                    key={lang.code}
                                    onClick={() => {
                                        setSelectedLang(lang);
                                        setShowLangDropdown(false);
                                    }}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 8,
                                        padding: '7px 12px',
                                        width: '100%',
                                        fontSize: 13,
                                        color: selectedLang.code === lang.code ? 'var(--primary-600)' : 'var(--neutral-800)',
                                        backgroundColor: selectedLang.code === lang.code ? 'var(--primary-100)' : 'transparent',
                                        textAlign: 'left',
                                    }}
                                    onMouseEnter={e => {
                                        if (selectedLang.code !== lang.code) e.currentTarget.style.backgroundColor = 'var(--neutral-50)';
                                    }}
                                    onMouseLeave={e => {
                                        if (selectedLang.code !== lang.code) e.currentTarget.style.backgroundColor = 'transparent';
                                    }}
                                >
                                    <span style={{ flex: 1 }}>{lang.name}</span>
                                    <span style={{ fontSize: 11, color: 'var(--neutral-400)' }}>{lang.nativeName}</span>
                                    {selectedLang.code === lang.code && (
                                        <span style={{ color: 'var(--primary-600)', fontSize: 14 }}>✓</span>
                                    )}
                                </button>
                            ))}
                            {filteredLangs.length === 0 && (
                                <div style={{ padding: '12px', fontSize: 12, color: 'var(--neutral-400)', textAlign: 'center' }}>
                                    No se encontraron idiomas
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* Date */}
            <div
                id="hdr-date" className="hdr-date"
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    fontSize: 12,
                    color: 'var(--neutral-500)',
                }}
            >
                <Calendar size={13} />
                <span>{displayDate}</span>
            </div>
        </header>
    );
};

export default TopHeader;
