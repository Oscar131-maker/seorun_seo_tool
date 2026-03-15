import type {
    KeywordOverviewData,
    KeywordMagicRow,
    SemanticGroup,
    SearchIntent,
} from '../types/seo';

// ─── Helper: random trend array ───────────────────────────────────────
const trend = (base: number, variance: number): number[] =>
    Array.from({ length: 12 }, () =>
        Math.max(0, Math.round(base + (Math.random() - 0.5) * variance))
    );

// ─── Keyword Overview Mock ────────────────────────────────────────────
export const keywordOverviewMock: KeywordOverviewData = {
    metrics: {
        keyword: 'agencia de marketing digital',
        volume: 5400,
        kd: 66,
        kdLevel: 'Difícil',
        intent: 'Comercial',
        cpc: 2.36,
        competitionLevel: 0.28,
        trend: [4800, 5200, 5000, 5400, 5100, 5400, 5600, 5200, 5400, 5800, 5400, 5200],
        globalVolume: 27600,
        results: 398000000,
    },
    countryDistribution: [
        { countryCode: 'es', countryName: 'España', volume: 5400, flagEmoji: '🇪🇸' },
        { countryCode: 'us', countryName: 'Estados Unidos', volume: 3000, flagEmoji: '🇺🇸' },
        { countryCode: 'mx', countryName: 'México', volume: 2900, flagEmoji: '🇲🇽' },
        { countryCode: 'co', countryName: 'Colombia', volume: 1800, flagEmoji: '🇨🇴' },
        { countryCode: 'ar', countryName: 'Argentina', volume: 1300, flagEmoji: '🇦🇷' },
    ],
    variations: [
        { keyword: 'agencia de marketing digital', volume: 5400, kd: 66, intent: 'Comercial', cpc: 2.36, trend: trend(5400, 800), competitionLevel: 0.28, type: 'variation' },
        { keyword: 'agencia de marketing digital madrid', volume: 720, kd: 65, intent: 'Comercial', cpc: 3.10, trend: trend(720, 200), competitionLevel: 0.35, type: 'variation' },
        { keyword: 'agencia de marketing digital barcelona', volume: 480, kd: 62, intent: 'Comercial', cpc: 2.90, trend: trend(480, 150), competitionLevel: 0.30, type: 'variation' },
        { keyword: 'mejor agencia de marketing digital', volume: 390, kd: 58, intent: 'Comercial', cpc: 4.20, trend: trend(390, 100), competitionLevel: 0.45, type: 'variation' },
        { keyword: 'agencia de marketing digital valencia', volume: 320, kd: 50, intent: 'Comercial', cpc: 2.10, trend: trend(320, 100), competitionLevel: 0.22, type: 'variation' },
        { keyword: 'agencia de marketing digital precios', volume: 260, kd: 42, intent: 'Comercial', cpc: 3.50, trend: trend(260, 80), competitionLevel: 0.40, type: 'variation' },
    ],
    questions: [
        { keyword: 'cómo elegir una agencia de marketing digital', volume: 170, kd: 20, intent: 'Informativa', cpc: 0.80, trend: trend(170, 50), competitionLevel: 0.10, type: 'question' },
        { keyword: 'cómo encontrar clientes para una agencia de marketing digital', volume: 140, kd: 20, intent: 'Informativa', cpc: 0.50, trend: trend(140, 40), competitionLevel: 0.08, type: 'question' },
        { keyword: 'cómo crear una agencia de marketing digital', volume: 210, kd: 18, intent: 'Informativa', cpc: 0.60, trend: trend(210, 60), competitionLevel: 0.12, type: 'question' },
        { keyword: 'cómo abrir una agencia de marketing digital en colombia', volume: 90, kd: 10, intent: 'Informativa', cpc: 0.30, trend: trend(90, 30), competitionLevel: 0.05, type: 'question' },
        { keyword: 'es rentable una agencia de marketing digital', volume: 120, kd: 15, intent: 'Informativa', cpc: 0.40, trend: trend(120, 40), competitionLevel: 0.07, type: 'question' },
    ],
    relatedKeywords: [
        { keyword: 'marketing digital', volume: 74000, kd: 80, intent: 'Informativa', cpc: 1.80, trend: trend(74000, 10000), competitionLevel: 0.55, type: 'related' },
        { keyword: 'agencia seo', volume: 3200, kd: 72, intent: 'Comercial', cpc: 5.20, trend: trend(3200, 600), competitionLevel: 0.60, type: 'related' },
        { keyword: 'agencia publicidad', volume: 2800, kd: 60, intent: 'Comercial', cpc: 3.10, trend: trend(2800, 500), competitionLevel: 0.40, type: 'related' },
    ],
    clusters: [
        { clusterName: 'agencia de marketing digital', keywords: ['agencia de marketing digital', 'agencia de marketing digital madrid'], totalVolume: 6120 },
        { clusterName: 'agencia de marketing digital madrid', keywords: ['agencia de marketing digital madrid', 'agencia marketing digital madrid'], totalVolume: 1200 },
        { clusterName: 'agencias marketing barcelona', keywords: ['agencia de marketing digital barcelona', 'agencias marketing barcelona'], totalVolume: 800 },
        { clusterName: 'agencia de emat digital', keywords: ['agencia emat digital', 'emat marketing digital'], totalVolume: 350 },
    ],
    serpResults: [
        { position: 1, url: 'https://www.sortlist.es/marketing-online/espana-es', domain: 'sortlist.es', authorityScore: 39, backlinks: 109300, referringDomains: 0, searchTraffic: 33700, searchTrafficCost: 0, paidKeywords: 0, isLocalPack: false },
        { position: 2, url: 'https://neoaradice.com/agencia-marketing-digital-madrid/', domain: 'neoaradice.com', authorityScore: 34, backlinks: 4200, referringDomains: 0, searchTraffic: 4600, searchTrafficCost: 0, paidKeywords: 0 },
        { position: 3, url: 'https://www.beedigital.es/producto/agencia-marketing-digital/', domain: 'beedigital.es', authorityScore: 41, backlinks: 307400, referringDomains: 0, searchTraffic: 25800, searchTrafficCost: 0, paidKeywords: 0 },
        { position: 4, url: 'https://onlineyroffline.com/', domain: 'onlineyroffline.com', authorityScore: 18, backlinks: 1200, referringDomains: 0, searchTraffic: 1100, searchTrafficCost: 0, paidKeywords: 0 },
        { position: 5, url: 'https://www.gmedia.es/', domain: 'gmedia.es', authorityScore: 33, backlinks: 178900, referringDomains: 0, searchTraffic: 1400, searchTrafficCost: 0, paidKeywords: 0 },
        { position: 6, url: 'https://mediaclick.es/', domain: 'mediaclick.es', authorityScore: 28, backlinks: 3500, referringDomains: 0, searchTraffic: 3300, searchTrafficCost: 0, paidKeywords: 0 },
        { position: 7, url: 'https://moonmarketing.es/', domain: 'moonmarketing.es', authorityScore: 25, backlinks: 2000, referringDomains: 0, searchTraffic: 1000, searchTrafficCost: 0, paidKeywords: 0 },
        { position: 8, url: 'https://www.digitalmenta.com/', domain: 'digitalmenta.com', authorityScore: 30, backlinks: 5900, referringDomains: 0, searchTraffic: 2200, searchTrafficCost: 0, paidKeywords: 0 },
        { position: 9, url: 'https://agencia.es/', domain: 'agencia.es', authorityScore: 24, backlinks: 235500, referringDomains: 0, searchTraffic: 1100, searchTrafficCost: 0, paidKeywords: 0 },
        { position: 10, url: 'https://www.googlestone.com/', domain: 'googlestone.com', authorityScore: 29, backlinks: 322, referringDomains: 0, searchTraffic: 4622, searchTrafficCost: 0, paidKeywords: 0 },
    ],
    plaResults: [],
    adCopies: [
        {
            title: 'Marketing Digital Valencia | Empresa de asociaciones.es',
            url: 'https://asociaciones.es',
            description: 'Posicionamiento web, SEO, SEM, publicidad online y marketing para PYMEs y emprendedores. Más de 12 años de trabajo SEO nos avalan.',
        },
    ],
    adKeywordHistory: [22, 18, 20, 15, 12, 10, 8, 6, 5, 8, 10, 12],
};

// ─── Keyword Magic Tool Mock Data ─────────────────────────────────────
const intents: SearchIntent[] = ['Comercial', 'Informativa', 'Navegación', 'Transaccional'];

const magicKeywords: string[] = [
    'agencia de marketing digital',
    'agencia de marketing digital madrid',
    'agencia de marketing digital barcelona',
    'agencia de marketing digital valencia',
    'agencia de marketing digital sevilla',
    'agencia de marketing digital precios',
    'agencia de marketing digital malaga',
    'agencia de marketing digital b2b',
    'agencia de marketing digital pymes',
    'agencia de marketing digital ecommerce',
    'marketing digital agencia bilbao',
    'marketing digital agencia zaragoza',
    'agencia de marketing digital y publicidad',
    'agencia de marketing digital y diseño web',
    'servicios agencia marketing digital',
    'contratar agencia marketing digital',
    'mejor agencia de marketing digital españa',
    'top agencias de marketing digital',
    'agencia de marketing digital y redes sociales',
    'agencia de marketing digital local',
    'cómo elegir una agencia de marketing digital',
    'cuánto cobra una agencia de marketing digital',
    'qué hace una agencia de marketing digital',
    'por qué contratar una agencia de marketing digital',
    'cómo funciona una agencia de marketing digital',
    'agencia de marketing digital online',
    'agencia de marketing digital seo',
    'agencia de marketing digital sem',
    'agencia de marketing digital google ads',
    'agencia de marketing digital facebook ads',
    'agencia de marketing digital instagram',
    'agencia de marketing digital tiktok',
    'agencia de marketing digital contenido',
    'agencia de marketing digital branding',
    'agencia de marketing digital startups',
    'agencia de marketing digital internacional',
    'agencia de marketing digital especial',
    'agencia de marketing digital y posicionamiento',
    'agencia de marketing digital 360',
    'agencia de marketing digital resultados',
    'agencia de marketing digital casos de éxito',
    'agencia de marketing digital certificada',
    'agencia de marketing digital partner google',
    'agencia de marketing digital con experiencia',
    'agencia de marketing digital económica',
    'agencia de marketing digital profesional',
    'agencia de marketing digital creativa',
    'agencia de marketing digital innovadora',
    'agencia de marketing digital líder',
    'agencia de marketing digital estrategia',
    'consultoría marketing digital agencia',
    'agencia de marketing digital gratis consulta',
    'agencia de marketing digital propuesta',
    'agencia de marketing digital tarifas',
    'agencia de marketing digital presupuesto',
    'agencia de marketing digital México',
    'agencia de marketing digital Colombia',
    'agencia de marketing digital Argentina',
    'agencia de marketing digital Chile',
    'agencia de marketing digital Perú',
    'agencia de marketing digital servicios completos',
    'agencia de marketing digital full service',
    'agencia de marketing digital small business',
    'agencia de marketing digital grande empresa',
    'agencia de marketing digital automatización',
    'agencia marketing digital emailing',
    'agencia marketing digital conversión',
    'agencia marketing digital analítica web',
    'agencia marketing digital optimización',
    'agencia de marketing digital landing page',
    'agencia de marketing digital growth hacking',
    'agencia de marketing digital performance',
    'agencia de marketing digital roi',
    'agencia de marketing digital kpi',
    'agencia de marketing digital métricas',
    'agencia de marketing online',
    'agencia de publicidad digital',
    'enterprise marketing digital agencia',
    'boutique agencia marketing digital',
    'freelance vs agencia marketing digital',
    'agencia de marketing digital wordpress',
    'agencia de marketing digital shopify',
];

export const keywordMagicMock: KeywordMagicRow[] = magicKeywords.map((kw, i) => {
    const vol = Math.round(5400 * Math.pow(0.88, i) + Math.random() * 200);
    const kdVal = Math.round(Math.min(95, Math.max(5, 66 - i * 0.5 + (Math.random() - 0.5) * 30)));
    return {
        id: `kw-${i}`,
        keyword: kw,
        volume: vol,
        kd: kdVal,
        intent: intents[i % 4],
        cpc: parseFloat((Math.random() * 5 + 0.3).toFixed(2)),
        competitionLevel: parseFloat((Math.random() * 0.8 + 0.1).toFixed(2)),
        results: Math.round(Math.random() * 500000000 + 10000000),
        trend: trend(vol, vol * 0.3),
        serpFeatures: (() => {
            const pool = ['Sitelinks', 'People Also Ask', 'Image Pack', 'Video', 'Related Searches', 'Local Pack', 'Reviews', 'Knowledge Panel', 'Featured Snippet', 'Top Stories'];
            const count = Math.floor(Math.random() * 5) + 2; // 2 to 6
            const shuffled = [...pool].sort(() => Math.random() - 0.5);
            return shuffled.slice(0, count);
        })(),
        lastUpdated: '30 ene 2026',
        isExpanded: false,
    };
});

// ─── Semantic Groups ──────────────────────────────────────────────────
export const semanticGroupsMock: SemanticGroup[] = [
    { name: 'digital', count: 245, volume: 128320, isVisible: true },
    { name: 'madrid', count: 67, volume: 32400, isVisible: true },
    { name: 'barcelona', count: 45, volume: 21500, isVisible: true },
    { name: 'online', count: 38, volume: 18900, isVisible: true },
    { name: 'precios', count: 34, volume: 15200, isVisible: true },
    { name: 'seo', count: 29, volume: 14100, isVisible: true },
    { name: 'valencia', count: 22, volume: 9800, isVisible: true },
    { name: 'pymes', count: 18, volume: 7200, isVisible: true },
    { name: 'ecommerce', count: 15, volume: 6100, isVisible: true },
    { name: 'b2b', count: 12, volume: 4800, isVisible: true },
    { name: 'publicidad', count: 11, volume: 4500, isVisible: true },
    { name: 'redes sociales', count: 10, volume: 3900, isVisible: true },
    { name: 'sevilla', count: 9, volume: 3200, isVisible: true },
    { name: 'servicios', count: 8, volume: 2800, isVisible: true },
    { name: 'google ads', count: 7, volume: 2400, isVisible: true },
];
