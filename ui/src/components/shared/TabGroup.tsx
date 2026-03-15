import React, { useState } from 'react';

interface TabGroupProps {
    tabs: readonly string[] | string[];
    activeIndex?: number;
    onTabChange?: (index: number) => void;
    variant?: 'underline' | 'button' | 'pill';
    size?: 'sm' | 'md';
    className?: string;
}

const TabGroup: React.FC<TabGroupProps> = ({
    tabs,
    activeIndex: controlledIndex,
    onTabChange,
    variant = 'underline',
    size = 'md',
    className,
}) => {
    const [internalIndex, setInternalIndex] = useState(0);
    const activeIndex = controlledIndex ?? internalIndex;

    const handleClick = (index: number) => {
        setInternalIndex(index);
        onTabChange?.(index);
    };

    const baseStyle: React.CSSProperties = {
        display: 'flex',
        gap: variant === 'underline' ? 0 : undefined,
        borderBottom: variant === 'underline' ? '2px solid #e0e3e8' : undefined,
        overflow: variant === 'button' ? 'hidden' : undefined,
        border: variant === 'button' ? '1px solid #c5cad3' : undefined,
        borderRadius: variant === 'button' ? 4 : undefined,
    };

    const getTabStyle = (index: number): React.CSSProperties => {
        const isActive = index === activeIndex;
        const padding = size === 'sm' ? '5px 12px' : '10px 16px';
        const fontSize = size === 'sm' ? 12.5 : 13;

        if (variant === 'underline') {
            return {
                padding,
                fontSize,
                color: isActive ? '#1a73e8' : '#5f6368',
                cursor: 'pointer',
                borderBottom: isActive ? '2px solid #1a73e8' : '2px solid transparent',
                marginBottom: -2,
                fontWeight: isActive ? 500 : 400,
                userSelect: 'none',
                whiteSpace: 'nowrap',
                background: 'transparent',
                border: 'none',
                borderBottomWidth: 2,
                borderBottomStyle: 'solid',
                borderBottomColor: isActive ? '#1a73e8' : 'transparent',
                fontFamily: 'inherit',
                transition: 'color 0.15s, border-color 0.15s',
            };
        }

        if (variant === 'button') {
            return {
                padding: size === 'sm' ? '5px 12px' : '6px 14px',
                fontSize,
                background: isActive ? '#e8f0fe' : '#fff',
                color: isActive ? '#1a73e8' : '#3c4043',
                fontWeight: isActive ? 500 : 400,
                cursor: 'pointer',
                borderRight: index < tabs.length - 1 ? '1px solid #c5cad3' : 'none',
                border: 'none',
                borderRightWidth: index < tabs.length - 1 ? 1 : 0,
                borderRightStyle: 'solid',
                borderRightColor: '#c5cad3',
                fontFamily: 'inherit',
                whiteSpace: 'nowrap',
                transition: 'background 0.15s, color 0.15s',
            };
        }

        // pill
        return {
            padding: '6px 16px',
            fontSize,
            background: isActive ? '#1a73e8' : '#f8f9fa',
            color: isActive ? '#fff' : '#3c4043',
            fontWeight: isActive ? 500 : 400,
            cursor: 'pointer',
            borderRadius: 20,
            border: isActive ? '1px solid #1a73e8' : '1px solid #e0e3e8',
            fontFamily: 'inherit',
            whiteSpace: 'nowrap',
            transition: 'all 0.15s',
        };
    };

    return (
        <div className={className} style={baseStyle}>
            {tabs.map((tab, i) => (
                <button
                    key={i}
                    onClick={() => handleClick(i)}
                    style={getTabStyle(i)}
                    onMouseEnter={(e) => {
                        if (i !== activeIndex) {
                            if (variant === 'underline') (e.target as HTMLElement).style.color = '#1c1c1c';
                            if (variant === 'button') (e.target as HTMLElement).style.background = '#f8f9fa';
                        }
                    }}
                    onMouseLeave={(e) => {
                        if (i !== activeIndex) {
                            if (variant === 'underline') (e.target as HTMLElement).style.color = '#5f6368';
                            if (variant === 'button') (e.target as HTMLElement).style.background = '#fff';
                        }
                    }}
                >
                    {tab}
                </button>
            ))}
        </div>
    );
};

export default TabGroup;
