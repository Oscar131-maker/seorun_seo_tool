import React, { useState } from 'react';

interface MonthlySearch {
    year: number;
    month: number;
    search_volume: number;
}

interface TrendBarChartProps {
    data: MonthlySearch[];
    width?: number;
    height?: number;
}

const MONTH_NAMES = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

const fmtVol = (n: number): string => {
    if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace('.0', '') + 'M';
    if (n >= 1_000) return (n / 1_000).toFixed(1).replace('.0', '') + 'K';
    return n.toLocaleString('es-ES');
};

const TrendBarChart: React.FC<TrendBarChartProps> = ({
    data,
    width = 280,
    height = 120,
}) => {
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

    // Sort by month ascending (Jan → Dec)
    const sorted = [...data].sort((a, b) => a.month - b.month);
    const maxVol = Math.max(...sorted.map(d => d.search_volume), 1);
    const barCount = sorted.length;
    const barGap = 3;
    const barWidth = Math.max(4, (width - barGap * (barCount - 1)) / barCount);
    const chartPadding = { top: 8, bottom: 20, left: 0, right: 0 };
    const chartHeight = height - chartPadding.top - chartPadding.bottom;

    return (
        <div className="trend-chart" style={{ position: 'relative', width, userSelect: 'none' }}>
            <svg
                className="trend-chart-svg"
                width={width}
                height={height}
                viewBox={`0 0 ${width} ${height}`}
                style={{ display: 'block' }}
            >
                {sorted.map((d, i) => {
                    const barH = (d.search_volume / maxVol) * chartHeight;
                    const x = i * (barWidth + barGap);
                    const y = chartPadding.top + (chartHeight - barH);
                    const isHovered = hoveredIndex === i;

                    return (
                        <g key={d.month}>
                            {/* Invisible wider hit area */}
                            <rect
                                x={x - barGap / 2}
                                y={0}
                                width={barWidth + barGap}
                                height={height}
                                fill="transparent"
                                onMouseEnter={() => setHoveredIndex(i)}
                                onMouseLeave={() => setHoveredIndex(null)}
                                style={{ cursor: 'pointer' }}
                            />
                            {/* Actual bar */}
                            <rect
                                className="trend-chart-bar"
                                x={x}
                                y={y}
                                width={barWidth}
                                height={barH}
                                rx={2}
                                ry={2}
                                fill={isHovered ? '#3B82F6' : '#93C5FD'}
                                style={{ transition: 'fill 0.15s ease' }}
                            />
                            {/* Month label */}
                            <text
                                className="trend-chart-lbl"
                                x={x + barWidth / 2}
                                y={height - 4}
                                textAnchor="middle"
                                fontSize={9}
                                fill="#94A3B8"
                                fontFamily="Inter, sans-serif"
                            >
                                {d.month}
                            </text>
                        </g>
                    );
                })}
            </svg>

            {/* Tooltip */}
            {hoveredIndex !== null && (
                <div
                    className="trend-chart-tip"
                    style={{
                        position: 'absolute',
                        bottom: height + 6,
                        left: Math.min(
                            Math.max(hoveredIndex * (barWidth + barGap) + barWidth / 2 - 60, 0),
                            width - 120
                        ),
                        width: 120,
                        background: '#1E293B',
                        color: '#F8FAFC',
                        borderRadius: 6,
                        padding: '8px 10px',
                        fontSize: 11,
                        lineHeight: 1.5,
                        boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
                        zIndex: 100,
                        pointerEvents: 'none',
                    }}
                >
                    <div style={{ fontWeight: 600, marginBottom: 2 }}>
                        Mes: {MONTH_NAMES[sorted[hoveredIndex].month - 1]}
                    </div>
                    <div>
                        Volumen: {fmtVol(sorted[hoveredIndex].search_volume)}
                    </div>
                    {/* Arrow */}
                    <div
                        style={{
                            position: 'absolute',
                            bottom: -5,
                            left: '50%',
                            marginLeft: -5,
                            width: 0,
                            height: 0,
                            borderLeft: '5px solid transparent',
                            borderRight: '5px solid transparent',
                            borderTop: '5px solid #1E293B',
                        }}
                    />
                </div>
            )}
        </div>
    );
};

export default TrendBarChart;
