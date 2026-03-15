import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import { fetchDomainAnalysis } from '../services/api';

// ══════════════════════════════════════════════════════════════════════════
// TYPES
// ══════════════════════════════════════════════════════════════════════════

export interface DomainAnalysisData {
    analysisId: number;
    domain: string;
    overview: {
        authority_score: number;
        organic_traffic: number;
        organic_keywords: number;
        traffic_trend_pct: number;
        keywords_trend_pct: number;
    };
    charts: {
        position_distribution: Record<string, number>;
        intent_distribution: Record<string, number>;
        historical_traffic: { date: string; traffic_volume: number; keywords_count: number }[];
        country_distribution: { country_code: string; visibility_percentage: number; traffic: number }[];
    };
    tables: {
        top_keywords: {
            keyword: string;
            intent: string;
            position: number;
            search_volume: number;
            cpc: number;
            kd: number;
            traffic_volume_etv: number;
            url: string;
            serp_features: string[];
            traffic_share_percentage: number;
            last_updated: string;
            domain: string;
        }[];
        top_pages: {
            url: string;
            estimated_traffic: number;
            traffic_share_percentage: number;
            keywords_count: number;
        }[];
        top_competitors: {
            competitor_domain: string;
            competitiveness_level_pct: number;
            common_keywords: number;
            search_engine_keywords: number;
            total_traffic: number;
        }[];
    };
}

/** Persisted state for Domain Comparison page */
export interface ComparisonState {
    data: any;
    domainNames: string[];
}

/** Persisted state for Keyword Gap Analysis page */
export interface GapState {
    data: any;
    analyzedDomains: string[];
}

interface DomainContextValue {
    /** Currently analyzed domain string */
    currentDomain: string;
    /** Country used for analysis */
    currentCountry: string;
    /** Full analysis data from backend */
    analysisData: DomainAnalysisData | null;
    /** Loading state */
    isLoading: boolean;
    /** Error message */
    error: string | null;
    /** Analyze a domain */
    analyzeDomain: (domain: string, country: string) => Promise<void>;
    /** Clear current analysis */
    clearAnalysis: () => void;

    /** Persisted comparison data */
    comparisonState: ComparisonState | null;
    setComparisonState: (state: ComparisonState | null) => void;

    /** Persisted keyword gap data */
    gapState: GapState | null;
    setGapState: (state: GapState | null) => void;
}

// ══════════════════════════════════════════════════════════════════════════
// CONTEXT
// ══════════════════════════════════════════════════════════════════════════

const DomainContext = createContext<DomainContextValue | undefined>(undefined);

export function DomainProvider({ children }: { children: ReactNode }) {
    const [currentDomain, setCurrentDomain] = useState('');
    const [currentCountry, setCurrentCountry] = useState('México');
    const [analysisData, setAnalysisData] = useState<DomainAnalysisData | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Persisted states for comparison and gap pages
    const [comparisonState, setComparisonState] = useState<ComparisonState | null>(null);
    const [gapState, setGapState] = useState<GapState | null>(null);

    const analyzeDomain = useCallback(async (domain: string, country: string) => {
        if (!domain.trim()) return;

        setIsLoading(true);
        setError(null);
        setCurrentDomain(domain.trim());
        setCurrentCountry(country);

        try {
            const data = await fetchDomainAnalysis({ domain: domain.trim(), country });
            setAnalysisData(data);
        } catch (err: any) {
            setError(err.message || 'Error desconocido');
            setAnalysisData(null);
        } finally {
            setIsLoading(false);
        }
    }, []);

    const clearAnalysis = useCallback(() => {
        setCurrentDomain('');
        setAnalysisData(null);
        setError(null);
    }, []);

    return (
        <DomainContext.Provider value={{
            currentDomain,
            currentCountry,
            analysisData,
            isLoading,
            error,
            analyzeDomain,
            clearAnalysis,
            comparisonState,
            setComparisonState,
            gapState,
            setGapState,
        }}>
            {children}
        </DomainContext.Provider>
    );
}

export function useDomain() {
    const ctx = useContext(DomainContext);
    if (!ctx) throw new Error('useDomain must be used within DomainProvider');
    return ctx;
}
