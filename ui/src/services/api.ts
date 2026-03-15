/**
 * API Service — Connects the React frontend to the FastAPI backend.
 */

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

/**
 * Helper to get Auth Headers
 */
function getAuthHeaders(): Record<string, string> {
    const token = localStorage.getItem('auth_token');
    return token ? { 'Authorization': `Bearer ${token}` } : {};
}

interface KeywordResearchRequest {
    keyword: string;
    country: string;
    language: string;
}

/**
 * Execute a full keyword research query.
 */
export async function fetchKeywordResearch(params: KeywordResearchRequest) {
    const response = await fetch(`${API_BASE}/keywords/research`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify(params),
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Error de red' }));
        throw new Error(error.detail || `Error ${response.status}`);
    }

    return response.json();
}

/**
 * Get search history.
 */
export async function fetchSearchHistory(limit = 20) {
    const response = await fetch(`${API_BASE}/keywords/history?limit=${limit}`, {
        headers: { ...getAuthHeaders() }
    });
    if (!response.ok) throw new Error('Error al obtener historial');
    return response.json();
}

/**
 * Get a saved search by ID.
 */
export async function fetchSearchById(searchId: number) {
    const response = await fetch(`${API_BASE}/keywords/search/${searchId}`, {
        headers: { ...getAuthHeaders() }
    });
    if (!response.ok) throw new Error('Búsqueda no encontrada');
    return response.json();
}

/**
 * Health check.
 */
export async function checkApiHealth() {
    try {
        const response = await fetch(`${API_BASE}/health`);
        return response.ok;
    } catch {
        return false;
    }
}

/**
 * Refresh a single keyword's data.
 */
export async function refreshKeyword(params: KeywordResearchRequest) {
    const response = await fetch(`${API_BASE}/keywords/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify(params),
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Error de red' }));
        throw new Error(error.detail || `Error ${response.status}`);
    }

    return response.json();
}

// ────────────────────────────────────────────────────────────────
// COMPETITIVE ANALYSIS API
// ────────────────────────────────────────────────────────────────

interface DomainAnalysisRequest {
    domain: string;
    country: string;
}

interface DomainComparisonRequest {
    main_domain: string;
    competitors: string[];
    country: string;
}

interface KeywordGapRequest {
    main_domain: string;
    competitors: string[];
    country: string;
}

/**
 * Analyze a single domain (overview, charts, tables).
 */
export async function fetchDomainAnalysis(params: DomainAnalysisRequest) {
    const response = await fetch(`${API_BASE}/domains/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify(params),
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Error de red' }));
        throw new Error(error.detail || `Error ${response.status}`);
    }

    return response.json();
}

/**
 * Retrieve a saved domain analysis by ID.
 */
export async function fetchDomainAnalysisById(analysisId: number) {
    const response = await fetch(`${API_BASE}/domains/analysis/${analysisId}`, {
        headers: { ...getAuthHeaders() }
    });
    if (!response.ok) throw new Error('Análisis no encontrado');
    return response.json();
}

/**
 * Get domain analysis history.
 */
export async function fetchDomainHistory(limit = 20) {
    const response = await fetch(`${API_BASE}/domains/history?limit=${limit}`, {
        headers: { ...getAuthHeaders() }
    });
    if (!response.ok) throw new Error('Error al obtener historial de dominios');
    return response.json();
}

/**
 * Compare multiple domains.
 */
export async function fetchDomainComparison(params: DomainComparisonRequest) {
    const response = await fetch(`${API_BASE}/domains/compare`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify(params),
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Error de red' }));
        throw new Error(error.detail || `Error ${response.status}`);
    }

    return response.json();
}

/**
 * Keyword gap analysis between a main domain and competitors.
 */
export async function fetchKeywordGap(params: KeywordGapRequest) {
    const response = await fetch(`${API_BASE}/domains/keyword-gap`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify(params),
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Error de red' }));
        throw new Error(error.detail || `Error ${response.status}`);
    }

    return response.json();
}

// ────────────────────────────────────────────────────────────────
// AUTH API
// ────────────────────────────────────────────────────────────────

export async function login(email: string, password: string) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout UX security

    try {
        const response = await fetch(`${API_BASE}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
            signal: controller.signal
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
            let errorData;
            try {
                errorData = await response.json();
            } catch (e) {
                throw new Error(`Error HTTP ${response.status}: El servidor no devolvió una respuesta válida. ¿Es correcta la URL del backend?`);
            }
            throw new Error(errorData?.detail ? (typeof errorData.detail === 'string' ? errorData.detail : JSON.stringify(errorData.detail)) : `Fallo al iniciar sesión (${response.status})`);
        }

        const contentType = response.headers.get("content-type");
        if (contentType && contentType.includes("text/html")) {
            throw new Error(`Respuesta HTML en lugar de JSON. Revisa VITE_API_URL o la configuración de rutas de tu servidor: ${API_BASE}`);
        }

        return await response.json();
    } catch (err: any) {
        if (err.name === 'AbortError') {
             throw new Error("La solicitud tardó demasiado en responder (Timeout). Revisa la conexión del backend.");
        }
        throw err;
    }
}
