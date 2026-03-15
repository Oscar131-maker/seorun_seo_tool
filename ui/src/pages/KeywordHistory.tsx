import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, Search, Globe, Languages, ChevronRight, RefreshCw } from 'lucide-react';
import { fetchSearchHistory } from '../services/api';
import { useSearch } from '../context/SearchContext';

interface HistoryItem {
    id: number;
    keyword: string;
    country_name: string;
    language_name: string;
    volume: number;
    keyword_difficulty: number;
    intent: string;
    created_at: string;
}

/* ── Format helpers ──────────────────────────────────────────────── */
function formatDateES(raw: string): string {
    if (!raw) return '';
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

function formatTimeES(raw: string): string {
    if (!raw) return '';
    try {
        const d = new Date(raw);
        if (isNaN(d.getTime())) return '';
        return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
    } catch {
        return '';
    }
}

const fmt = (n: number): string => {
    if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace('.0', '') + 'M';
    if (n >= 1_000) return (n / 1_000).toFixed(1).replace('.0', '') + 'K';
    return n.toString();
};

function getKDColor(kd: number): string {
    if (kd <= 14) return '#22c55e';
    if (kd <= 29) return '#4ade80';
    if (kd <= 49) return '#fb923c';
    if (kd <= 69) return '#f97316';
    if (kd <= 84) return '#ef4444';
    return '#dc2626';
}

const intentColors: Record<string, { bg: string; text: string; label: string }> = {
    'Comercial': { bg: '#FFF7ED', text: '#C2410C', label: 'C' },
    'Informativa': { bg: '#EFF6FF', text: '#1D4ED8', label: 'I' },
    'Navegación': { bg: '#F0FDF4', text: '#15803D', label: 'N' },
    'Transaccional': { bg: '#FEF2F2', text: '#B91C1C', label: 'T' },
};

const KeywordHistory: React.FC = () => {
    const navigate = useNavigate();
    const { performSearch, setData } = useSearch();
    const [history, setHistory] = useState<HistoryItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [hoveredRow, setHoveredRow] = useState<number | null>(null);

    const loadHistory = async () => {
        setLoading(true);
        try {
            const items = await fetchSearchHistory(50);
            setHistory(items);
        } catch (err) {
            console.error('Error loading history:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { loadHistory(); }, []);

    const goToSearch = (item: HistoryItem) => {
        setData(null);
        performSearch(item.keyword, item.country_name, item.language_name);
        // Navigate with searchId → loads from DB (FREE, no DataForSEO cost)
        navigate(
            `/keyword-overview/results?q=${encodeURIComponent(item.keyword)}&country=${encodeURIComponent(item.country_name)}&lang=${encodeURIComponent(item.language_name)}&searchId=${item.id}`
        );
    };

    return (
        <div id="kw-history-page" style={{ padding: '24px 24px 60px', maxWidth: 1000, margin: '0 auto' }}>
            {/* Header */}
            <div style={{ marginBottom: 8, fontSize: 12, color: 'var(--neutral-400)' }}>
                <a href="/keyword-overview" onClick={() => sessionStorage.removeItem('semrush_search_state')} style={{ textDecoration: 'none', color: 'inherit' }}>Inicio</a> &gt; SEO &gt; Investigación de palabras clave &gt; Historial
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
                <h1 style={{ fontSize: 22, fontWeight: 700, color: 'var(--neutral-900)', display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Clock size={22} style={{ color: 'var(--primary-600)' }} />
                    Historial de búsquedas
                </h1>
                <button
                    onClick={loadHistory}
                    style={{
                        display: 'flex', alignItems: 'center', gap: 6,
                        padding: '6px 14px', fontSize: 13, fontWeight: 500,
                        color: 'var(--primary-600)', backgroundColor: 'var(--primary-50)',
                        border: '1px solid var(--primary-200)', borderRadius: 'var(--radius-sm)',
                        cursor: 'pointer', transition: 'all 0.15s',
                    }}
                    onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'var(--primary-100)'; }}
                    onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'var(--primary-50)'; }}
                >
                    <RefreshCw size={13} /> Actualizar
                </button>
            </div>

            {/* Loading */}
            {loading && (
                <div style={{ textAlign: 'center', padding: '60px 0' }}>
                    <div style={{
                        width: 36, height: 36, borderRadius: '50%',
                        border: '3px solid var(--neutral-200)',
                        borderTopColor: 'var(--primary-600)',
                        animation: 'spin 0.8s linear infinite',
                        margin: '0 auto 12px',
                    }} />
                    <p style={{ fontSize: 13, color: 'var(--neutral-400)' }}>Cargando historial...</p>
                    <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
                </div>
            )}

            {/* Empty */}
            {!loading && history.length === 0 && (
                <div style={{
                    textAlign: 'center', padding: '60px 0',
                    color: 'var(--neutral-400)',
                }}>
                    <Search size={40} style={{ margin: '0 auto 12px', opacity: 0.3 }} />
                    <p style={{ fontSize: 15, fontWeight: 500, marginBottom: 4 }}>No hay búsquedas guardadas</p>
                    <p style={{ fontSize: 13 }}>Realiza tu primera búsqueda desde la barra superior</p>
                </div>
            )}

            {/* History table */}
            {!loading && history.length > 0 && (
                <div style={{
                    border: '1px solid var(--neutral-200)',
                    borderRadius: 'var(--radius-lg)',
                    overflow: 'hidden',
                }}>
                    {/* Table header */}
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: '1fr 130px 130px 90px 60px 60px 40px',
                        alignItems: 'center',
                        padding: '10px 16px',
                        backgroundColor: 'var(--neutral-50)',
                        borderBottom: '2px solid var(--neutral-200)',
                        fontSize: 11,
                        fontWeight: 600,
                        color: 'var(--neutral-500)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                    }}>
                        <span>Palabra clave</span>
                        <span>País</span>
                        <span>Idioma</span>
                        <span style={{ textAlign: 'right' }}>Volumen</span>
                        <span style={{ textAlign: 'right' }}>KD</span>
                        <span style={{ textAlign: 'center' }}>IN</span>
                        <span></span>
                    </div>

                    {/* Rows */}
                    {history.map((item) => {
                        const isHovered = hoveredRow === item.id;
                        return (
                            <div
                                key={item.id}
                                onClick={() => goToSearch(item)}
                                onMouseEnter={() => setHoveredRow(item.id)}
                                onMouseLeave={() => setHoveredRow(null)}
                                style={{
                                    display: 'grid',
                                    gridTemplateColumns: '1fr 130px 130px 90px 60px 60px 40px',
                                    alignItems: 'center',
                                    padding: '12px 16px',
                                    borderBottom: '1px solid var(--neutral-100)',
                                    backgroundColor: isHovered ? 'var(--neutral-50)' : 'transparent',
                                    cursor: 'pointer',
                                    transition: 'background 0.1s',
                                }}
                            >
                                {/* Keyword */}
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 2, overflow: 'hidden' }}>
                                    <span style={{
                                        fontSize: 14, fontWeight: 500,
                                        color: isHovered ? 'var(--primary-600)' : 'var(--neutral-900)',
                                        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                                        transition: 'color 0.1s',
                                    }}>
                                        {item.keyword}
                                    </span>
                                    <span style={{ fontSize: 11, color: 'var(--neutral-400)' }}>
                                        {formatDateES(item.created_at)} · {formatTimeES(item.created_at)}
                                    </span>
                                </div>

                                {/* Country */}
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                    <Globe size={13} style={{ color: 'var(--neutral-400)' }} />
                                    <span style={{ fontSize: 12, color: 'var(--neutral-700)' }}>{item.country_name}</span>
                                </div>

                                {/* Language */}
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                    <Languages size={13} style={{ color: 'var(--neutral-400)' }} />
                                    <span style={{ fontSize: 12, color: 'var(--neutral-700)' }}>{item.language_name}</span>
                                </div>

                                {/* Volume */}
                                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--neutral-900)', textAlign: 'right' }}>
                                    {fmt(item.volume)}
                                </span>

                                {/* KD */}
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}>
                                    <span style={{ fontSize: 12, fontWeight: 600, color: getKDColor(item.keyword_difficulty) }}>
                                        {item.keyword_difficulty}
                                    </span>
                                    <span style={{
                                        width: 8, height: 8, borderRadius: '50%',
                                        backgroundColor: getKDColor(item.keyword_difficulty),
                                        display: 'inline-block',
                                    }} />
                                </div>

                                {/* Intent */}
                                <div style={{ display: 'flex', justifyContent: 'center' }}>
                                    {(() => {
                                        const info = intentColors[item.intent] || { bg: '#F3F4F6', text: '#6B7280', label: '?' };
                                        return (
                                            <span style={{
                                                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                                                width: 22, height: 22, borderRadius: 'var(--radius-sm)',
                                                fontSize: 11, fontWeight: 700,
                                                backgroundColor: info.bg, color: info.text,
                                            }}>
                                                {info.label}
                                            </span>
                                        );
                                    })()}
                                </div>

                                {/* Arrow */}
                                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                                    <ChevronRight
                                        size={16}
                                        style={{
                                            color: isHovered ? 'var(--primary-600)' : 'var(--neutral-300)',
                                            transition: 'color 0.1s',
                                        }}
                                    />
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {!loading && history.length > 0 && (
                <div style={{ marginTop: 12, fontSize: 12, color: 'var(--neutral-400)', textAlign: 'center' }}>
                    Mostrando {history.length} búsqueda{history.length !== 1 ? 's' : ''} reciente{history.length !== 1 ? 's' : ''}
                </div>
            )}
        </div>
    );
};

export default KeywordHistory;
