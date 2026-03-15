import React from 'react';

interface TrendSparklineProps {
    data: number[];
    width?: number;
    height?: number;
    barColor?: string;
    highlightLast?: boolean;
}

const TrendSparkline: React.FC<TrendSparklineProps> = ({
    data,
    width = 80,
    height = 28,
    barColor = 'var(--info-500)',
    highlightLast = true,
}) => {
    if (!data || data.length === 0) return null;

    const max = Math.max(...data, 1);
    const barWidth = Math.max(2, (width - (data.length - 1) * 1.5) / data.length);
    const gap = 1.5;

    return (
        <svg className="trend-sparkline" width={width} height={height} style={{ flexShrink: 0 }}>
            {data.map((val, i) => {
                const barH = Math.max(1.5, (val / max) * (height - 2));
                const x = i * (barWidth + gap);
                const y = height - barH;
                const isLast = highlightLast && i === data.length - 1;

                return (
                    <rect
                        key={i}
                        className="trend-bar"
                        x={x}
                        y={y}
                        width={barWidth}
                        height={barH}
                        rx={1}
                        fill={isLast ? 'var(--primary-600)' : barColor}
                        opacity={isLast ? 1 : 0.65}
                    />
                );
            })}
        </svg>
    );
};

export default TrendSparkline;
