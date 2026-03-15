import React, { useState } from 'react';
import { ChevronDown, X, Plus } from 'lucide-react';

interface DomainRow {
    domain: string;
    isOwn: boolean;
}

interface DomainComparisonFormProps {
    title: string;
    subtitle: string;
    buttonLabel: string;
    maxCompetitors?: number;
    defaultDomain?: string;
    onSubmit?: (domains: string[], country: string) => void;
    buttonColor?: string;
}

const DomainComparisonForm: React.FC<DomainComparisonFormProps> = ({
    title,
    subtitle,
    buttonLabel,
    maxCompetitors = 3,
    defaultDomain = 'https://octopus.mx',
    onSubmit,
    buttonColor = '#0fb9a0',
}) => {
    const [rows, setRows] = useState<DomainRow[]>([
        { domain: defaultDomain, isOwn: true },
        { domain: '', isOwn: false },
    ]);
    const [country] = useState('México');

    const addRow = () => {
        if (rows.length < maxCompetitors + 1) {
            setRows([...rows, { domain: '', isOwn: false }]);
        }
    };

    const removeRow = (index: number) => {
        if (!rows[index].isOwn) {
            setRows(rows.filter((_, i) => i !== index));
        }
    };

    const updateDomain = (index: number, value: string) => {
        const updated = [...rows];
        updated[index].domain = value;
        setRows(updated);
    };

    const handleSubmit = () => {
        const domains = rows.map(r => r.domain).filter(Boolean);
        onSubmit?.(domains, country);
    };

    return (
        <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '40px 20px',
        }}>
            <div style={{
                background: '#fff',
                borderRadius: 16,
                padding: '48px 52px 44px',
                width: '100%',
                maxWidth: 860,
                boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
            }}>
                {/* Header */}
                <h1 style={{
                    fontSize: 32,
                    fontWeight: 800,
                    color: '#111827',
                    textAlign: 'center',
                    marginBottom: 10,
                    letterSpacing: -0.5,
                }}>{title}</h1>
                <p style={{
                    fontSize: 15,
                    color: '#6b7280',
                    textAlign: 'center',
                    marginBottom: 34,
                    fontWeight: 400,
                    lineHeight: 1.5,
                }}>{subtitle}</p>

                {/* Domain Rows */}
                {rows.map((row, i) => (
                    <div key={i} style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        marginBottom: 12,
                    }}>
                        {/* Domain field */}
                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            flex: 1,
                            border: '1.5px solid #d1d5db',
                            borderRadius: 8,
                            padding: '0 12px',
                            height: 46,
                            background: '#fff',
                            transition: 'border-color 0.15s',
                        }}>
                            {row.isOwn ? (
                                <span style={{
                                    background: '#dbeafe',
                                    color: '#2563eb',
                                    fontSize: 11,
                                    fontWeight: 700,
                                    padding: '3px 8px',
                                    borderRadius: 20,
                                    whiteSpace: 'nowrap',
                                    flexShrink: 0,
                                }}>Tú</span>
                            ) : (
                                <div style={{
                                    width: 10,
                                    height: 10,
                                    borderRadius: '50%',
                                    background: '#d1d5db',
                                    flexShrink: 0,
                                }} />
                            )}
                            <input
                                type="text"
                                value={row.domain}
                                onChange={(e) => updateDomain(i, e.target.value)}
                                placeholder={row.isOwn ? '' : 'Añade un dominio'}
                                spellCheck={false}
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
                            {row.domain && (
                                <button
                                    onClick={() => row.isOwn ? updateDomain(i, '') : removeRow(i)}
                                    style={{
                                        color: '#9ca3af',
                                        cursor: 'pointer',
                                        fontSize: 13,
                                        padding: 2,
                                        background: 'none',
                                        border: 'none',
                                        lineHeight: 1,
                                    }}
                                >
                                    <X size={14} />
                                </button>
                            )}
                        </div>

                    </div>
                ))}

                {/* Bottom row */}
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginTop: 20,
                }}>
                    {rows.length < maxCompetitors + 1 && (
                        <button
                            onClick={addRow}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 6,
                                fontSize: 14,
                                fontWeight: 600,
                                color: '#2563eb',
                                cursor: 'pointer',
                                background: 'none',
                                border: 'none',
                                fontFamily: 'inherit',
                            }}
                        >
                            <Plus size={16} /> Añade hasta {maxCompetitors} competidores
                        </button>
                    )}
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginLeft: 'auto' }}>
                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 7,
                            border: '1.5px solid #d1d5db',
                            borderRadius: 8,
                            padding: '0 14px',
                            height: 46,
                            fontSize: 14,
                            fontWeight: 600,
                            color: '#374151',
                            background: '#fff',
                            cursor: 'pointer',
                        }}>
                            <span style={{ fontSize: 18 }}>🇲🇽</span>
                            {country}
                            <ChevronDown size={12} color="#6b7280" />
                        </div>
                        <button
                            onClick={handleSubmit}
                            style={{
                                background: buttonColor,
                                color: '#fff',
                                border: 'none',
                                borderRadius: 8,
                                padding: '0 28px',
                                height: 46,
                                fontSize: 15,
                                fontWeight: 700,
                                cursor: 'pointer',
                                fontFamily: 'inherit',
                                transition: 'background 0.15s',
                            }}
                        >
                            {buttonLabel}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DomainComparisonForm;
