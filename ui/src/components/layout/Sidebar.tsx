import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { navigationConfig } from '../../config/navigation';
import {
    LayoutDashboard, Search, Key, BarChart3, Wand2, Globe, TrendingUp,
    GitCompare, Link, ClipboardCheck, Target, Building2, Leaf, FileText,
    ArrowLeftRight, Columns, Unlink, ChevronDown, ChevronRight, Clock,
} from 'lucide-react';
import type { NavItem } from '../../types/seo';

const iconMap: Record<string, React.FC<{ size?: number }>> = {
    LayoutDashboard, Search, Key, BarChart3, Wand2, Globe, TrendingUp,
    GitCompare, Link, ClipboardCheck, Target, Building2, Leaf, FileText,
    ArrowLeftRight, Columns, Unlink, Clock,
};

const Sidebar: React.FC = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [expandedSections, setExpandedSections] = useState<Set<string>>(
        new Set(['research-kw', 'kw-research'])
    );

    const toggleSection = (id: string) => {
        setExpandedSections(prev => {
            const next = new Set(prev);
            next.has(id) ? next.delete(id) : next.add(id);
            return next;
        });
    };

    const renderNavItem = (item: NavItem, depth = 0) => {
        const IconComp = iconMap[item.icon];
        const isActive = location.pathname === item.path;
        const hasChildren = item.children && item.children.length > 0;
        const isExpanded = expandedSections.has(item.id);

        return (
            <li key={item.id}>
                <button
                    id={`nav-${item.id}`} className="nav-item"
                    onClick={() => {
                        if (hasChildren) {
                            toggleSection(item.id);
                        } else {
                            navigate(item.path);
                        }
                    }}
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        width: '100%',
                        padding: `6px 12px 6px ${12 + depth * 16}px`,
                        borderRadius: 'var(--radius-sm)',
                        color: isActive ? 'var(--sidebar-text-active)' : 'var(--sidebar-text)',
                        backgroundColor: isActive ? 'var(--sidebar-active)' : 'transparent',
                        fontSize: 13,
                        fontWeight: isActive ? 600 : 400,
                        transition: 'background var(--transition-fast), color var(--transition-fast)',
                        textAlign: 'left',
                        lineHeight: 1.4,
                    }}
                    onMouseEnter={e => {
                        if (!isActive) (e.currentTarget.style.backgroundColor = 'var(--sidebar-hover)');
                    }}
                    onMouseLeave={e => {
                        if (!isActive) (e.currentTarget.style.backgroundColor = 'transparent');
                    }}
                >
                    {IconComp && <IconComp size={16} />}
                    <span className="nav-item-label" style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.label}
                    </span>
                    {hasChildren && (
                        isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />
                    )}
                </button>
                {hasChildren && isExpanded && (
                    <ul style={{ margin: 0, padding: 0 }}>
                        {item.children!.map(child => renderNavItem(child, depth + 1))}
                    </ul>
                )}
            </li>
        );
    };

    return (
        <aside
            id="sidebar" className="sidebar"
            style={{
                width: 'var(--sidebar-width)',
                minWidth: 'var(--sidebar-width)',
                height: '100%',
                backgroundColor: 'var(--sidebar-bg)',
                display: 'flex',
                flexDirection: 'column',
                zIndex: 'var(--z-sidebar)',
                overflow: 'hidden',
            }}
        >
            {/* Logo */}
            <div
                id="sidebar-logo" className="sidebar-logo"
                style={{
                    height: 'var(--header-height)',
                    display: 'flex',
                    alignItems: 'center',
                    padding: '0 16px',
                    borderBottom: '1px solid var(--sidebar-border)',
                    flexShrink: 0,
                }}
            >
                <div className="sidebar-brand" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div
                        style={{
                            width: 28,
                            height: 28,
                            borderRadius: 'var(--radius-sm)',
                            background: 'linear-gradient(135deg, var(--primary-600), var(--primary-400))',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 800,
                            fontSize: 14,
                            color: 'white',
                        }}
                    >
                        S
                    </div>
                    <span style={{ fontWeight: 700, fontSize: 16, color: 'var(--sidebar-text-active)', letterSpacing: -0.3 }}>
                        SEORUN
                    </span>
                </div>
            </div>

            {/* Navigation */}
            <nav id="sidebar-nav" className="sidebar-nav" style={{ flex: 1, overflowY: 'auto', padding: '8px 8px' }}>
                {navigationConfig.map(section => (
                    <div key={section.title} className="nav-section" style={{ marginBottom: 16 }}>
                        <span
                            className="nav-section-title"
                            style={{
                                display: 'block',
                                fontSize: 10,
                                fontWeight: 600,
                                textTransform: 'uppercase',
                                letterSpacing: '0.8px',
                                color: 'var(--sidebar-text)',
                                opacity: 0.5,
                                padding: '4px 12px',
                                marginBottom: 2,
                            }}
                        >
                            {section.title}
                        </span>
                        <ul style={{ margin: 0, padding: 0 }}>
                            {section.items.map(item => renderNavItem(item))}
                        </ul>
                    </div>
                ))}
            </nav>
        </aside>
    );
};

export default Sidebar;
