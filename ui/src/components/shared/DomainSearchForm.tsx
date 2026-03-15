import { useState, useEffect, useRef } from 'react';
import { Search, ChevronDown, Loader2 } from 'lucide-react';

interface DomainSearchFormProps {
    onSubmit: (domain: string, country: string) => void;
    isLoading?: boolean;
    defaultDomain?: string;
    defaultCountry?: string;
}

import { databases as COUNTRIES } from '../../config/navigation';

const DomainSearchForm: React.FC<DomainSearchFormProps> = ({
    onSubmit,
    isLoading = false,
    defaultDomain = '',
    defaultCountry = 'México',
}) => {
    const [domain, setDomain] = useState(defaultDomain);
    const [country, setCountry] = useState(defaultCountry);
    const [showCountryDropdown, setShowCountryDropdown] = useState(false);
    const [countrySearch, setCountrySearch] = useState('');
    const dropdownRef = useRef<HTMLDivElement>(null);

    // Sync domain when navigating between pages
    useEffect(() => { if (defaultDomain) setDomain(defaultDomain); }, [defaultDomain]);

    // Close dropdown on outside click
    useEffect(() => {
        if (!showCountryDropdown) return;
        const handler = (e: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
                setShowCountryDropdown(false);
            }
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, [showCountryDropdown]);

    const selectedCountry = COUNTRIES.find(c => c.name === country) || COUNTRIES.find(c => c.name === 'México') || COUNTRIES[0];
    const filteredCountries = COUNTRIES.filter(c => c.name.toLowerCase().includes(countrySearch.toLowerCase()));

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (domain.trim() && !isLoading) {
            onSubmit(domain.trim(), country);
        }
    };

    return (
        <form onSubmit={handleSubmit} style={{
            display: 'flex',
            gap: 8,
            alignItems: 'center',
            width: '100%',
            maxWidth: 680,
        }}>
            {/* Domain input */}
            <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                flex: 1,
                border: '1.5px solid #d1d5db',
                borderRadius: 8,
                padding: '0 12px',
                height: 42,
                background: '#fff',
                transition: 'border-color 0.15s',
            }}>
                <Search size={14} color="#9ca3af" />
                <input
                    type="text"
                    value={domain}
                    onChange={(e) => setDomain(e.target.value)}
                    placeholder="Introduce un dominio (ej: ejemplo.com)"
                    spellCheck={false}
                    disabled={isLoading}
                    style={{
                        border: 'none',
                        outline: 'none',
                        fontSize: 14,
                        color: '#1a1a1a',
                        flex: 1,
                        background: 'transparent',
                        fontFamily: 'inherit',
                    }}
                />
            </div>

            {/* Country selector */}
            <div ref={dropdownRef} style={{ position: 'relative' }}>
                <button
                    type="button"
                    onClick={() => setShowCountryDropdown(!showCountryDropdown)}
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        border: '1.5px solid #d1d5db',
                        borderRadius: 8,
                        padding: '0 12px',
                        height: 42,
                        fontSize: 13,
                        fontWeight: 600,
                        color: '#374151',
                        background: '#fff',
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                        fontFamily: 'inherit',
                    }}
                >
                    <span style={{ fontSize: 16 }}>{selectedCountry.flagEmoji}</span>
                    <span style={{ textTransform: 'uppercase' }}>{selectedCountry.code}</span>
                    <ChevronDown size={11} color="#6b7280" />
                </button>

                {showCountryDropdown && (
                    <div style={{
                        position: 'absolute',
                        top: '100%',
                        right: 0,
                        marginTop: 4,
                        background: '#fff',
                        border: '1px solid #e5e7eb',
                        borderRadius: 8,
                        boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
                        zIndex: 50,
                        minWidth: 180,
                        maxHeight: 280,
                        overflowY: 'auto',
                        padding: '4px 0',
                    }}>
                        <div style={{ padding: '8px 12px', borderBottom: '1px solid #e5e7eb', position: 'sticky', top: 0, background: '#fff', zIndex: 2 }}>
                            <input
                                autoFocus
                                type="text"
                                placeholder="Buscar país..."
                                value={countrySearch}
                                onChange={(e) => setCountrySearch(e.target.value)}
                                style={{
                                    width: '100%',
                                    padding: '6px 8px',
                                    border: '1px solid #d1d5db',
                                    borderRadius: 4,
                                    fontSize: 12,
                                    outline: 'none',
                                    fontFamily: 'inherit'
                                }}
                            />
                        </div>
                        {filteredCountries.length === 0 ? (
                            <div style={{ padding: '12px', fontSize: 13, color: '#6b7280', textAlign: 'center' }}>
                                No se encontraron países
                            </div>
                        ) : (
                            filteredCountries.map(c => (
                                <button
                                    key={c.code}
                                    type="button"
                                    onClick={() => {
                                        setCountry(c.name);
                                        setShowCountryDropdown(false);
                                        setCountrySearch('');
                                    }}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 8,
                                        width: '100%',
                                        padding: '8px 14px',
                                        border: 'none',
                                        background: c.name === country ? '#f3f4f6' : 'transparent',
                                        cursor: 'pointer',
                                        fontSize: 13,
                                        color: '#374151',
                                        fontFamily: 'inherit',
                                        textAlign: 'left',
                                    }}
                                >
                                    <span style={{ fontSize: 16 }}>{c.flagEmoji}</span>
                                    {c.name}
                                </button>
                            ))
                        )}
                    </div>
                )}
            </div>

            {/* Submit button */}
            <button
                type="submit"
                disabled={isLoading || !domain.trim()}
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    background: isLoading ? '#93c5fd' : '#3b82f6',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 8,
                    padding: '0 20px',
                    height: 42,
                    fontSize: 14,
                    fontWeight: 600,
                    cursor: isLoading ? 'not-allowed' : 'pointer',
                    fontFamily: 'inherit',
                    transition: 'background 0.15s',
                    whiteSpace: 'nowrap',
                }}
            >
                {isLoading ? (
                    <>
                        <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
                        Analizando...
                    </>
                ) : (
                    'Analizar'
                )}
            </button>

            {/* Keyframe for spinner */}
            <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
        </form>
    );
};

export default DomainSearchForm;
