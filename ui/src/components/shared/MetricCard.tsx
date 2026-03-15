import React from 'react';

interface MetricCardProps {
    title: string;
    value: string | number;
    subtitle?: string;
    children?: React.ReactNode;
    className?: string;
    id?: string;
}

const MetricCard: React.FC<MetricCardProps> = ({ title, value, subtitle, children, className, id }) => {
    return (
        <div
            id={id}
            className={`metric-card ${className || ''}`}
            style={{
                background: 'var(--white)',
                border: '1px solid var(--neutral-200)',
                borderRadius: 'var(--radius-md)',
                padding: 'var(--space-5)',
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-2)',
            }}
        >
            <span className="metric-title" style={{ fontSize: 12, color: 'var(--neutral-500)', fontWeight: 500 }}>{title}</span>
            <span className="metric-value" style={{ fontSize: 28, fontWeight: 700, color: 'var(--neutral-900)', lineHeight: 1.1 }}>
                {value}
            </span>
            {subtitle && (
                <span className="metric-subtitle" style={{ fontSize: 12, color: 'var(--neutral-400)' }}>{subtitle}</span>
            )}
            {children}
        </div>
    );
};

export default MetricCard;
