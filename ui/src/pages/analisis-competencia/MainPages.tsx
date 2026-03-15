import { useState, useMemo } from 'react';
import { exportToExcel } from '../../utils/export';
import { ExternalLink, ChevronDown, Search, ArrowDownWideNarrow, Download } from 'lucide-react';
import { DomainSearchForm } from '../../components/shared';
import { useDomain, type DomainAnalysisData } from '../../context/DomainContext';
import styles from './MainPages.module.css';

const fmt = (n: number) => n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1_000 ? `${(n / 1_000).toFixed(1)}K` : n.toLocaleString('es-MX');

const ITEMS_PER_PAGE = 20;

interface PageEntry {
    url: string;
    traffic: number;
    trafficPercent: number;
    keywords: number;
}

const MainPages: React.FC = () => {
    const [searchFilter, setSearchFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);

    const { analyzeDomain, isLoading: domainLoading, currentDomain, analysisData } = useDomain();
    const ad = analysisData as DomainAnalysisData | null;
    const hasData = !!ad;
    const displayDomain = ad?.domain || '';

    // ─── Use top_pages from backend API ─────────────────────────────────
    const allPages: PageEntry[] = useMemo(() => {
        if (!hasData) return [];
        const pages = ad!.tables?.top_pages || [];
        return pages.map((p: any) => ({
            url: p.url || '',
            traffic: p.estimated_traffic || 0,
            trafficPercent: p.traffic_share_percentage || 0,
            keywords: p.keywords_count || 0,
        })).sort((a: PageEntry, b: PageEntry) => b.traffic - a.traffic);
    }, [hasData, ad]);

    // ─── Filtered + Paginated ────────────────────────────────────────
    const filteredPages = useMemo(() => {
        if (!hasData) return [];
        return allPages.filter(p => p.url.toLowerCase().includes(searchFilter.toLowerCase()));
    }, [hasData, allPages, searchFilter]);

    const totalPages = Math.max(1, Math.ceil(filteredPages.length / ITEMS_PER_PAGE));
    const paginatedPages = filteredPages.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

    // Reset page when filter changes
    const handleFilterChange = (v: string) => { setSearchFilter(v); setCurrentPage(1); };

    const getPageButtons = () => {
        const btns: (number | string)[] = [];
        if (totalPages <= 7) {
            for (let i = 1; i <= totalPages; i++) btns.push(i);
        } else {
            btns.push(1);
            if (currentPage > 3) btns.push('...');
            for (let i = Math.max(2, currentPage - 1); i <= Math.min(totalPages - 1, currentPage + 1); i++) btns.push(i);
            if (currentPage < totalPages - 2) btns.push('...');
            btns.push(totalPages);
        }
        return btns;
    };

    if (!hasData) {
        return (
            <div id="main-pages-page" className={styles.page}>
                <div style={{ textAlign: 'center', padding: '60px 20px', color: '#9ca3af', fontSize: 15 }}>
                    <p style={{ fontSize: 16, fontWeight: 600, color: '#6b7280' }}>Ingresa un dominio para ver sus páginas principales</p>
                    <div style={{ marginTop: 20, display: 'flex', justifyContent: 'center' }}>
                        <DomainSearchForm onSubmit={analyzeDomain} isLoading={domainLoading} defaultDomain={currentDomain} />
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div id="main-pages-page" className={styles.page}>
            {/* Header */}
            <div id="main-pages-header" className={styles.header}>
                <div className={styles.topBarRow1}>
                    <div className={styles.breadcrumb}>
                        <a href="/domain-analytics" style={{ textDecoration: 'none', color: 'inherit' }}>Inicio</a> <span className={styles.sep}>&gt;</span>
                        <span style={{ textDecoration: 'none', color: 'inherit' }}>SEO</span> <span className={styles.sep}>&gt;</span>
                        <span style={{ textDecoration: 'none', color: 'inherit' }}>Visión general del dominio</span> <span className={styles.sep}>&gt;</span>
                        <span style={{ color: '#3c4043' }}>Top Pages</span>
                    </div>
                </div>

                <div className={styles.domainTitle}>
                    Páginas principales:&nbsp;
                    <a href={`https://${displayDomain || 'example.com'}`} className={styles.domainLink} target="_blank" rel="noreferrer">
                        {displayDomain || '—'} <ExternalLink size={12} />
                    </a>
                </div>
            </div>

            {/* Content */}
            <div className={styles.content}>
                {/* Search row */}
                <div className={styles.searchRow}>
                    <div className={styles.searchWrap}>
                        <input
                            type="text"
                            className={styles.searchInput}
                            placeholder="Filtrar por URL"
                            value={searchFilter}
                            onChange={(e) => handleFilterChange(e.target.value)}
                        />
                        <Search className={styles.searchIcon} size={12} />
                    </div>
                </div>

                {/* Table card */}
                <div className={styles.card}>
                    <div className={styles.cardHeaderRow}>
                        <div className={styles.cardTitle}>Páginas orgánicas <span>{filteredPages.length}</span></div>
                        <button className={styles.btnExportSm} onClick={() => {
                            const headers = ['URL', 'Tráfico', 'Tráfico (%)', 'Palabras clave'];
                            const data = filteredPages.map((p: any) => [
                                p.url || '',
                                p.traffic || 0,
                                (p.trafficPercent || 0).toFixed(2) + '%',
                                p.keywords || 0
                            ]);
                            exportToExcel(`paginas_principales_${displayDomain}`, headers, data);
                        }}>
                            <Download size={10} /> Exportar
                        </button>
                    </div>

                    <table className={styles.mainTable}>
                        <thead>
                            <tr>
                                <th style={{ width: '42%' }}>URL</th>
                                <th>Tráfico <ArrowDownWideNarrow size={9} className={styles.sortIcon} /></th>
                                <th>Tráfico, %</th>
                                <th>Palabras clave</th>
                            </tr>
                        </thead>
                        <tbody>
                            {paginatedPages.map((p: any, i: number) => {
                                const url = p.url || '';
                                const traffic = p.traffic || 0;
                                const trafficPct = p.trafficPercent || p.trafficPercent || 0;
                                const keywords = p.keywords || 0;

                                return (
                                    <tr key={i}>
                                        <td>
                                            <a href={url.startsWith('http') ? url : `https://${url}`} className={styles.urlLink} target="_blank" rel="noreferrer">
                                                {url.length > 60 ? url.substring(0, 60) + '...' : url} <ExternalLink className={styles.extIcon} size={9} />
                                            </a>
                                        </td>
                                        <td>
                                            <span className={styles.trafficVal}>{fmt(traffic)}</span>
                                        </td>
                                        <td>{trafficPct.toFixed(2).replace('.', ',')} %</td>
                                        <td>
                                            {keywords > 0 ? <span className={styles.kwCount}>{keywords}</span> : '0'}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>

                    {/* Pagination */}
                    {filteredPages.length > ITEMS_PER_PAGE && (
                        <div className={styles.pagination}>
                            <span className={styles.pageMeta}>
                                Mostrando <strong>{((currentPage - 1) * ITEMS_PER_PAGE) + 1}-{Math.min(currentPage * ITEMS_PER_PAGE, filteredPages.length)}</strong> de <strong>{filteredPages.length}</strong>
                            </span>
                            <div className={styles.pager}>
                                <button disabled={currentPage <= 1} onClick={() => setCurrentPage(p => Math.max(1, p - 1))}>◀</button>
                                {getPageButtons().map((v, i) => (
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
                    )}
                </div>
            </div>
        </div>
    );
};

export default MainPages;
