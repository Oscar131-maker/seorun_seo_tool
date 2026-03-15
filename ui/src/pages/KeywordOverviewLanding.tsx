import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Search, BarChart3, Target, TrendingUp, Lightbulb,
    BookOpen, ListChecks, Layers, Zap, Eye, BrainCircuit, ChevronDown,
} from 'lucide-react';
import { useSearch } from '../context/SearchContext';
import { databases, languages as configLanguages } from '../config/navigation';

const features = [
    { icon: BarChart3, title: 'Volumen de búsqueda', desc: 'Descubre cuántas veces se busca una palabra clave al mes con datos regionales y globales.' },
    { icon: Target, title: 'Dificultad de palabra clave', desc: 'Evalúa lo difícil que es posicionarse en el top 10 de los resultados orgánicos de Google.' },
    { icon: TrendingUp, title: 'Tendencia', desc: 'Observa cómo ha evolucionado el interés por una palabra clave a lo largo del tiempo.' },
    { icon: Lightbulb, title: 'Ideas de palabras clave', desc: 'Obtén variaciones, preguntas y palabras clave relacionadas para expandir tu estrategia.' },
    { icon: Eye, title: 'Análisis de SERP', desc: 'Analiza quién está posicionado en la primera página y qué autoridad tienen esos dominios.' },
    { icon: Layers, title: 'Intención de búsqueda', desc: 'Clasifica las palabras clave según la intención: comercial, informativa, navegación o transaccional.' },
];

const steps = [
    { icon: Search, title: 'Introduce tu palabra clave', desc: 'Escribe la palabra clave que quieres analizar en el buscador superior.', color: 'var(--info-500)' },
    { icon: BookOpen, title: 'Explora los datos', desc: 'Revisa las métricas de volumen, dificultad, CPC, tendencia e intención de búsqueda.', color: 'var(--primary-600)' },
    { icon: ListChecks, title: 'Obtén ideas de palabras clave', desc: 'Descubre variaciones, preguntas y clusters semánticos para tu estrategia de contenidos.', color: 'var(--success-500)' },
    { icon: BrainCircuit, title: 'Analiza la competencia SERP', desc: 'Estudia los sitios webs que dominan los resultados y descubre oportunidades.', color: 'var(--warning-500)' },
];



const KeywordOverviewLanding: React.FC = () => {
    const navigate = useNavigate();
    const { performSearch } = useSearch();
    const [keyword, setKeyword] = useState('');
    const [language, setLanguage] = useState(configLanguages.find(l => l.code === 'es') || configLanguages[0]);
    const [country, setCountry] = useState(databases.find(d => d.code === 'es') || databases[0]);
    const [showLangDrop, setShowLangDrop] = useState(false);
    const [showCountryDrop, setShowCountryDrop] = useState(false);
    
    // Search states for dropdowns
    const [langSearch, setLangSearch] = useState('');
    const [countrySearch, setCountrySearch] = useState('');

    const filteredLanguages = configLanguages.filter(l => l.name.toLowerCase().includes(langSearch.toLowerCase()));
    const filteredCountries = databases.filter(c => c.name.toLowerCase().includes(countrySearch.toLowerCase()));

    const handleSearch = () => {
        if (keyword.trim()) {
            performSearch(keyword.trim(), country.name, language.name);
            navigate(`/keyword-overview/results?q=${encodeURIComponent(keyword.trim())}&country=${encodeURIComponent(country.name)}&lang=${encodeURIComponent(language.name)}`);
        }
    };

    return (
        <div id="kw-landing" className="kw-landing" style={{ maxWidth: 960, margin: '0 auto', padding: '60px 24px 80px' }}>
            {/* Hero section */}
            <div id="kw-hero" className="kw-hero" style={{ textAlign: 'center', marginBottom: 56 }}>
                <div
                    className="kw-hero-badge"
                    style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '4px 14px',
                        borderRadius: 'var(--radius-full)',
                        background: 'var(--primary-100)',
                        color: 'var(--primary-600)',
                        fontSize: 12,
                        fontWeight: 600,
                        marginBottom: 16,
                    }}
                >
                    <Zap size={14} />
                    <span className="kw-hero-badge-text">Herramienta de investigación de palabras clave</span>
                </div>
                <h1
                    id="kw-hero-title" className="kw-hero-title"
                    style={{
                        fontSize: 36, fontWeight: 800,
                        color: 'var(--neutral-900)',
                        lineHeight: 1.2, marginBottom: 12,
                        letterSpacing: -0.5,
                    }}
                >
                    Consulta la dificultad, competencia, tendencias y más
                    <br />
                    de la palabra clave con <span style={{ color: 'var(--primary-600)' }}>Visión general de palabras clave</span>
                </h1>
                <p id="kw-hero-desc" className="kw-hero-desc"
                    style={{
                        fontSize: 16, color: 'var(--neutral-500)',
                        maxWidth: 560, margin: '0 auto 28px',
                        lineHeight: 1.6,
                    }}
                >
                    Descubre métricas clave, analiza la competencia y encuentra oportunidades para posicionar tu contenido.
                </p>

                {/* Language & Country selectors */}
                <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginBottom: 16 }}>
                    {/* Language selector */}
                    <div style={{ position: 'relative' }}>
                        <button
                            onClick={() => { setShowLangDrop(!showLangDrop); setShowCountryDrop(false); }}
                            style={{
                                display: 'flex', alignItems: 'center', gap: 6,
                                padding: '8px 14px', fontSize: 13, fontWeight: 500,
                                border: '1px solid var(--neutral-300)',
                                borderRadius: 'var(--radius-md)',
                                background: 'var(--white)',
                                cursor: 'pointer',
                                color: 'var(--neutral-700)',
                            }}
                        >
                            🌐 {language.name} <ChevronDown size={14} />
                        </button>
                        {showLangDrop && (
                            <div style={{
                                position: 'absolute', top: '100%', left: 0, marginTop: 4,
                                background: 'var(--white)', border: '1px solid var(--neutral-200)',
                                borderRadius: 'var(--radius-md)', boxShadow: '0 6px 20px rgba(0,0,0,0.12)',
                                zIndex: 100, minWidth: 160, maxHeight: 300, overflowY: 'auto',
                            }}>
                                <div style={{ padding: '8px', borderBottom: '1px solid var(--neutral-200)', position: 'sticky', top: 0, background: 'var(--white)', zIndex: 2 }}>
                                    <input 
                                        autoFocus
                                        type="text" 
                                        placeholder="Buscar idioma..." 
                                        value={langSearch}
                                        onChange={(e) => setLangSearch(e.target.value)}
                                        style={{ width: '100%', padding: '6px', fontSize: 12, border: '1px solid var(--neutral-300)', borderRadius: 'var(--radius-sm)', outline: 'none' }}
                                    />
                                </div>
                                {filteredLanguages.length === 0 ? (
                                    <div style={{ padding: '12px', fontSize: 13, color: 'var(--neutral-500)', textAlign: 'center' }}>Sin resultados</div>
                                ) : (
                                    filteredLanguages.map(lang => (
                                        <button
                                            key={lang.code}
                                            onClick={() => { setLanguage(lang); setShowLangDrop(false); setLangSearch(''); }}
                                            style={{
                                                width: '100%', padding: '8px 14px', fontSize: 13,
                                                textAlign: 'left', fontWeight: language.code === lang.code ? 600 : 400,
                                                color: language.code === lang.code ? 'var(--primary-600)' : 'var(--neutral-700)',
                                                background: language.code === lang.code ? 'var(--primary-50)' : 'transparent',
                                                cursor: 'pointer',
                                            }}
                                            onMouseEnter={e => { if (language.code !== lang.code) (e.currentTarget.style.background = 'var(--neutral-50)'); }}
                                            onMouseLeave={e => { if (language.code !== lang.code) (e.currentTarget.style.background = 'transparent'); }}
                                        >
                                            {lang.name}
                                        </button>
                                    ))
                                )}
                            </div>
                        )}
                    </div>

                    {/* Country selector */}
                    <div style={{ position: 'relative' }}>
                        <button
                            onClick={() => { setShowCountryDrop(!showCountryDrop); setShowLangDrop(false); }}
                            style={{
                                display: 'flex', alignItems: 'center', gap: 6,
                                padding: '8px 14px', fontSize: 13, fontWeight: 500,
                                border: '1px solid var(--neutral-300)',
                                borderRadius: 'var(--radius-md)',
                                background: 'var(--white)',
                                cursor: 'pointer',
                                color: 'var(--neutral-700)',
                            }}
                        >
                            {country.flagEmoji} {country.name} <ChevronDown size={14} />
                        </button>
                        {showCountryDrop && (
                            <div style={{
                                position: 'absolute', top: '100%', left: 0, marginTop: 4,
                                background: 'var(--white)', border: '1px solid var(--neutral-200)',
                                borderRadius: 'var(--radius-md)', boxShadow: '0 6px 20px rgba(0,0,0,0.12)',
                                zIndex: 100, minWidth: 220, maxHeight: 300, overflowY: 'auto',
                            }}>
                                <div style={{ padding: '8px', borderBottom: '1px solid var(--neutral-200)', position: 'sticky', top: 0, background: 'var(--white)', zIndex: 2 }}>
                                    <input 
                                        autoFocus
                                        type="text" 
                                        placeholder="Buscar país..." 
                                        value={countrySearch}
                                        onChange={(e) => setCountrySearch(e.target.value)}
                                        style={{ width: '100%', padding: '6px', fontSize: 12, border: '1px solid var(--neutral-300)', borderRadius: 'var(--radius-sm)', outline: 'none' }}
                                    />
                                </div>
                                {filteredCountries.length === 0 ? (
                                    <div style={{ padding: '12px', fontSize: 13, color: 'var(--neutral-500)', textAlign: 'center' }}>Sin resultados</div>
                                ) : (
                                    filteredCountries.map(c => (
                                        <button
                                            key={c.code}
                                            onClick={() => { setCountry(c); setShowCountryDrop(false); setCountrySearch(''); }}
                                            style={{
                                                width: '100%', padding: '8px 14px', fontSize: 13,
                                                textAlign: 'left', display: 'flex', alignItems: 'center', gap: 8,
                                                fontWeight: country.code === c.code ? 600 : 400,
                                                color: country.code === c.code ? 'var(--primary-600)' : 'var(--neutral-700)',
                                                background: country.code === c.code ? 'var(--primary-50)' : 'transparent',
                                                cursor: 'pointer',
                                            }}
                                            onMouseEnter={e => { if (country.code !== c.code) (e.currentTarget.style.background = 'var(--neutral-50)'); }}
                                            onMouseLeave={e => { if (country.code !== c.code) (e.currentTarget.style.background = 'transparent'); }}
                                        >
                                            <span style={{ fontSize: 16 }}>{c.flagEmoji}</span> {c.name}
                                        </button>
                                    ))
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* Search bar */}
                <div
                    id="kw-search-bar" className="kw-search-bar"
                    style={{
                        display: 'flex', maxWidth: 600, margin: '0 auto',
                        border: '2px solid var(--neutral-300)',
                        borderRadius: 'var(--radius-lg)',
                        overflow: 'hidden', background: 'var(--white)',
                        boxShadow: 'var(--shadow-lg)',
                        transition: 'border-color var(--transition-fast)',
                    }}
                    onFocus={e => (e.currentTarget.style.borderColor = 'var(--primary-500)')}
                    onBlur={e => (e.currentTarget.style.borderColor = 'var(--neutral-300)')}
                >
                    <Search size={18} style={{ margin: '12px 0 12px 16px', color: 'var(--neutral-400)', flexShrink: 0 }} />
                    <input
                        id="kw-search-input" className="kw-search-input"
                        type="text"
                        placeholder="Introduce una palabra clave..."
                        value={keyword}
                        onChange={e => setKeyword(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleSearch()}
                        style={{ flex: 1, border: 'none', outline: 'none', padding: '12px 14px', fontSize: 15 }}
                    />
                    <button
                        id="kw-search-btn" className="kw-search-btn"
                        onClick={handleSearch}
                        style={{
                            padding: '0 28px', background: 'var(--primary-600)',
                            color: 'white', fontWeight: 600, fontSize: 14,
                            borderRadius: 0, transition: 'background var(--transition-fast)',
                        }}
                        onMouseEnter={e => (e.currentTarget.style.background = 'var(--primary-500)')}
                        onMouseLeave={e => (e.currentTarget.style.background = 'var(--primary-600)')}
                    >
                        Buscar
                    </button>
                </div>
            </div>

            {/* Features grid */}
            <div id="kw-features" className="kw-features" style={{ marginBottom: 56 }}>
                <h2
                    id="kw-features-title" className="kw-features-title"
                    style={{
                        textAlign: 'center', fontSize: 22, fontWeight: 700,
                        color: 'var(--neutral-900)', marginBottom: 8,
                    }}
                >
                    Características principales de la herramienta
                </h2>
                <p className="kw-features-desc"
                    style={{
                        textAlign: 'center', fontSize: 14,
                        color: 'var(--neutral-500)', marginBottom: 28,
                    }}
                >
                    Todo lo que necesitas para investigar palabras clave de forma profesional
                </p>
                <div
                    className="kw-features-grid"
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                        gap: 16,
                    }}
                >
                    {features.map((f, i) => (
                        <div
                            key={f.title}
                            id={`kw-feat-${i}`} className="kw-feat-card"
                            style={{
                                background: 'var(--white)',
                                border: '1px solid var(--neutral-200)',
                                borderRadius: 'var(--radius-lg)',
                                padding: 20,
                                transition: 'box-shadow var(--transition-normal), transform var(--transition-normal)',
                                cursor: 'default',
                            }}
                            onMouseEnter={e => {
                                e.currentTarget.style.boxShadow = 'var(--shadow-lg)';
                                e.currentTarget.style.transform = 'translateY(-2px)';
                            }}
                            onMouseLeave={e => {
                                e.currentTarget.style.boxShadow = 'none';
                                e.currentTarget.style.transform = 'none';
                            }}
                        >
                            <div
                                className="kw-feat-icon"
                                style={{
                                    width: 40, height: 40,
                                    borderRadius: 'var(--radius-md)',
                                    background: 'var(--primary-100)',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    marginBottom: 12, color: 'var(--primary-600)',
                                }}
                            >
                                <f.icon size={20} />
                            </div>
                            <h3 className="kw-feat-title" style={{ fontSize: 15, fontWeight: 600, marginBottom: 6, color: 'var(--neutral-900)' }}>
                                {f.title}
                            </h3>
                            <p className="kw-feat-desc" style={{ fontSize: 13, color: 'var(--neutral-500)', lineHeight: 1.5 }}>{f.desc}</p>
                        </div>
                    ))}
                </div>
            </div>

            {/* How to use */}
            <div id="kw-steps" className="kw-steps">
                <h2
                    id="kw-steps-title" className="kw-steps-title"
                    style={{
                        textAlign: 'center', fontSize: 22, fontWeight: 700,
                        color: 'var(--neutral-900)', marginBottom: 8,
                    }}
                >
                    Cómo usar la herramienta
                </h2>
                <p className="kw-steps-desc"
                    style={{
                        textAlign: 'center', fontSize: 14,
                        color: 'var(--neutral-500)', marginBottom: 28,
                    }}
                >
                    Sigue estos simples pasos para obtener insights de cualquier palabra clave
                </p>
                <div
                    className="kw-steps-grid"
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
                        gap: 20,
                    }}
                >
                    {steps.map((s, i) => (
                        <div
                            key={s.title}
                            id={`kw-step-${i}`} className="kw-step-card"
                            style={{
                                background: 'var(--white)',
                                border: '1px solid var(--neutral-200)',
                                borderRadius: 'var(--radius-lg)',
                                padding: 24, textAlign: 'center',
                                position: 'relative',
                            }}
                        >
                            <div
                                className="kw-step-num"
                                style={{
                                    position: 'absolute', top: -10, left: 20,
                                    width: 24, height: 24,
                                    borderRadius: 'var(--radius-full)',
                                    background: s.color, color: 'white',
                                    fontSize: 12, fontWeight: 700,
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                }}
                            >
                                {i + 1}
                            </div>
                            <div
                                className="kw-step-icon"
                                style={{
                                    width: 48, height: 48,
                                    borderRadius: 'var(--radius-full)',
                                    background: `${s.color}18`,
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    margin: '0 auto 14px', color: s.color,
                                }}
                            >
                                <s.icon size={22} />
                            </div>
                            <h3 className="kw-step-title" style={{ fontSize: 14, fontWeight: 600, marginBottom: 6, color: 'var(--neutral-900)' }}>
                                {s.title}
                            </h3>
                            <p className="kw-step-desc" style={{ fontSize: 12, color: 'var(--neutral-500)', lineHeight: 1.5 }}>{s.desc}</p>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default KeywordOverviewLanding;
