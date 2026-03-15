
import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
    ChevronDown, Download,
    ArrowUpDown, Filter, X, LayoutGrid, RefreshCw, Loader2,
} from 'lucide-react';
import { IntentBadge, TrendSparkline } from '../components/shared';
import { keywordMagicMock } from '../data/mockData';
import { useSearch } from '../context/SearchContext';
import { refreshKeyword } from '../services/api';
import type { KeywordMagicRow, SemanticGroup, SearchIntent } from '../types/seo';
import { useVirtualizer } from '@tanstack/react-virtual';
import * as XLSX from 'xlsx';
import KeywordOverviewLanding from './KeywordOverviewLanding';

/* ─── Date formatter ─────────────────────────────────────────────── */
function formatDateES(raw: string): string {
    if (!raw || raw === 'N/A') return 'N/A';
    try {
        const d = new Date(raw);
        if (isNaN(d.getTime())) return raw;
        const months = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
            'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
        return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
    } catch {
        return raw;
    }
}

/* ─── helpers ────────────────────────────────────────────────────────── */
const fmt = (n: number): string => {
    if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace('.0', '') + 'M';
    if (n >= 1_000) return (n / 1_000).toFixed(1).replace('.0', '') + 'K';
    return n.toLocaleString('es-ES');
};

function getKDColor(v: number): string {
    if (v <= 14) return '#1DB954';
    if (v <= 29) return '#2EC4B6';
    if (v <= 49) return '#E2B93B';
    if (v <= 69) return '#F97316';
    if (v <= 84) return '#E8451A';
    return '#DC2626';
}

/* ─── QUESTION DETECTION (multilingual) ─────────────────────────────── */
const QUESTION_PREFIXES = [
    // Spanish
    'cómo', 'como', 'qué', 'que', 'por qué', 'por que', 'cuánto', 'cuanto',
    'cuándo', 'cuando', 'dónde', 'donde', 'quién', 'quien', 'cuál', 'cual',
    'para qué', 'para que', 'es posible', 'se puede', 'es rentable',
    // English
    'how', 'what', 'why', 'when', 'where', 'who', 'which', 'can', 'do', 'does',
    'is', 'are', 'should', 'could', 'would', 'will',
    // Portuguese
    'como', 'o que', 'por que', 'quando', 'onde', 'quem', 'qual',
    // French
    'comment', 'pourquoi', 'quand', 'où', 'qui', 'quel', 'quelle', 'est-ce que',
    // Italian
    'come', 'perché', 'quando', 'dove', 'chi', 'quale', 'cosa',
    // German
    'wie', 'was', 'warum', 'wann', 'wo', 'wer', 'welche', 'welcher',
];
const questionRegex = new RegExp(
    '^(' + QUESTION_PREFIXES.map(p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\b',
    'i'
);
const isQuestion = (kw: string): boolean => questionRegex.test(kw.trim());

/* ─── CONCORDANCE MATCHING ──────────────────────────────────────────── */
/**
 * Broad match: keyword contains ALL the words of the search term (in any order).
 * Phrase match: keyword contains the search term as a contiguous phrase.
 * Exact match: keyword IS exactly the search term.
 */
function matchBroad(keyword: string, search: string): boolean {
    const searchWords = search.toLowerCase().split(/\s+/).filter(Boolean);
    const kw = keyword.toLowerCase();
    return searchWords.every(w => new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(kw));
}

function matchPhrase(keyword: string, search: string): boolean {
    const escaped = search.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(escaped).test(keyword.toLowerCase());
}

function matchExact(keyword: string, search: string): boolean {
    return keyword.toLowerCase().trim() === search.toLowerCase().trim();
}

/* ─── INCLUDE/EXCLUDE keyword filtering ─────────────────────────────── */
function parseKeywordFilter(input: string): { exact: string[]; broad: string[] } {
    const exact: string[] = [];
    const broad: string[] = [];
    const parts = input.split(/[,\n]/).map(s => s.trim()).filter(Boolean);
    for (const part of parts) {
        const bracketMatch = part.match(/^\[(.+)\]$/);
        if (bracketMatch) {
            exact.push(bracketMatch[1].toLowerCase().trim());
        } else {
            broad.push(part.toLowerCase().trim());
        }
    }
    return { exact, broad };
}

function matchesInclude(keyword: string, parsed: { exact: string[]; broad: string[] }, mode: 'all' | 'any'): boolean {
    const kw = keyword.toLowerCase();
    const checks: boolean[] = [];
    for (const e of parsed.exact) {
        checks.push(kw === e);
    }
    for (const b of parsed.broad) {
        const words = b.split(/\s+/);
        checks.push(words.every(w => kw.includes(w)));
    }
    if (checks.length === 0) return true;
    return mode === 'all' ? checks.every(Boolean) : checks.some(Boolean);
}

function matchesExclude(keyword: string, parsed: { exact: string[]; broad: string[] }): boolean {
    const kw = keyword.toLowerCase();
    for (const e of parsed.exact) {
        if (kw === e) return true;
    }
    for (const b of parsed.broad) {
        const words = b.split(/\s+/);
        if (words.every(w => kw.includes(w))) return true;
    }
    return false;
}

/* ─── Dynamic Semantic Grouping ─────────────────────────────────────── */
function buildSemanticGroups(allKeywords: KeywordMagicRow[], searchTerm: string): SemanticGroup[] {
    const searchWords = new Set(searchTerm.toLowerCase().split(/\s+/).filter(w => w.length > 2));
    const wordCounts = new Map<string, { count: number; volume: number }>();

    for (const row of allKeywords) {
        const words = row.keyword.toLowerCase().split(/\s+/).filter(w => w.length > 2);
        const seen = new Set<string>();
        for (const word of words) {
            if (searchWords.has(word)) continue; // skip search term words
            if (seen.has(word)) continue;
            seen.add(word);
            const entry = wordCounts.get(word) || { count: 0, volume: 0 };
            entry.count++;
            entry.volume += row.volume;
            wordCounts.set(word, entry);
        }
    }

    return Array.from(wordCounts.entries())
        .filter(([, v]) => v.count >= 2)
        .sort((a, b) => b[1].count - a[1].count)
        .slice(0, 20)
        .map(([name, v]) => ({
            name,
            count: v.count,
            volume: v.volume,
            isVisible: true,
        }));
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
    const panelRef = useRef<HTMLDivElement>(null);
    const [alignRight, setAlignRight] = useState(false);

    // Close on outside click
    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) onClose();
        };
        if (isOpen) document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, [isOpen, onClose]);

    // Detect viewport overflow and flip alignment
    useEffect(() => {
        if (!isOpen || !panelRef.current) return;
        const panel = panelRef.current;
        const rect = panel.getBoundingClientRect();
        const viewportW = window.innerWidth;

        // If panel overflows right edge → align to the right
        if (rect.right > viewportW - 8) {
            setAlignRight(true);
        } else {
            setAlignRight(false);
        }
    }, [isOpen]);

    // Reset alignment when closing
    useEffect(() => {
        if (!isOpen) setAlignRight(false);
    }, [isOpen]);

    return (
        <div ref={ref} className="filter-dd" style={{ position: 'relative' }}>
            <button
                className="filter-dd-btn"
                onClick={onToggle}
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 3,
                    padding: '4px 8px',
                    fontSize: 11,
                    color: isActive ? 'var(--primary-600)' : 'var(--neutral-600)',
                    border: `1px solid ${isActive ? 'var(--primary-400)' : 'var(--neutral-200)'}`,
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: isActive ? 'var(--primary-50)' : 'var(--white)',
                    fontWeight: isActive ? 600 : 400,
                }}
            >
                {isActive && <Filter size={9} />}
                {label} <ChevronDown size={10} />
            </button>
            {isOpen && (
                <div
                    ref={panelRef}
                    className="filter-dd-panel"
                    style={{
                        position: 'absolute',
                        top: '100%',
                        ...(alignRight ? { right: 0 } : { left: 0 }),
                        marginTop: 4,
                        backgroundColor: 'var(--white)',
                        border: '1px solid var(--neutral-200)',
                        borderRadius: 'var(--radius-md)',
                        boxShadow: '0 6px 20px rgba(0,0,0,0.12)',
                        zIndex: 60,
                        padding: 12,
                        minWidth: 220,
                        maxWidth: 'calc(100vw - 16px)',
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
        <div className="range-filter" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {presets.map(p => {
                const active = currentMin === p.min && currentMax === p.max;
                return (
                    <button
                        key={p.label}
                        className="range-preset"
                        onClick={() => active ? onClear() : onApply(p.min, p.max)}
                        style={{
                            padding: '5px 8px',
                            fontSize: 12,
                            textAlign: 'left',
                            borderRadius: 'var(--radius-sm)',
                            fontWeight: active ? 600 : 400,
                            color: active ? 'var(--primary-600)' : 'var(--neutral-700)',
                            backgroundColor: active ? 'var(--primary-50)' : 'transparent',
                        }}
                        onMouseEnter={e => { if (!active) e.currentTarget.style.backgroundColor = 'var(--neutral-50)'; }}
                        onMouseLeave={e => { if (!active) e.currentTarget.style.backgroundColor = 'transparent'; }}
                    >
                        {p.label}
                    </button>
                );
            })}
            <div style={{ borderTop: '1px solid var(--neutral-100)', paddingTop: 8, marginTop: 4 }}>
                <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--neutral-500)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Rango personalizado
                </span>
                <div style={{ display: 'flex', gap: 6, marginTop: 6, alignItems: 'center' }}>
                    <input
                        type="number" placeholder="De" value={customMin}
                        onChange={e => setCustomMin(e.target.value)}
                        style={{ width: 60, padding: '4px 6px', fontSize: 12, border: '1px solid var(--neutral-200)', borderRadius: 'var(--radius-sm)', outline: 'none' }}
                    />
                    <input
                        type="number" placeholder="A" value={customMax}
                        onChange={e => setCustomMax(e.target.value)}
                        style={{ width: 60, padding: '4px 6px', fontSize: 12, border: '1px solid var(--neutral-200)', borderRadius: 'var(--radius-sm)', outline: 'none' }}
                    />
                    <button
                        onClick={() => onApply(customMin ? Number(customMin) : null, customMax ? Number(customMax) : null)}
                        style={{ padding: '4px 10px', fontSize: 11, fontWeight: 600, color: 'var(--white)', background: 'var(--primary-600)', borderRadius: 'var(--radius-sm)' }}
                    >
                        Aplicar
                    </button>
                </div>
            </div>
            {isActive && (
                <button onClick={onClear} style={{ fontSize: 11, color: 'var(--error-500)', marginTop: 4, textAlign: 'left' }}>
                    <X size={10} style={{ verticalAlign: 'middle', marginRight: 2 }} />Limpiar filtro
                </button>
            )}
        </div>
    );
};

/* ═══════════════════════════════════════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════════════════════════════════════ */
const ITEMS_PER_PAGE = 100;

const KeywordMagicTool: React.FC = () => {
    const [searchParams] = useSearchParams();
    const initialTab = searchParams.get('tab') as 'all' | 'questions' | 'broad' | 'phrase' | 'exact' | 'related' | null;
    const { searchState, performSearch, setData } = useSearch();
    const navigate = useNavigate();

    // Use the keyword from the last search, or default
    const [searchTerm] = useState(searchState.lastKeyword || 'agencia de marketing digital');
    const [matchTab, setMatchTab] = useState<'all' | 'questions' | 'broad' | 'phrase' | 'exact' | 'related'>(initialTab || 'all');
    const [selectedRows] = useState<Set<string>>(new Set());
    const [refreshingKw, setRefreshingKw] = useState<string | null>(null);
    const [sortCol, setSortCol] = useState<string>('volume');
    const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
    const [hoveredRow, setHoveredRow] = useState<string | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [selectedGroup, setSelectedGroup] = useState<string | null>(null);

    // Filters
    const [volMin, setVolMin] = useState<number | null>(null);
    const [volMax, setVolMax] = useState<number | null>(null);
    const [kdMin, setKdMin] = useState<number | null>(null);
    const [kdMax, setKdMax] = useState<number | null>(null);
    const [intentFilter, setIntentFilter] = useState<SearchIntent | null>(null);
    const [cpcMin, setCpcMin] = useState<number | null>(null);
    const [cpcMax, setCpcMax] = useState<number | null>(null);
    const [includeText, setIncludeText] = useState('');
    const [includeMode, setIncludeMode] = useState<'all' | 'any'>('all');
    const [excludeText, setExcludeText] = useState('');

    // Dropdown open states
    const [openDropdown, setOpenDropdown] = useState<string | null>(null);

    const parentRef = useRef<HTMLDivElement>(null);

    // Convert API data to KeywordMagicRow format if available
    const apiKeywords: KeywordMagicRow[] = useMemo(() => {
        const allKw = searchState.data?.allKeywords;
        if (!allKw || allKw.length === 0) return [];
        return allKw.map((kw: any, i: number) => ({
            id: kw.id || `api-${i}`,
            keyword: kw.keyword,
            volume: kw.volume || 0,
            kd: kw.kd || 0,
            intent: (kw.intent || 'Informativa') as SearchIntent,
            cpc: kw.cpc || 0,
            competitionLevel: kw.competitionLevel || 0,
            results: kw.results || 0,
            trend: kw.trend || [],
            serpFeatures: kw.serpFeatures || [],
            lastUpdated: kw.lastUpdated || 'N/A',
            isExpanded: false,
        }));
    }, [searchState.data]);

    // Use API data if available, otherwise mock
    const dataSource = apiKeywords.length > 0 ? apiKeywords : keywordMagicMock;

    // Build dynamic semantic groups from ALL keywords
    const semanticGroups = useMemo(() => buildSemanticGroups(dataSource, searchTerm), [dataSource, searchTerm]);

    /* ─── Filtering & Sorting ──── */
    const filteredData = useMemo(() => {
        let rows = [...dataSource];

        // Match tab
        if (matchTab === 'questions') {
            rows = rows.filter(r => isQuestion(r.keyword));
        } else if (matchTab === 'broad') {
            rows = rows.filter(r => matchBroad(r.keyword, searchTerm) && !matchExact(r.keyword, searchTerm));
        } else if (matchTab === 'phrase') {
            rows = rows.filter(r => matchPhrase(r.keyword, searchTerm) && !matchExact(r.keyword, searchTerm));
        } else if (matchTab === 'exact') {
            rows = rows.filter(r => matchExact(r.keyword, searchTerm));
        } else if (matchTab === 'related') {
            rows = rows.filter(r => !matchPhrase(r.keyword, searchTerm));
        }

        // Semantic group filter
        if (selectedGroup) {
            rows = rows.filter(r => r.keyword.toLowerCase().includes(selectedGroup.toLowerCase()));
        }

        // Volume filter
        if (volMin !== null) rows = rows.filter(r => r.volume >= volMin);
        if (volMax !== null) rows = rows.filter(r => r.volume <= volMax);

        // KD filter
        if (kdMin !== null) rows = rows.filter(r => r.kd >= kdMin);
        if (kdMax !== null) rows = rows.filter(r => r.kd <= kdMax);

        // Intent filter
        if (intentFilter) rows = rows.filter(r => r.intent === intentFilter);

        // CPC filter
        if (cpcMin !== null) rows = rows.filter(r => r.cpc >= cpcMin);
        if (cpcMax !== null) rows = rows.filter(r => r.cpc <= cpcMax);

        // Include keywords
        if (includeText.trim()) {
            const parsed = parseKeywordFilter(includeText);
            rows = rows.filter(r => matchesInclude(r.keyword, parsed, includeMode));
        }

        // Exclude keywords
        if (excludeText.trim()) {
            const parsed = parseKeywordFilter(excludeText);
            rows = rows.filter(r => !matchesExclude(r.keyword, parsed));
        }

        // Sort
        rows.sort((a, b) => {
            const aVal = a[sortCol as keyof KeywordMagicRow];
            const bVal = b[sortCol as keyof KeywordMagicRow];
            if (typeof aVal === 'number' && typeof bVal === 'number') {
                return sortDir === 'asc' ? aVal - bVal : bVal - aVal;
            }
            if (typeof aVal === 'string' && typeof bVal === 'string') {
                return sortDir === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
            }
            return 0;
        });
        return rows;
    }, [matchTab, sortCol, sortDir, searchTerm, selectedGroup, volMin, volMax, kdMin, kdMax, intentFilter, cpcMin, cpcMax, includeText, includeMode, excludeText]);

    // Reset page on filter change
    useEffect(() => { setCurrentPage(1); }, [matchTab, selectedGroup, volMin, volMax, kdMin, kdMax, intentFilter, cpcMin, cpcMax, includeText, includeMode, excludeText]);

    /* ─── Pagination ──── */
    const totalPages = Math.max(1, Math.ceil(filteredData.length / ITEMS_PER_PAGE));
    const paginatedData = useMemo(() => {
        const start = (currentPage - 1) * ITEMS_PER_PAGE;
        return filteredData.slice(start, start + ITEMS_PER_PAGE);
    }, [filteredData, currentPage]);

    /* Virtualizer */
    const rowVirtualizer = useVirtualizer({
        count: paginatedData.length,
        getScrollElement: () => parentRef.current,
        estimateSize: () => 44,
        overscan: 15,
    });

    const handleSort = (col: string) => {
        if (sortCol === col) {
            setSortDir(d => (d === 'asc' ? 'desc' : 'asc'));
        } else {
            setSortCol(col);
            setSortDir('desc');
        }
    };

    const closeDropdown = useCallback(() => setOpenDropdown(null), []);

    /* ─── Pagination helpers ──── */
    const getPageNumbers = (): (number | '...')[] => {
        const pages: (number | '...')[] = [];
        if (totalPages <= 7) {
            for (let i = 1; i <= totalPages; i++) pages.push(i);
        } else {
            pages.push(1);
            if (currentPage > 3) pages.push('...');
            const start = Math.max(2, currentPage - 1);
            const end = Math.min(totalPages - 1, currentPage + 1);
            for (let i = start; i <= end; i++) pages.push(i);
            if (currentPage < totalPages - 2) pages.push('...');
            pages.push(totalPages);
        }
        return pages;
    };

    const cols = {
        keyword: 'minmax(200px, 1fr)',
        intent: 50, volume: 80, trend: 90, kd: 55,
        cpc: 65, comp: 60, results: 90, serp: 80, updated: 90,
    };
    const gridTemplate = `${cols.keyword} ${cols.intent}px ${cols.volume}px ${cols.trend}px ${cols.kd}px ${cols.cpc}px ${cols.comp}px ${cols.results}px ${cols.serp}px ${cols.updated}px`;

    /* Sortable header cell */
    const SortHeader: React.FC<{ col: string; label: string; align?: string }> = ({ col, label, align = 'right' }) => (
        <button
            className={`sort-hdr sort-${col}`}
            onClick={() => handleSort(col)}
            style={{
                display: 'flex', alignItems: 'center',
                justifyContent: align === 'right' ? 'flex-end' : 'flex-start',
                gap: 2, width: '100%', fontSize: 11, fontWeight: 600,
                color: sortCol === col ? 'var(--primary-600)' : 'var(--neutral-500)',
                textTransform: 'none', padding: 0,
            }}
        >
            {label}
            <ArrowUpDown size={10} style={{ opacity: sortCol === col ? 1 : 0.3 }} />
        </button>
    );

    /* ─── Active filters summary ──── */
    const activeFilters: string[] = [];
    if (volMin !== null || volMax !== null) activeFilters.push(`Vol: ${volMin ?? 0}-${volMax ?? '∞'}`);
    if (kdMin !== null || kdMax !== null) activeFilters.push(`KD: ${kdMin ?? 0}%-${kdMax ?? 100}%`);
    if (intentFilter) activeFilters.push(`Intent: ${intentFilter}`);
    if (cpcMin !== null || cpcMax !== null) activeFilters.push(`CPC: ${cpcMin ?? 0}-${cpcMax ?? '∞'}`);
    if (includeText.trim()) activeFilters.push('Incluir');
    if (excludeText.trim()) activeFilters.push('Excluir');

    // If no search has been performed across the app, show the initial landing view
    if (!searchState.hasSearched && !searchState.lastKeyword) {
        return <KeywordOverviewLanding />;
    }

    return (
        <div id="kmt-page" className="kmt-page" style={{ display: 'flex', height: '100%', overflow: 'hidden', padding: 30 }}>
            {/* ═══ Left Sidebar: Semantic Groups ═══ */}
            <div
                id="kmt-sidebar" className="kmt-sidebar"
                style={{
                    width: 220, minWidth: 220,
                    borderRight: '1px solid var(--neutral-200)',
                    backgroundColor: 'var(--white)',
                    overflowY: 'auto',
                    padding: '12px 0',
                    flexShrink: 0,
                }}
            >
                <div className="kmt-groups-title" style={{ padding: '0 12px 8px', fontSize: 12, fontWeight: 600, color: 'var(--neutral-700)' }}>
                    Agrupaciones
                </div>
                <button
                    id="kmt-group-all" className="kmt-group kmt-group-all"
                    onClick={() => setSelectedGroup(null)}
                    style={{
                        width: '100%',
                        padding: '8px 12px',
                        textAlign: 'left',
                        fontSize: 13,
                        fontWeight: 600,
                        color: selectedGroup === null ? 'var(--primary-600)' : 'var(--neutral-700)',
                        backgroundColor: selectedGroup === null ? 'var(--primary-100)' : 'transparent',
                        borderLeft: selectedGroup === null ? '3px solid var(--primary-600)' : '3px solid transparent',
                    }}
                >
                    Todos las keywords
                    <span className="kmt-group-count" style={{ float: 'right', fontWeight: 400, fontSize: 11, color: 'var(--neutral-500)' }}>
                        {dataSource.length}
                    </span>
                </button>
                {semanticGroups.map(g => (
                    <button
                        key={g.name}
                        className={`kmt-group ${selectedGroup === g.name ? 'active' : ''}`}
                        onClick={() => setSelectedGroup(g.name === selectedGroup ? null : g.name)}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            width: '100%',
                            padding: '6px 12px',
                            fontSize: 12,
                            color: selectedGroup === g.name ? 'var(--primary-600)' : 'var(--neutral-700)',
                            cursor: 'pointer',
                            borderLeft: selectedGroup === g.name ? '3px solid var(--primary-600)' : '3px solid transparent',
                            backgroundColor: selectedGroup === g.name ? 'var(--primary-50)' : 'transparent',
                            gap: 4,
                            textAlign: 'left',
                        }}
                        onMouseEnter={e => { if (selectedGroup !== g.name) e.currentTarget.style.backgroundColor = 'var(--neutral-50)'; }}
                        onMouseLeave={e => { if (selectedGroup !== g.name) e.currentTarget.style.backgroundColor = 'transparent'; }}
                    >
                        <span className="kmt-group-label" style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {g.name}
                        </span>
                        <span className="kmt-group-count" style={{ fontSize: 10, color: 'var(--neutral-400)', marginRight: 4 }}>{g.count}</span>
                    </button>
                ))}
            </div>

            {/* ═══ Main Content ═══ */}
            <div id="kmt-main" className="kmt-main" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                {/* Top bar */}
                <div
                    id="kmt-header" className="kmt-header"
                    style={{
                        padding: '12px 16px',
                        borderBottom: '1px solid var(--neutral-200)',
                        backgroundColor: 'var(--white)',
                        flexShrink: 0,
                    }}
                >
                    <div id="kmt-breadcrumb" className="kmt-breadcrumb" style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, fontSize: 12, color: 'var(--neutral-400)' }}>
                        <a href="/keyword-overview" onClick={() => sessionStorage.removeItem('semrush_search_state')} style={{ textDecoration: 'none', color: 'inherit' }}>Inicio</a> &gt; SEO &gt; Keyword Magic Tool
                    </div>
                    <div className="kmt-title-row" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <h1 id="kmt-title" className="kmt-title" style={{ fontSize: 18, fontWeight: 700, color: 'var(--neutral-900)' }}>
                            Keyword Magic Tool: <span id="kmt-keyword" className="kmt-keyword" style={{ color: 'var(--primary-600)' }}>{searchTerm}</span>
                        </h1>
                    </div>
                </div>

                {/* Filter tabs + filter buttons */}
                <div
                    id="kmt-tabs" className="kmt-tabs"
                    style={{
                        display: 'flex', alignItems: 'center', gap: 0,
                        padding: '0 16px',
                        borderBottom: '1px solid var(--neutral-200)',
                        backgroundColor: 'var(--white)',
                        flexShrink: 0,
                    }}
                >
                    {([
                        { key: 'all', label: 'Todas' },
                        { key: 'questions', label: 'Preguntas' },
                        { key: 'broad', label: 'Concordancia amplia' },
                        { key: 'phrase', label: 'Frase' },
                        { key: 'exact', label: 'Exacta' },
                        { key: 'related', label: 'Relacionadas' },
                    ] as const).map(t => (
                        <button
                            key={t.key}
                            id={`kmt-tab-${t.key}`} className={`kmt-tab ${matchTab === t.key ? 'active' : ''}`}
                            onClick={() => setMatchTab(t.key)}
                            style={{
                                padding: '10px 14px', fontSize: 12,
                                fontWeight: matchTab === t.key ? 600 : 400,
                                color: matchTab === t.key ? 'var(--primary-600)' : 'var(--neutral-600)',
                                borderBottom: matchTab === t.key ? '2px solid var(--primary-600)' : '2px solid transparent',
                                marginBottom: -1, whiteSpace: 'nowrap',
                            }}
                        >
                            {t.label}
                        </button>
                    ))}
                    <div style={{ flex: 1 }} />

                    {/* ─── Filter Dropdowns ──── */}
                    <div id="kmt-filters" className="kmt-filters" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        {/* Volume */}
                        <FilterDropdown
                            label="Volumen"
                            isOpen={openDropdown === 'vol'}
                            onToggle={() => setOpenDropdown(openDropdown === 'vol' ? null : 'vol')}
                            onClose={closeDropdown}
                            isActive={volMin !== null || volMax !== null}
                        >
                            <RangeFilter
                                presets={[
                                    { label: '1 - 10', min: 1, max: 10 },
                                    { label: '11 - 100', min: 11, max: 100 },
                                    { label: '101 - 1,000', min: 101, max: 1000 },
                                    { label: '1,001 - 10,000', min: 1001, max: 10000 },
                                    { label: '10,001 - 100,000', min: 10001, max: 100000 },
                                    { label: '100,001+', min: 100001, max: 999999999 },
                                ]}
                                currentMin={volMin} currentMax={volMax}
                                onApply={(min, max) => { setVolMin(min); setVolMax(max); }}
                                onClear={() => { setVolMin(null); setVolMax(null); }}
                            />
                        </FilterDropdown>

                        {/* KD% */}
                        <FilterDropdown
                            label="KD%"
                            isOpen={openDropdown === 'kd'}
                            onToggle={() => setOpenDropdown(openDropdown === 'kd' ? null : 'kd')}
                            onClose={closeDropdown}
                            isActive={kdMin !== null || kdMax !== null}
                        >
                            <RangeFilter
                                presets={[
                                    { label: 'Muy fácil (0-14%)', min: 0, max: 14 },
                                    { label: 'Sencillo (15-29%)', min: 15, max: 29 },
                                    { label: 'Posible (30-49%)', min: 30, max: 49 },
                                    { label: 'Difícil (50-69%)', min: 50, max: 69 },
                                    { label: 'Más difícil (70-84%)', min: 70, max: 84 },
                                    { label: 'Muy difícil (85-100%)', min: 85, max: 100 },
                                ]}
                                currentMin={kdMin} currentMax={kdMax}
                                onApply={(min, max) => { setKdMin(min); setKdMax(max); }}
                                onClear={() => { setKdMin(null); setKdMax(null); }}
                            />
                        </FilterDropdown>

                        {/* Intención */}
                        <FilterDropdown
                            label="Intención"
                            isOpen={openDropdown === 'intent'}
                            onToggle={() => setOpenDropdown(openDropdown === 'intent' ? null : 'intent')}
                            onClose={closeDropdown}
                            isActive={intentFilter !== null}
                        >
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                {(['Informativa', 'Navegación', 'Comercial', 'Transaccional'] as SearchIntent[]).map(intent => (
                                    <button
                                        key={intent}
                                        onClick={() => { setIntentFilter(intentFilter === intent ? null : intent); }}
                                        style={{
                                            padding: '6px 8px', fontSize: 12, textAlign: 'left',
                                            borderRadius: 'var(--radius-sm)',
                                            fontWeight: intentFilter === intent ? 600 : 400,
                                            color: intentFilter === intent ? 'var(--primary-600)' : 'var(--neutral-700)',
                                            backgroundColor: intentFilter === intent ? 'var(--primary-50)' : 'transparent',
                                            display: 'flex', alignItems: 'center', gap: 8,
                                        }}
                                        onMouseEnter={e => { if (intentFilter !== intent) e.currentTarget.style.backgroundColor = 'var(--neutral-50)'; }}
                                        onMouseLeave={e => { if (intentFilter !== intent) e.currentTarget.style.backgroundColor = 'transparent'; }}
                                    >
                                        <IntentBadge intent={intent} size="sm" />
                                        <span>{intent}</span>
                                    </button>
                                ))}
                                {intentFilter && (
                                    <button onClick={() => setIntentFilter(null)} style={{ fontSize: 11, color: 'var(--error-500)', marginTop: 4, textAlign: 'left' }}>
                                        <X size={10} style={{ verticalAlign: 'middle', marginRight: 2 }} />Limpiar filtro
                                    </button>
                                )}
                            </div>
                        </FilterDropdown>

                        {/* CPC */}
                        <FilterDropdown
                            label="CPC"
                            isOpen={openDropdown === 'cpc'}
                            onToggle={() => setOpenDropdown(openDropdown === 'cpc' ? null : 'cpc')}
                            onClose={closeDropdown}
                            isActive={cpcMin !== null || cpcMax !== null}
                        >
                            <RangeFilter
                                presets={[]}
                                currentMin={cpcMin} currentMax={cpcMax}
                                onApply={(min, max) => { setCpcMin(min); setCpcMax(max); }}
                                onClear={() => { setCpcMin(null); setCpcMax(null); }}
                            />
                        </FilterDropdown>

                        {/* Include Keywords */}
                        <FilterDropdown
                            label="Incluir palabras clave"
                            isOpen={openDropdown === 'include'}
                            onToggle={() => setOpenDropdown(openDropdown === 'include' ? null : 'include')}
                            onClose={closeDropdown}
                            isActive={includeText.trim().length > 0}
                        >
                            <div style={{ width: 280 }}>
                                <p style={{ fontSize: 11, color: 'var(--neutral-500)', marginBottom: 8, lineHeight: 1.4 }}>
                                    Introduce palabras clave separadas por comas o una por línea. Para coincidencias exactas, introduce tu palabra clave entre corchetes.
                                </p>
                                <div style={{ display: 'flex', gap: 12, marginBottom: 8 }}>
                                    <label style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
                                        <input type="radio" checked={includeMode === 'all'} onChange={() => setIncludeMode('all')} style={{ accentColor: 'var(--primary-600)' }} />
                                        Todas las palabras clave
                                    </label>
                                    <label style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
                                        <input type="radio" checked={includeMode === 'any'} onChange={() => setIncludeMode('any')} style={{ accentColor: 'var(--primary-600)' }} />
                                        Cualquiera
                                    </label>
                                </div>
                                <textarea
                                    value={includeText}
                                    onChange={e => setIncludeText(e.target.value)}
                                    placeholder={'Palabra clave - Concordancia amplia\n[Palabra clave] - Concordancia exacta'}
                                    rows={4}
                                    style={{
                                        width: '100%', padding: '8px', fontSize: 12,
                                        border: '1px solid var(--neutral-200)',
                                        borderRadius: 'var(--radius-sm)',
                                        resize: 'vertical', outline: 'none',
                                        fontFamily: 'inherit',
                                    }}
                                />
                                {includeText.trim() && (
                                    <button onClick={() => setIncludeText('')} style={{ fontSize: 11, color: 'var(--error-500)', marginTop: 6, textAlign: 'left' }}>
                                        <X size={10} style={{ verticalAlign: 'middle', marginRight: 2 }} />Limpiar
                                    </button>
                                )}
                            </div>
                        </FilterDropdown>

                        {/* Exclude Keywords */}
                        <FilterDropdown
                            label="Excluir palabras clave"
                            isOpen={openDropdown === 'exclude'}
                            onToggle={() => setOpenDropdown(openDropdown === 'exclude' ? null : 'exclude')}
                            onClose={closeDropdown}
                            isActive={excludeText.trim().length > 0}
                        >
                            <div style={{ width: 280 }}>
                                <p style={{ fontSize: 11, color: 'var(--neutral-500)', marginBottom: 8, lineHeight: 1.4 }}>
                                    Introduce palabras clave separadas por comas o una por línea. Para coincidencias exactas, introduce tu palabra clave entre corchetes.
                                </p>
                                <textarea
                                    value={excludeText}
                                    onChange={e => setExcludeText(e.target.value)}
                                    placeholder={'Palabra clave - Concordancia amplia\n[Palabra clave] - Concordancia exacta'}
                                    rows={4}
                                    style={{
                                        width: '100%', padding: '8px', fontSize: 12,
                                        border: '1px solid var(--neutral-200)',
                                        borderRadius: 'var(--radius-sm)',
                                        resize: 'vertical', outline: 'none',
                                        fontFamily: 'inherit',
                                    }}
                                />
                                {excludeText.trim() && (
                                    <button onClick={() => setExcludeText('')} style={{ fontSize: 11, color: 'var(--error-500)', marginTop: 6, textAlign: 'left' }}>
                                        <X size={10} style={{ verticalAlign: 'middle', marginRight: 2 }} />Limpiar
                                    </button>
                                )}
                            </div>
                        </FilterDropdown>
                    </div>
                </div>

                {/* Active filters bar */}
                {activeFilters.length > 0 && (
                    <div id="kmt-active-filters" className="kmt-active-filters" style={{
                        display: 'flex', alignItems: 'center', gap: 6, padding: '4px 16px',
                        borderBottom: '1px solid var(--neutral-200)', backgroundColor: 'var(--primary-50)',
                        fontSize: 11, flexShrink: 0, flexWrap: 'wrap',
                    }}>
                        <Filter size={11} style={{ color: 'var(--primary-600)' }} />
                        <span style={{ color: 'var(--primary-600)', fontWeight: 600 }}>Filtros activos:</span>
                        {activeFilters.map(f => (
                            <span key={f} style={{
                                padding: '2px 8px', borderRadius: 'var(--radius-full)',
                                background: 'var(--primary-100)', color: 'var(--primary-700)', fontSize: 10, fontWeight: 500,
                            }}>
                                {f}
                            </span>
                        ))}
                        <button
                            onClick={() => {
                                setVolMin(null); setVolMax(null); setKdMin(null); setKdMax(null);
                                setIntentFilter(null); setCpcMin(null); setCpcMax(null);
                                setIncludeText(''); setExcludeText('');
                            }}
                            style={{ fontSize: 11, color: 'var(--error-500)', marginLeft: 8, fontWeight: 500 }}
                        >
                            Limpiar todos
                        </button>
                    </div>
                )}

                {/* Action bar */}
                <div
                    id="kmt-actions" className="kmt-actions"
                    style={{
                        display: 'flex', alignItems: 'center', gap: 12,
                        padding: '6px 16px',
                        borderBottom: '1px solid var(--neutral-200)',
                        backgroundColor: 'var(--white)',
                        fontSize: 12, color: 'var(--neutral-500)',
                        flexShrink: 0,
                    }}
                >
                    <span className="kmt-total">Total: <b style={{ color: 'var(--neutral-900)' }}>{filteredData.length}</b> palabras clave</span>
                    <span style={{ color: 'var(--neutral-400)' }}>|</span>
                    <span className="kmt-vol-total">Volumen total: <b style={{ color: 'var(--neutral-900)' }}>{fmt(filteredData.reduce((s, r) => s + r.volume, 0))}</b></span>
                    <span style={{ color: 'var(--neutral-400)' }}>|</span>
                    <span className="kmt-kd-avg">KD medio: <b style={{ color: 'var(--neutral-900)' }}>{filteredData.length ? (filteredData.reduce((s, r) => s + r.kd, 0) / filteredData.length).toFixed(1) : 0}%</b></span>
                    {selectedRows.size > 0 && (
                        <span style={{ color: 'var(--primary-600)' }}>
                            {selectedRows.size} seleccionadas
                        </span>
                    )}
                    <div style={{ flex: 1 }} />
                    <button id="kmt-export" className="kmt-export"
                        onClick={() => {
                            const MONTH_NAMES = [
                                'Enero 2025', 'Febrero 2025', 'Marzo 2025', 'Abril 2025',
                                'Mayo 2025', 'Junio 2025', 'Julio 2025', 'Agosto 2025',
                                'Septiembre 2025', 'Octubre 2025', 'Noviembre 2025', 'Diciembre 2025',
                            ];
                            const headers = [
                                'Keyword', 'Intención de búsqueda', 'Volumen', 'KD', 'CPC', 'Competencia',
                                'Resultados', 'SERP', 'Fecha de actualización',
                                ...MONTH_NAMES,
                            ];
                            const rows = filteredData.map(row => {
                                const trend = row.trend || [];
                                return [
                                    row.keyword,
                                    row.intent || 'N/A',
                                    row.volume,
                                    row.kd,
                                    row.cpc,
                                    row.competitionLevel,
                                    row.results,
                                    (row.serpFeatures || []).join(', '),
                                    formatDateES(row.lastUpdated),
                                    ...MONTH_NAMES.map((_, i) => trend[i] ?? 0),
                                ];
                            });
                            const wsData = [headers, ...rows];
                            const ws = XLSX.utils.aoa_to_sheet(wsData);

                            // Auto-size columns
                            ws['!cols'] = headers.map((h, i) => ({
                                wch: Math.max(h.length, i === 0 ? 40 : 14),
                            }));

                            const wb = XLSX.utils.book_new();
                            XLSX.utils.book_append_sheet(wb, ws, 'Keywords');
                            const filename = `keywords_${searchTerm.replace(/\s+/g, '_').substring(0, 30)}_${new Date().toISOString().slice(0, 10)}.xlsx`;
                            XLSX.writeFile(wb, filename);
                        }}
                        style={{
                            display: 'flex', alignItems: 'center', gap: 4,
                            color: 'var(--neutral-600)', padding: '4px 8px',
                            border: '1px solid var(--neutral-200)', borderRadius: 'var(--radius-sm)',
                            cursor: 'pointer',
                        }}
                        onMouseEnter={e => {
                            e.currentTarget.style.borderColor = 'var(--primary-300)';
                            e.currentTarget.style.color = 'var(--primary-600)';
                            e.currentTarget.style.backgroundColor = 'var(--primary-50)';
                        }}
                        onMouseLeave={e => {
                            e.currentTarget.style.borderColor = 'var(--neutral-200)';
                            e.currentTarget.style.color = 'var(--neutral-600)';
                            e.currentTarget.style.backgroundColor = 'transparent';
                        }}
                    >
                        <Download size={12} /> Exportar
                    </button>
                </div>

                {/* ─── Table Header ──── */}
                <div
                    id="kmt-thead" className="kmt-thead"
                    style={{
                        display: 'grid', gridTemplateColumns: gridTemplate,
                        alignItems: 'center', padding: '8px 16px',
                        borderBottom: '2px solid var(--neutral-200)',
                        backgroundColor: 'var(--neutral-50)',
                        position: 'sticky', top: 0,
                        zIndex: 10,
                        flexShrink: 0,
                    }}
                >
                    <SortHeader col="keyword" label="Palabra clave" align="left" />
                    <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--neutral-500)', textAlign: 'center' }}>IN</span>
                    <SortHeader col="volume" label="Volumen" />
                    <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--neutral-500)', textAlign: 'center' }}>Tendencia</span>
                    <SortHeader col="kd" label="KD%" />
                    <SortHeader col="cpc" label="CPC ($)" />
                    <SortHeader col="competitionLevel" label="Comp." />
                    <SortHeader col="results" label="Resultados" />
                    <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--neutral-500)', textAlign: 'center' }}>SERP</span>
                    <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--neutral-500)', textAlign: 'right' }}>Actualiz.</span>
                </div>

                {/* ─── Virtual Table Body ──── */}
                <div
                    ref={parentRef}
                    id="kmt-tbody" className="kmt-tbody"
                    style={{
                        flex: 1,
                        overflowY: 'auto',
                        backgroundColor: 'var(--white)',
                    }}
                >
                    <div
                        style={{
                            height: `${rowVirtualizer.getTotalSize()}px`,
                            width: '100%',
                            position: 'relative',
                        }}
                    >
                        {rowVirtualizer.getVirtualItems().map(virtualRow => {
                            const row = paginatedData[virtualRow.index];
                            if (!row) return null;
                            const isSelected = selectedRows.has(row.id);
                            const isHovered = hoveredRow === row.id;

                            return (
                                <div
                                    key={row.id}
                                    className={`kmt-row ${isSelected ? 'selected' : ''}`}
                                    data-index={virtualRow.index}
                                    style={{
                                        position: 'absolute',
                                        top: 0, left: 0, width: '100%',
                                        height: `${virtualRow.size}px`,
                                        transform: `translateY(${virtualRow.start}px)`,
                                        display: 'grid',
                                        gridTemplateColumns: gridTemplate,
                                        alignItems: 'center',
                                        padding: '0 16px',
                                        borderBottom: '1px solid var(--neutral-100)',
                                        backgroundColor: isSelected
                                            ? 'var(--primary-100)'
                                            : isHovered ? 'var(--neutral-50)' : 'transparent',
                                        transition: 'background var(--transition-fast)',
                                        fontSize: 13,
                                        zIndex: isHovered ? 20 : 1,
                                    }}
                                    onMouseEnter={() => setHoveredRow(row.id)}
                                    onMouseLeave={() => setHoveredRow(null)}
                                >
                                    <span
                                        className="kmt-cell-kw"
                                        style={{
                                            color: 'var(--info-500)', cursor: 'pointer',
                                            overflow: 'hidden', textOverflow: 'ellipsis',
                                            whiteSpace: 'nowrap', paddingRight: 8,
                                        }}
                                        title={`Buscar "${row.keyword}"`}
                                        onClick={() => {
                                            const country = searchState.country || 'España';
                                            const lang = searchState.language || 'Español';
                                            performSearch(row.keyword, country, lang);
                                            setData(null);
                                            navigate(`/keyword-overview/results?q=${encodeURIComponent(row.keyword)}&country=${encodeURIComponent(country)}&lang=${encodeURIComponent(lang)}`);
                                        }}
                                    >
                                        {row.keyword}
                                    </span>
                                    <div style={{ display: 'flex', justifyContent: 'center' }}>
                                        <IntentBadge intent={row.intent} size="sm" />
                                    </div>
                                    <span className="kmt-cell-vol text-right" style={{ fontWeight: 500 }}>{fmt(row.volume)}</span>
                                    <div style={{ display: 'flex', justifyContent: 'center' }}>
                                        <TrendSparkline data={row.trend} width={60} height={20} />
                                    </div>
                                    <div className="kmt-cell-kd" style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 4 }}>
                                        <span className="kmt-kd-val" style={{ color: getKDColor(row.kd), fontWeight: 600, fontSize: 12 }}>{row.kd}</span>
                                        <span className="kmt-kd-dot" style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: getKDColor(row.kd), display: 'inline-block' }} />
                                    </div>
                                    <span className="kmt-cell-cpc text-right">{row.cpc.toFixed(2)}</span>
                                    <span className="kmt-cell-comp text-right">{row.competitionLevel.toFixed(2)}</span>
                                    <span className="kmt-cell-results text-right">{fmt(row.results)}</span>
                                    <div className="kmt-cell-serp" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 4, position: 'relative' }}>
                                        <div
                                            className="kmt-serp-trigger"
                                            style={{
                                                display: 'flex', alignItems: 'center', gap: 4,
                                                cursor: 'default', position: 'relative',
                                            }}
                                            onMouseEnter={e => {
                                                const tip = e.currentTarget.querySelector('.kmt-serp-tooltip') as HTMLElement;
                                                if (tip) tip.style.display = 'block';
                                            }}
                                            onMouseLeave={e => {
                                                const tip = e.currentTarget.querySelector('.kmt-serp-tooltip') as HTMLElement;
                                                if (tip) tip.style.display = 'none';
                                            }}
                                        >
                                            <LayoutGrid size={14} style={{ color: 'var(--neutral-400)' }} />
                                            <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--neutral-600)' }}>{row.serpFeatures.length}</span>
                                            <div
                                                className="kmt-serp-tooltip"
                                                style={{
                                                    display: 'none',
                                                    position: 'absolute',
                                                    ...(virtualRow.index < 8
                                                        ? { top: '100%', marginTop: 8 }
                                                        : { bottom: '100%', marginBottom: 8 }),
                                                    left: '50%',
                                                    transform: 'translateX(-50%)',
                                                    backgroundColor: 'var(--white)',
                                                    border: '1px solid var(--neutral-200)',
                                                    borderRadius: 'var(--radius-md)',
                                                    boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
                                                    padding: '8px 12px',
                                                    zIndex: 100,
                                                    whiteSpace: 'nowrap',
                                                    minWidth: 180,
                                                }}
                                            >
                                                {row.serpFeatures.map((sf, i) => (
                                                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 0', fontSize: 12, color: 'var(--neutral-700)' }}>
                                                        <span style={{ color: 'var(--neutral-400)', fontSize: 14 }}>
                                                            {sf === 'Sitelinks' ? '🔗' : sf === 'People Also Ask' ? '❓' : sf === 'Image Pack' ? '🖼️' : sf === 'Video' ? '🎬' : sf === 'Related Searches' ? '🔍' : sf === 'Local Pack' ? '📍' : sf === 'Reviews' ? '⭐' : sf === 'Knowledge Panel' ? '📋' : sf === 'Featured Snippet' ? '✨' : sf === 'Top Stories' ? '📰' : '📄'}
                                                        </span>
                                                        <span>{sf === 'People Also Ask' ? 'Otras preguntas de los usuarios' : sf === 'Related Searches' ? 'Búsquedas relacionadas' : sf === 'Image Pack' ? 'Paquete de imágenes' : sf === 'Local Pack' ? 'Paquete local' : sf === 'Sitelinks' ? 'Enlaces de sitio' : sf === 'Video' ? 'Vídeo' : sf === 'Reviews' ? 'Reseñas' : sf === 'Knowledge Panel' ? 'Panel de conocimiento' : sf === 'Featured Snippet' ? 'Fragmento destacado' : sf === 'Top Stories' ? 'Noticias destacadas' : sf}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="kmt-cell-updated" style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}>
                                        <span style={{ fontSize: 11, color: 'var(--neutral-400)' }}>
                                            {formatDateES(row.lastUpdated)}
                                        </span>
                                        <button
                                            className="kmt-refresh-btn"
                                            title="Actualizar datos de esta palabra clave"
                                            disabled={refreshingKw === row.keyword}
                                            onClick={async (e) => {
                                                e.stopPropagation();
                                                setRefreshingKw(row.keyword);
                                                try {
                                                    const updated = await refreshKeyword({
                                                        keyword: row.keyword,
                                                        country: searchState.country || 'España',
                                                        language: searchState.language || 'Español',
                                                    });
                                                    // Update the keyword in allKeywords
                                                    if (searchState.data?.allKeywords) {
                                                        const newAll = searchState.data.allKeywords.map((kw: any) =>
                                                            kw.keyword === row.keyword
                                                                ? { ...kw, ...updated }
                                                                : kw
                                                        );
                                                        setData({ ...searchState.data, allKeywords: newAll });
                                                    }
                                                } catch (err) {
                                                    console.error('Error refreshing keyword:', err);
                                                } finally {
                                                    setRefreshingKw(null);
                                                }
                                            }}
                                            style={{
                                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                width: 22, height: 22,
                                                borderRadius: 'var(--radius-sm)',
                                                border: '1px solid transparent',
                                                color: refreshingKw === row.keyword ? 'var(--primary-600)' : 'var(--neutral-400)',
                                                cursor: refreshingKw === row.keyword ? 'wait' : 'pointer',
                                                transition: 'all var(--transition-fast)',
                                                padding: 0,
                                                backgroundColor: 'transparent',
                                            }}
                                            onMouseEnter={e => {
                                                if (refreshingKw !== row.keyword) {
                                                    e.currentTarget.style.color = 'var(--primary-600)';
                                                    e.currentTarget.style.borderColor = 'var(--primary-200)';
                                                    e.currentTarget.style.backgroundColor = 'var(--primary-50)';
                                                }
                                            }}
                                            onMouseLeave={e => {
                                                if (refreshingKw !== row.keyword) {
                                                    e.currentTarget.style.color = 'var(--neutral-400)';
                                                    e.currentTarget.style.borderColor = 'transparent';
                                                    e.currentTarget.style.backgroundColor = 'transparent';
                                                }
                                            }}
                                        >
                                            {refreshingKw === row.keyword
                                                ? <Loader2 size={12} style={{ animation: 'spin 1s linear infinite' }} />
                                                : <RefreshCw size={12} />
                                            }
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* ─── Footer / Pagination ──── */}
                <div
                    id="kmt-pagination" className="kmt-pagination"
                    style={{
                        display: 'flex', alignItems: 'center',
                        justifyContent: 'flex-start', gap: 40,
                        padding: '8px 16px',
                        borderTop: '1px solid var(--neutral-200)',
                        backgroundColor: 'var(--white)',
                        fontSize: 12, color: 'var(--neutral-500)',
                        flexShrink: 0,
                    }}
                >
                    <span className="kmt-pag-info">
                        Mostrando {filteredData.length === 0 ? 0 : (currentPage - 1) * ITEMS_PER_PAGE + 1}-{Math.min(currentPage * ITEMS_PER_PAGE, filteredData.length)} de {filteredData.length}
                    </span>
                    <div className="kmt-pag-btns" style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                        {/* Prev */}
                        <button
                            disabled={currentPage === 1}
                            onClick={() => { setCurrentPage(p => p - 1); parentRef.current?.scrollTo(0, 0); }}
                            style={{
                                minWidth: 28, height: 28, display: 'flex',
                                alignItems: 'center', justifyContent: 'center',
                                borderRadius: 'var(--radius-sm)', fontSize: 12,
                                color: currentPage === 1 ? 'var(--neutral-300)' : 'var(--neutral-600)',
                                border: '1px solid var(--neutral-200)',
                                cursor: currentPage === 1 ? 'default' : 'pointer',
                            }}
                        >
                            ‹
                        </button>
                        {getPageNumbers().map((p, i) => (
                            <button
                                key={`${p}-${i}`}
                                disabled={p === '...'}
                                onClick={() => { if (typeof p === 'number') { setCurrentPage(p); parentRef.current?.scrollTo(0, 0); } }}
                                style={{
                                    minWidth: 28, height: 28,
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    borderRadius: 'var(--radius-sm)', fontSize: 12,
                                    fontWeight: p === currentPage ? 600 : 400,
                                    color: p === currentPage ? 'var(--white)' : p === '...' ? 'var(--neutral-400)' : 'var(--neutral-600)',
                                    background: p === currentPage ? 'var(--primary-600)' : 'transparent',
                                    border: p === currentPage ? 'none' : p === '...' ? 'none' : '1px solid var(--neutral-200)',
                                    cursor: p === '...' ? 'default' : 'pointer',
                                }}
                            >
                                {p}
                            </button>
                        ))}
                        {/* Next */}
                        <button
                            disabled={currentPage === totalPages}
                            onClick={() => { setCurrentPage(p => p + 1); parentRef.current?.scrollTo(0, 0); }}
                            style={{
                                minWidth: 28, height: 28, display: 'flex',
                                alignItems: 'center', justifyContent: 'center',
                                borderRadius: 'var(--radius-sm)', fontSize: 12,
                                color: currentPage === totalPages ? 'var(--neutral-300)' : 'var(--neutral-600)',
                                border: '1px solid var(--neutral-200)',
                                cursor: currentPage === totalPages ? 'default' : 'pointer',
                            }}
                        >
                            ›
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default KeywordMagicTool;
