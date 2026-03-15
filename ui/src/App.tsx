import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { SearchProvider } from './context/SearchContext';
import { DomainProvider } from './context/DomainContext';
import MainLayout from './components/layout/MainLayout';
import KeywordOverviewGuard from './components/guards/KeywordOverviewGuard';
import KeywordOverviewResults from './pages/KeywordOverviewResults';
import KeywordMagicTool from './pages/KeywordMagicTool';
import KeywordHistory from './pages/KeywordHistory';
import Login from './pages/Login';

// ── Competitive Analysis Pages ─────────────────────────────────────
import DomainOverview from './pages/analisis-competencia/DomainOverview';
import OrganicPositioning from './pages/analisis-competencia/OrganicPositioning';
import MainPages from './pages/analisis-competencia/MainPages';
import DomainComparison from './pages/analisis-competencia/DomainComparison';
import KeywordGapAnalysis from './pages/analisis-competencia/KeywordGapAnalysis';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(!!localStorage.getItem('auth_token'));

  useEffect(() => {
    const handleStorageChange = () => {
      setIsAuthenticated(!!localStorage.getItem('auth_token'));
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  if (!isAuthenticated) {
    return <Login onLoginSuccess={() => setIsAuthenticated(true)} />;
  }

  return (
    <BrowserRouter>
      <SearchProvider>
        <DomainProvider>
        <Routes>
          <Route element={<MainLayout />}>
            <Route path="/" element={<Navigate to="/keyword-overview" replace />} />
            <Route path="/keyword-overview" element={<KeywordOverviewGuard />} />
            <Route path="/keyword-overview/results" element={<KeywordOverviewResults />} />
            <Route path="/keyword-magic" element={<KeywordMagicTool />} />
            <Route path="/keyword-history" element={<KeywordHistory />} />

            {/* ── Competitive Analysis ── */}
            <Route path="/domain-analytics" element={<DomainOverview />} />
            <Route path="/organic-positioning" element={<OrganicPositioning />} />
            <Route path="/main-pages" element={<MainPages />} />
            <Route path="/domain-comparison" element={<DomainComparison />} />
            <Route path="/keyword-gap-analysis" element={<KeywordGapAnalysis />} />

            {/* Fallback for other routes */}
            <Route
              path="*"
              element={
                <div style={{ padding: 40, textAlign: 'center' }}>
                  <h2 style={{ color: 'var(--neutral-500)', fontSize: 18 }}>
                    Página en construcción
                  </h2>
                  <p style={{ color: 'var(--neutral-400)', marginTop: 8, fontSize: 14 }}>
                    Esta sección se implementará próximamente.
                  </p>
                </div>
              }
            />
          </Route>
        </Routes>
        </DomainProvider>
      </SearchProvider>
    </BrowserRouter>
  );
}

export default App;

