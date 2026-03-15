import React from 'react';
import type { SearchIntent } from '../../types/seo';

interface IntentBadgeProps {
    intent: SearchIntent | string;
    size?: 'sm' | 'md';
}

const intentConfig: Record<string, { bg: string; text: string; abbr: string }> = {
    Comercial: { bg: 'var(--intent-commercial-bg)', text: 'var(--intent-commercial-text)', abbr: 'C' },
    Informativa: { bg: 'var(--intent-informational-bg)', text: 'var(--intent-informational-text)', abbr: 'I' },
    Navegación: { bg: 'var(--intent-navigational-bg)', text: 'var(--intent-navigational-text)', abbr: 'N' },
    Transaccional: { bg: 'var(--intent-transactional-bg)', text: 'var(--intent-transactional-text)', abbr: 'T' },
};

// Map English intent names (from DataForSEO API) to Spanish keys
const INTENT_EN_TO_ES: Record<string, string> = {
    commercial: 'Comercial',
    informational: 'Informativa',
    navigational: 'Navegación',
    transactional: 'Transaccional',
};

const fallbackConfig = { bg: '#e5e7eb', text: '#6b7280', abbr: '?' };

const IntentBadge: React.FC<IntentBadgeProps> = ({ intent, size = 'sm' }) => {
    const resolved = INTENT_EN_TO_ES[intent] || intent;
    const config = intentConfig[resolved] || fallbackConfig;
    const isSmall = size === 'sm';

    return (
        <span
            className={`intent-badge intent-${config.abbr.toLowerCase()}`}
            style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: isSmall ? '2px 6px' : '3px 10px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: config.bg,
                color: config.text,
                fontSize: isSmall ? 11 : 12,
                fontWeight: 600,
                lineHeight: 1,
                whiteSpace: 'nowrap',
                minWidth: isSmall ? 20 : undefined,
            }}
            title={resolved}
        >
            {isSmall ? config.abbr : resolved}
        </span>
    );
};

export default IntentBadge;

