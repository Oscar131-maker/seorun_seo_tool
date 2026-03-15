import React from 'react';

interface DonutChartProps {
    segments: { label: string; value: number; color: string }[];
    size?: number;
    strokeWidth?: number;
    showCenter?: boolean;
    centerText?: string;
}

const DonutChart: React.FC<DonutChartProps> = ({
    segments,
    size = 72,
    strokeWidth = 12,
    showCenter = true,
    centerText,
}) => {
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    let currentOffset = 0;

    return (
        <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size}>
            {/* Background circle */}
            <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="#e0e3e8"
                strokeWidth={strokeWidth}
            />
            {/* Segments */}
            {segments.map((seg, i) => {
                const segLen = (seg.value / 100) * circumference;
                const offset = -circumference / 4 + currentOffset;
                currentOffset += segLen;
                return (
                    <circle
                        key={i}
                        cx={size / 2}
                        cy={size / 2}
                        r={radius}
                        fill="none"
                        stroke={seg.color}
                        strokeWidth={strokeWidth}
                        strokeDasharray={`${segLen} ${circumference - segLen}`}
                        strokeDashoffset={-offset}
                        style={{ transition: 'stroke-dasharray 0.4s ease, stroke-dashoffset 0.4s ease' }}
                    />
                );
            })}
            {/* Inner white circle */}
            {showCenter && (
                <circle cx={size / 2} cy={size / 2} r={radius - strokeWidth / 2 - 2} fill="#fff" />
            )}
            {/* Center text */}
            {centerText && (
                <text
                    x={size / 2}
                    y={size / 2}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="#1c1c1c"
                    fontSize={size * 0.18}
                    fontWeight={700}
                >
                    {centerText}
                </text>
            )}
        </svg>
    );
};

export default DonutChart;
