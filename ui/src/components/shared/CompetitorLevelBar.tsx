import React from 'react';

interface CompetitorLevelBarProps {
    value: number;  // 0-100
    width?: number;
    height?: number;
    color?: string;
}

const CompetitorLevelBar: React.FC<CompetitorLevelBarProps> = ({
    value,
    width = 70,
    height = 6,
    color = '#1a73e8',
}) => {
    return (
        <div
            style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: 3,
            }}
        >
            <div
                style={{
                    width,
                    height,
                    background: '#e0e3e8',
                    borderRadius: height / 2,
                    overflow: 'hidden',
                }}
            >
                <div
                    style={{
                        width: `${Math.min(100, value)}%`,
                        height: '100%',
                        background: color,
                        borderRadius: height / 2,
                        transition: 'width 0.3s ease',
                    }}
                />
            </div>
        </div>
    );
};

export default CompetitorLevelBar;
