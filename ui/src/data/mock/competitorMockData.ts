import type {
    DomainOverviewData,
    OrganicPositionRow,
    OrganicMetrics,
    OrganicCompetitorRow,
    MainPagesRow,
    DomainComparisonKeyword,
    DomainComparisonMetric,
    KeywordGapRow,
    KeywordGapSummary,
    StackedBarEntry,
    SearchIntent,
} from '../../types/seo';

// ══════════════════════════════════════════════════════════════════════
// 1. DOMAIN OVERVIEW — Extracted from 1_vision_general_dominio.html
// ══════════════════════════════════════════════════════════════════════

export const domainOverviewMock: DomainOverviewData = {
    domain: 'octopus.mx',
    aiSearch: {
        visibility: 21,
        mentions: 15,
        citedPages: 27,
        platforms: [
            { platform: 'ChatGPT', iconType: 'chatgpt', mentions: 2, citedPages: 17 },
            { platform: 'Vista creada con IA', iconType: 'google', mentions: 7, citedPages: 8 },
            { platform: 'Modo IA', iconType: 'google', mentions: 4, citedPages: 3 },
            { platform: 'Gemini', iconType: 'gemini', mentions: 2, citedPages: 1 },
        ],
    },
    seoMetrics: {
        row1: [
            { label: 'Authority Score', value: 31, badge: 'Buena', tooltip: 'Puntuación de Autoridad del dominio' },
            { label: 'Tráfico Orgánico', value: '3,8K', change: '-1,5 %', changeDirection: 'negative' },
            { label: 'Dominios De Ref.', value: 941 },
        ],
        row2: [
            { label: 'Palabras Clave Orgánicas', value: 649, change: '+9,1 %', changeDirection: 'positive' },
            { label: 'Backlinks', value: '11,4K' },
        ],
    },
    countryDistribution: [
        { country: 'Todo el mundo', countryCode: 'global', isGlobal: true, visibility: 21, mentions: 15 },
        { country: 'MX', countryCode: 'mx', flagEmoji: '🇲🇽', visibility: 22, mentions: 14 },
        { country: 'ES', countryCode: 'es', flagEmoji: '🇪🇸', visibility: 14, mentions: 1 },
        { country: 'AE', countryCode: 'ae', flagEmoji: '🇦🇪', visibility: 0, mentions: 0 },
    ],
    serpPositionDistribution: [
        { label: 'Orgánicas', value: 98.3, color: '#4db6f5' },
        { label: 'Resúmenes de IA', value: 0.8, color: '#ce93d8' },
        { label: 'Otras funcionalidades SERP', value: 0.9, color: '#34a853' },
    ],
    trafficChartData: [
        { date: 'mar 2024', organic: 2000, paid: 0, branded: 50 },
        { date: 'abr 2024', organic: 2500, paid: 0, branded: 55 },
        { date: 'may 2024', organic: 3200, paid: 10, branded: 60 },
        { date: 'jun 2024', organic: 4100, paid: 0, branded: 65 },
        { date: 'jul 2024', organic: 5500, paid: 10, branded: 70 },
        { date: 'ago 2024', organic: 8200, paid: 0, branded: 75 },
        { date: 'sept 2024', organic: 19300, paid: 10, branded: 80 },
        { date: 'oct 2024', organic: 14000, paid: 0, branded: 85 },
        { date: 'nov 2024', organic: 9500, paid: 0, branded: 80 },
        { date: 'dic 2024', organic: 6000, paid: 20, branded: 75 },
        { date: 'ene 2025', organic: 4200, paid: 0, branded: 60 },
        { date: 'feb 2025', organic: 3800, paid: 0, branded: 55 },
        { date: 'mar 2025', organic: 3400, paid: 10, branded: 50 },
        { date: 'abr 2025', organic: 3200, paid: 0, branded: 48 },
        { date: 'may 2025', organic: 3000, paid: 0, branded: 50 },
        { date: 'jun 2025', organic: 3100, paid: 0, branded: 52 },
        { date: 'jul 2025', organic: 2900, paid: 0, branded: 45 },
        { date: 'ago 2025', organic: 2800, paid: 10, branded: 40 },
        { date: 'sept 2025', organic: 2700, paid: 0, branded: 42 },
        { date: 'oct 2025', organic: 2600, paid: 0, branded: 45 },
        { date: 'nov 2025', organic: 2500, paid: 0, branded: 48 },
        { date: 'dic 2025', organic: 2400, paid: 0, branded: 50 },
    ],
    keywordChartData: [
        { date: 'mar 2024', top3: 25, pos4_10: 50, pos11_20: 65, pos21_50: 100, pos51_100: 130 },
        { date: 'jun 2024', top3: 80, pos4_10: 120, pos11_20: 160, pos21_50: 220, pos51_100: 280 },
        { date: 'sept 2024', top3: 200, pos4_10: 280, pos11_20: 350, pos21_50: 420, pos51_100: 480 },
        { date: 'oct 2024', top3: 150, pos4_10: 220, pos11_20: 280, pos21_50: 350, pos51_100: 400 },
        { date: 'dic 2024', top3: 80, pos4_10: 130, pos11_20: 180, pos21_50: 260, pos51_100: 320 },
        { date: 'mar 2025', top3: 60, pos4_10: 100, pos11_20: 140, pos21_50: 200, pos51_100: 280 },
        { date: 'jun 2025', top3: 55, pos4_10: 90, pos11_20: 130, pos21_50: 190, pos51_100: 260 },
        { date: 'sept 2025', top3: 50, pos4_10: 82, pos11_20: 120, pos21_50: 180, pos51_100: 250 },
        { date: 'dic 2025', top3: 45, pos4_10: 78, pos11_20: 115, pos21_50: 170, pos51_100: 240 },
    ],
    organicKeywords: [
        { keyword: 'agencia seo', intent: 'Informativa', position: 11, volume: '3,6K', cpc: 9.66, traffic: 23.68 },
        { keyword: 'agencia de mkt', intent: 'Comercial', position: 10, volume: '3,6K', cpc: 3.86, traffic: 18.42 },
        { keyword: 'agencia seo en mexico', intent: 'Comercial', position: 4, volume: 320, cpc: 0.00, traffic: 11.84 },
        { keyword: 'agencia de marketing digital mexico', intent: 'Comercial', position: 1, volume: 90, cpc: 6.45, traffic: 6.57 },
        { keyword: 'agencia seo mexico', intent: 'Comercial', position: 5, volume: 210, cpc: 0.00, traffic: 6.57 },
    ],
    intentDistribution: [
        { intent: 'Informativo', percentage: 41.7, keywords: 108, traffic: 27, color: '#4db6f5' },
        { intent: 'De navegación', percentage: 3.1, keywords: 8, traffic: 0, color: '#ce93d8' },
        { intent: 'Comercial', percentage: 44.4, keywords: 115, traffic: 55, color: '#fbbc05' },
        { intent: 'Transaccional', percentage: 10.8, keywords: 28, traffic: 0, color: '#34a853' },
    ],
    positionDistribution: [
        { range: '1-3', percentage: 3 },
        { range: '4-10', percentage: 18 },
        { range: '11-20', percentage: 18 },
        { range: '21-50', percentage: 55 },
        { range: '51-100', percentage: 30 },
        { range: 'SF', percentage: 1 },
    ],
    competitors: [
        { domain: 'agenciademarketing digitaltoluca.com', competitionLevel: 28, commonKeywords: 21, totalKeywords: 33 },
        { domain: 'limonconchile.com', competitionLevel: 32, commonKeywords: 22, totalKeywords: 220 },
        { domain: 'abcdigital.mx', competitionLevel: 38, commonKeywords: 27, totalKeywords: 366 },
        { domain: 'beenet.mx', competitionLevel: 28, commonKeywords: 21, totalKeywords: 70 },
        { domain: 'seoenmex ico.com', competitionLevel: 18, commonKeywords: 13, totalKeywords: 644 },
    ],
    competitionMap: [
        { domain: 'agenciademarket...', x: 200, y: 653, color: '#4db6f5' },
        { domain: 'limonconchile.c...', x: 200, y: 326, color: '#34a853' },
        { domain: 'abcdigital.mx', x: 350, y: 653, color: '#5f6368' },
        { domain: 'beenet.mx', x: 100, y: 90, color: '#e91e63' },
        { domain: 'seoenmex ico.c...', x: 650, y: 980, color: '#fbbc05' },
        { domain: 'octopus.mx', x: 200, y: 20, color: '#9c27b0' },
    ],
};

// ══════════════════════════════════════════════════════════════════════
// 2. ORGANIC POSITIONING — from 2_posicionamiento_organico_*.html
// ══════════════════════════════════════════════════════════════════════

export const organicMetricsMock: OrganicMetrics = {
    keywords: 305,
    keywordsChange: '-2,87 %',
    traffic: '2,9K',
    trafficChange: '-21,62 %',
    trafficCost: '2,8K US$',
    trafficCostChange: '-28,76 %',
};

export const organicStackedBarsMock: StackedBarEntry[] = [
    { date: '28 ene', top3: 18, pos4_10: 36, pos11_20: 42, pos21_50: 50, pos51_100: 28, serpFeatures: 4 },
    { date: '30 ene', top3: 18, pos4_10: 36, pos11_20: 40, pos21_50: 52, pos51_100: 30, serpFeatures: 4 },
    { date: '1 feb',  top3: 18, pos4_10: 34, pos11_20: 38, pos21_50: 54, pos51_100: 32, serpFeatures: 4 },
    { date: '3 feb',  top3: 16, pos4_10: 34, pos11_20: 40, pos21_50: 52, pos51_100: 34, serpFeatures: 4 },
    { date: '5 feb',  top3: 16, pos4_10: 32, pos11_20: 42, pos21_50: 50, pos51_100: 36, serpFeatures: 4 },
    { date: '7 feb',  top3: 16, pos4_10: 30, pos11_20: 44, pos21_50: 50, pos51_100: 38, serpFeatures: 4 },
    { date: '9 feb',  top3: 16, pos4_10: 30, pos11_20: 44, pos21_50: 52, pos51_100: 38, serpFeatures: 4 },
    { date: '11 feb', top3: 14, pos4_10: 28, pos11_20: 44, pos21_50: 54, pos51_100: 36, serpFeatures: 4 },
    { date: '13 feb', top3: 16, pos4_10: 30, pos11_20: 42, pos21_50: 52, pos51_100: 36, serpFeatures: 4 },
    { date: '15 feb', top3: 16, pos4_10: 32, pos11_20: 42, pos21_50: 52, pos51_100: 34, serpFeatures: 4 },
    { date: '17 feb', top3: 16, pos4_10: 30, pos11_20: 44, pos21_50: 50, pos51_100: 34, serpFeatures: 4 },
    { date: '19 feb', top3: 16, pos4_10: 30, pos11_20: 44, pos21_50: 50, pos51_100: 32, serpFeatures: 4 },
    { date: '21 feb', top3: 16, pos4_10: 32, pos11_20: 42, pos21_50: 48, pos51_100: 32, serpFeatures: 4 },
    { date: '23 feb', top3: 16, pos4_10: 32, pos11_20: 40, pos21_50: 48, pos51_100: 30, serpFeatures: 4 },
    { date: '25 feb', top3: 16, pos4_10: 32, pos11_20: 40, pos21_50: 46, pos51_100: 28, serpFeatures: 4 },
    { date: '27 feb', top3: 16, pos4_10: 32, pos11_20: 40, pos21_50: 44, pos51_100: 26, serpFeatures: 4 },
];

export const organicPositionsMock: OrganicPositionRow[] = [
    { keyword: 'octopus marketing', intents: ['Navegación'], position: 1, hasLink: true, serpFeatures: ['Sitelinks', 'Image Pack', 'Video', 'Reviews'], traffic: 576, trafficPercent: 19.75, volume: 720, kd: 29, kdLevel: 'easy', url: 'octopus.mx/', lastUpdated: '28 dic 2025' },
    { keyword: 'octopus', intents: ['Informativa'], position: 3, hasLink: false, serpFeatures: ['People Also Ask', 'Related Searches', 'Image Pack', 'Video', 'Local Pack', 'Sitelinks', 'Reviews'], traffic: 363, trafficPercent: 12.45, volume: '12,1K', kd: 38, kdLevel: 'medium', url: 'octopus.mx/', lastUpdated: '3 días' },
    { keyword: 'octopus agencia de marketing digital', intents: ['Comercial', 'Navegación'], position: 1, hasLink: true, serpFeatures: ['Sitelinks', 'Local Pack', 'Reviews'], traffic: 245, trafficPercent: 8.40, volume: 480, kd: 18, kdLevel: 'easy', url: 'octopus.mx/', lastUpdated: '28 feb 2026' },
    { keyword: 'agencia de marketing octopus', intents: ['Navegación'], position: 1, hasLink: true, serpFeatures: ['Featured Snippet', 'People Also Ask', 'Sitelinks', 'Reviews', 'Image Pack', 'Video'], traffic: 198, trafficPercent: 6.79, volume: 320, kd: 15, kdLevel: 'easy', url: 'octopus.mx/', lastUpdated: '10 feb 2026' },
    { keyword: 'agencia seo en mexico', intents: ['Comercial'], position: 4, hasLink: false, serpFeatures: ['Local Pack', 'Reviews', 'People Also Ask', 'Related Searches', 'Sitelinks'], traffic: 156, trafficPercent: 5.35, volume: 320, kd: 42, kdLevel: 'medium', url: 'octopus.mx/seo/', lastUpdated: '28 feb 2026' },
    { keyword: 'agencia de marketing digital mexico', intents: ['Comercial'], position: 1, hasLink: true, serpFeatures: ['Local Pack', 'Reviews', 'Sitelinks', 'People Also Ask', 'Video', 'Related Searches', 'Image Pack', 'Knowledge Panel'], traffic: 142, trafficPercent: 4.87, volume: 90, kd: 55, kdLevel: 'hard', url: 'octopus.mx/', lastUpdated: '28 feb 2026' },
    { keyword: 'agencia seo mexico', intents: ['Comercial'], position: 5, hasLink: false, serpFeatures: ['Local Pack', 'Reviews', 'Sitelinks', 'People Also Ask'], traffic: 128, trafficPercent: 4.39, volume: 210, kd: 48, kdLevel: 'medium', url: 'octopus.mx/seo/', lastUpdated: '15 feb 2026' },
    { keyword: 'agencia de mkt', intents: ['Comercial'], position: 10, hasLink: false, serpFeatures: ['People Also Ask', 'Local Pack', 'Reviews'], traffic: 98, trafficPercent: 3.36, volume: '3,6K', kd: 62, kdLevel: 'hard', url: 'octopus.mx/', lastUpdated: '28 feb 2026' },
    { keyword: 'octopus mx', intents: ['Navegación'], position: 1, hasLink: true, serpFeatures: ['Sitelinks', 'Knowledge Panel', 'Image Pack', 'Reviews', 'People Also Ask'], traffic: 89, trafficPercent: 3.05, volume: 170, kd: 8, kdLevel: 'easy', url: 'octopus.mx/', lastUpdated: '28 feb 2026' },
    { keyword: 'marketing digital mexico', intents: ['Informativa'], position: 18, hasLink: false, serpFeatures: ['Featured Snippet', 'People Also Ask', 'Related Searches', 'Sitelinks', 'Video', 'Image Pack'], traffic: 72, trafficPercent: 2.47, volume: '2,4K', kd: 68, kdLevel: 'hard', url: 'octopus.mx/blog/marketing-digital/', lastUpdated: '20 feb 2026' },
];

export const organicCompetitorsMock: OrganicCompetitorRow[] = [
    { domain: 'agenciademarketing digitaltoluca.com', competitionLevel: 28, commonKeywords: 21, organicKeywords: 33, organicTraffic: '653', paidKeywords: 0, paidTraffic: '0' },
    { domain: 'limonconchile.com', competitionLevel: 32, commonKeywords: 22, organicKeywords: 220, organicTraffic: '326', paidKeywords: 0, paidTraffic: '0' },
    { domain: 'abcdigital.mx', competitionLevel: 38, commonKeywords: 27, organicKeywords: 366, organicTraffic: '653', paidKeywords: 3, paidTraffic: '12' },
    { domain: 'beenet.mx', competitionLevel: 28, commonKeywords: 21, organicKeywords: 70, organicTraffic: '90', paidKeywords: 0, paidTraffic: '0' },
    { domain: 'seoenmex ico.com', competitionLevel: 18, commonKeywords: 13, organicKeywords: 644, organicTraffic: '980', paidKeywords: 5, paidTraffic: '34' },
    { domain: 'seofrog.mx', competitionLevel: 22, commonKeywords: 16, organicKeywords: 180, organicTraffic: '410', paidKeywords: 0, paidTraffic: '0' },
    { domain: 'mktdigital.com.mx', competitionLevel: 15, commonKeywords: 11, organicKeywords: 88, organicTraffic: '120', paidKeywords: 0, paidTraffic: '0' },
    { domain: 'webpositer.com', competitionLevel: 12, commonKeywords: 9, organicKeywords: 520, organicTraffic: '1,2K', paidKeywords: 12, paidTraffic: '245' },
    { domain: 'rankscience.mx', competitionLevel: 10, commonKeywords: 8, organicKeywords: 156, organicTraffic: '280', paidKeywords: 0, paidTraffic: '0' },
    { domain: 'clickmx.com', competitionLevel: 25, commonKeywords: 19, organicKeywords: 310, organicTraffic: '540', paidKeywords: 2, paidTraffic: '18' },
];

// ══════════════════════════════════════════════════════════════════════
// 3. MAIN PAGES — from 3_paginas_principales.html
// ══════════════════════════════════════════════════════════════════════
export const mainPagesMock: MainPagesRow[] = [
    { url: 'octopus.mx/', trafficPercent: 59.27, keywords: 145, traffic: 1700, trafficChange: -320, backlinks: 3403, kwMiniBar: ['#fbbc05', '#1a73e8', '#4285f4', '#74aafc', '#b8d0fd'] },
    { url: 'octopus.mx/posicionamiento-web/', trafficPercent: 38.43, keywords: 60, traffic: 1100, trafficChange: 483, backlinks: 'Mostrar', kwMiniBar: ['#fbbc05', '#1a73e8', '#4285f4', '#74aafc', '#b8d0fd'] },
    { url: 'octopus.mx/google-ads/', trafficPercent: 2.88, keywords: 19, traffic: 84, trafficChange: -7, backlinks: 'Mostrar', kwMiniBar: ['#fbbc05', '#1a73e8', '#4285f4', '#74aafc'] },
    { url: 'octopus.mx/?utm_source=Website&utm_medium=Ficha&utm_campaign=Local', trafficPercent: 0.44, keywords: 2, traffic: 13, trafficChange: -2, backlinks: 0, kwMiniBar: ['#9c27b0', '#4db6f5', '#b8d0fd'] },
    { url: 'octopus.mx/asesoria-seo/', trafficPercent: 0.27, keywords: 2, traffic: 8, trafficChange: 8, backlinks: 'Mostrar', kwMiniBar: ['#4db6f5', '#b8d0fd'] },
    { url: 'octopus.mx/creacion-de-paginas-web/', trafficPercent: 0.20, keywords: 14, traffic: 6, trafficChange: 0, backlinks: 'Mostrar', kwMiniBar: ['#fbbc05', '#1a73e8', '#4285f4', '#74aafc', '#b8d0fd'] },
    { url: 'octopus.mx/contacto/', trafficPercent: 0.13, keywords: 2, traffic: 4, trafficChange: 1, backlinks: 'Mostrar', kwMiniBar: ['#4db6f5', '#b8d0fd'] },
    { url: 'octopus.mx/unete-a-octopus/', trafficPercent: 0.13, keywords: 4, traffic: 4, trafficChange: 1, backlinks: 'Mostrar', kwMiniBar: ['#34a853'] },
    { url: 'octopus.mx/seo-internacional/', trafficPercent: 0.13, keywords: 1, traffic: 4, trafficChange: 0, backlinks: 'Mostrar', kwMiniBar: ['#fbbc05', '#4db6f5'] },
    { url: 'octopus.mx/transforma-tu-contenido-seo/', trafficPercent: 0.06, keywords: 2, traffic: 2, trafficChange: 0, backlinks: 'Mostrar', kwMiniBar: ['#4db6f5'] },
];

// ══════════════════════════════════════════════════════════════════════
// 4. DOMAIN COMPARISON — from 4_comparacion_dominios.html
// ══════════════════════════════════════════════════════════════════════

export const domainComparisonMetricsMock: DomainComparisonMetric[] = [
    { label: 'Authority Score', values: [31, 28, 42] },
    { label: 'Tráfico orgánico', values: ['3,8K', '653', '1,2K'] },
    { label: 'Palabras clave orgánicas', values: [649, 33, 366] },
    { label: 'Dominios de referencia', values: [941, 120, 580] },
    { label: 'Backlinks', values: ['11,4K', '2,1K', '8,5K'] },
    { label: 'Tráfico de pago', values: [0, 0, 12] },
    { label: 'Palabras clave de pago', values: [0, 0, 3] },
    { label: 'Coste de tráfico de pago', values: ['0', '0', '34 US$'] },
];

export const domainComparisonKeywordsMock: DomainComparisonKeyword[] = [
    { keyword: 'agencia seo', intent: 'Informativa', volume: 3600, kd: 66, cpc: 9.66, domains: [
        { domain: 'octopus.mx', position: 11, url: 'octopus.mx/', traffic: 24 },
        { domain: 'agenciademarketing digitaltoluca.com', position: 18, url: 'agenciademarketing digitaltoluca.com/', traffic: 8 },
        { domain: 'abcdigital.mx', position: 15, url: 'abcdigital.mx/seo/', traffic: 14 },
    ]},
    { keyword: 'agencia de marketing digital', intent: 'Comercial', volume: 5400, kd: 58, cpc: 3.86, domains: [
        { domain: 'octopus.mx', position: 10, url: 'octopus.mx/', traffic: 18 },
        { domain: 'agenciademarketing digitaltoluca.com', position: 8, url: 'agenciademarketing digitaltoluca.com/', traffic: 28 },
        { domain: 'abcdigital.mx', position: 22, url: 'abcdigital.mx/', traffic: 5 },
    ]},
    { keyword: 'marketing digital mexico', intent: 'Informativa', volume: 2400, kd: 68, cpc: 2.10, domains: [
        { domain: 'octopus.mx', position: 18, url: 'octopus.mx/blog/marketing-digital/', traffic: 72 },
        { domain: 'abcdigital.mx', position: 6, url: 'abcdigital.mx/blog/marketing-mexico/', traffic: 180 },
    ]},
    { keyword: 'posicionamiento web mexico', intent: 'Comercial', volume: 720, kd: 52, cpc: 5.20, domains: [
        { domain: 'octopus.mx', position: 4, url: 'octopus.mx/seo/', traffic: 156 },
        { domain: 'agenciademarketing digitaltoluca.com', position: 12, url: 'agenciademarketing digitaltoluca.com/seo/', traffic: 28 },
    ]},
    { keyword: 'seo mexico', intent: 'Comercial', volume: 1900, kd: 60, cpc: 7.80, domains: [
        { domain: 'octopus.mx', position: 5, url: 'octopus.mx/seo/', traffic: 128 },
        { domain: 'abcdigital.mx', position: 3, url: 'abcdigital.mx/seo/', traffic: 280 },
    ]},
];

// ══════════════════════════════════════════════════════════════════════
// 5. KEYWORD GAP — from 5_brechas_palabras_clave.html
// ══════════════════════════════════════════════════════════════════════

export const keywordGapSummaryMock: KeywordGapSummary[] = [
    { type: 'all', count: 482, label: 'Todas', description: 'Todas las palabras clave' },
    { type: 'shared', count: 18, label: 'Compartidas', description: 'Palabras clave que ambos dominios comparten' },
    { type: 'missing', count: 215, label: 'Faltan', description: 'Palabras clave del competidor que tú no tienes' },
    { type: 'weak', count: 12, label: 'Débiles', description: 'Palabras clave donde tu competidor te supera' },
    { type: 'strong', count: 8, label: 'Fuertes', description: 'Palabras clave donde tú superas al competidor' },
    { type: 'unique', count: 229, label: 'Sin explotar', description: 'Palabras clave únicas de tu dominio' },
];

const kgIntents: SearchIntent[] = ['Comercial', 'Informativa', 'Navegación', 'Transaccional'];

export const keywordGapRowsMock: KeywordGapRow[] = [
    { keyword: 'agencia seo', intent: 'Informativa', volume: 3600, kd: 66, cpc: 9.66, positions: [11, 18, null] },
    { keyword: 'agencia de marketing digital', intent: 'Comercial', volume: 5400, kd: 58, cpc: 3.86, positions: [10, 8, 22] },
    { keyword: 'marketing digital mexico', intent: 'Informativa', volume: 2400, kd: 68, cpc: 2.10, positions: [18, null, 6] },
    { keyword: 'posicionamiento web', intent: 'Comercial', volume: 1200, kd: 55, cpc: 5.20, positions: [4, 12, null] },
    { keyword: 'seo mexico', intent: 'Comercial', volume: 1900, kd: 60, cpc: 7.80, positions: [5, null, 3] },
    { keyword: 'diseño web mexico', intent: 'Comercial', volume: 880, kd: 45, cpc: 4.50, positions: [null, 9, 14] },
    { keyword: 'consultoria seo', intent: 'Comercial', volume: 590, kd: 42, cpc: 8.20, positions: [8, null, null] },
    { keyword: 'estrategia digital', intent: 'Informativa', volume: 1600, kd: 38, cpc: 1.80, positions: [22, 15, 8] },
    { keyword: 'branding digital', intent: 'Informativa', volume: 720, kd: 30, cpc: 2.40, positions: [null, null, 5] },
    { keyword: 'marketing de contenidos', intent: 'Informativa', volume: 2100, kd: 50, cpc: 1.50, positions: [35, 20, 12] },
    { keyword: 'publicidad en google', intent: 'Transaccional', volume: 3200, kd: 72, cpc: 12.50, positions: [null, null, 18] },
    { keyword: 'redes sociales mexico', intent: 'Informativa', volume: 1400, kd: 35, cpc: 1.20, positions: [28, null, 10] },
    { keyword: 'agencia google ads', intent: 'Comercial', volume: 480, kd: 48, cpc: 15.00, positions: [15, 22, null] },
    { keyword: 'email marketing herramientas', intent: 'Informativa', volume: 650, kd: 25, cpc: 0.80, positions: [null, 30, 7] },
    { keyword: 'optimizacion seo', intent: 'Informativa', volume: 1100, kd: 55, cpc: 3.20, positions: [12, null, 9] },
    ...Array.from({ length: 35 }, (_, i) => ({
        keyword: `keyword competencia ${i + 1}`,
        intent: kgIntents[i % 4],
        volume: Math.round(Math.random() * 5000 + 100),
        kd: Math.round(Math.random() * 80 + 10),
        cpc: parseFloat((Math.random() * 10 + 0.5).toFixed(2)),
        positions: [
            Math.random() > 0.4 ? Math.round(Math.random() * 95 + 1) : null,
            Math.random() > 0.5 ? Math.round(Math.random() * 95 + 1) : null,
            Math.random() > 0.5 ? Math.round(Math.random() * 95 + 1) : null,
        ] as (number | null)[],
    })),
];

// ══════════════════════════════════════════════════════════════════════
// TAB CONFIGURATIONS (reusable across pages)
// ══════════════════════════════════════════════════════════════════════

export const domainOverviewTabs = ['Visión general', 'Crecimiento', 'Comparación por países'] as const;
export const organicPositioningTabs = ['Visión general', 'Posiciones', 'Cambios de posición', 'Competidores', 'Temas', 'Subdominios'] as const;
export const organicSubTabs = ['Todas las posiciones', 'Orgánicas', 'Funcionalidades SERP'] as const;
export const keywordGapTabs = ['Todas', 'Compartidas', 'Faltan', 'Débiles', 'Fuertes', 'Sin explotar'] as const;

// ══════════════════════════════════════════════════════════════════════
// COUNTRY FILTERS (used in filter bars)
// ══════════════════════════════════════════════════════════════════════

export const countryFiltersMock = [
    { code: 'mx', name: 'MX', emoji: '🇲🇽', count: 305, active: true },
    { code: 'us', name: 'US', emoji: '🇺🇸', count: 218, active: false },
    { code: 'es', name: 'ES', emoji: '🇪🇸', count: 33, active: false },
];
