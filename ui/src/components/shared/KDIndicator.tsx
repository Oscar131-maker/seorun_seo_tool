import React from 'react';

interface KDIndicatorProps {
    value: number;         // 0-100
    size?: number;         // px, default 64
    strokeWidth?: number;  // px, default 6
    showLabel?: boolean;
}

function getKDColor(value: number): string {
    if (value <= 14) return '#1DB954';
    if (value <= 29) return '#2EC4B6';
    if (value <= 49) return '#E2B93B';
    if (value <= 69) return '#F97316';
    if (value <= 84) return '#E8451A';
    return '#DC2626';
}

function getKDLabel(value: number): string {
    if (value <= 14) return 'Muy fácil';
    if (value <= 29) return 'Fácil';
    if (value <= 49) return 'Posible';
    if (value <= 69) return 'Difícil';
    if (value <= 84) return 'Más difícil';
    return 'Muy difícil';
}

const KDIndicator: React.FC<KDIndicatorProps> = ({
    value,
    size = 64,
    strokeWidth = 6,
    showLabel = true,
}) => {
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const progress = (value / 100) * circumference;
    const color = getKDColor(value);

    return (
        <div className="kd-indicator" style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
            <svg className="kd-ring" width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
                {/* Background circle */}
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke="var(--neutral-200)"
                    strokeWidth={strokeWidth}
                />
                {/* Progress arc */}
                <circle
                    className="kd-arc"
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke={color}
                    strokeWidth={strokeWidth}
                    strokeDasharray={`${progress} ${circumference - progress}`}
                    strokeLinecap="round"
                    style={{ transition: 'stroke-dasharray var(--transition-normal)' }}
                />
                {/* Center text */}
                <text
                    className="kd-pct"
                    x={size / 2}
                    y={size / 2}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="var(--neutral-900)"
                    fontSize={size * 0.28}
                    fontWeight={700}
                    style={{ transform: 'rotate(90deg)', transformOrigin: 'center' }}
                >
                    {value}%
                </text>
            </svg>
            {showLabel && (
                <span className="kd-label" style={{ fontSize: 11, fontWeight: 500, color, whiteSpace: 'nowrap' }}>
                    {getKDLabel(value)}
                </span>
            )}
        </div>
    );
};

export default KDIndicator;
