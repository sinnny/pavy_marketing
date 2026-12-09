import type { ReactNode } from 'react';
import {
    BookOpen,
    Box,
    ChartColumn,
    ChevronDown,
    Code,
    CreditCard,
    Globe,
    Bell,
    LayoutGrid,
    Menu,
    MessageSquare,
    MessagesSquare,
    Settings,
    SlidersVertical,
    Users,
    type LucideIcon,
} from 'lucide-react';
import { PavyLogo } from '@pavy/ui';
import { STORE } from '../data/store';
import { SampleTag } from './SampleTag';
import './likeness.css';
import './likeness-console.css';
import './likeness-console-parts.css';

export { TopQuestions, UnansweredQuestions, ConversationList, ConsoleCard } from './likeness-console-blocks';
export { ConversationDetail, EvidenceCard, EvidencePanel } from './likeness-console-detail';
export { FunnelBars, PeakHeatmap } from './likeness-console-charts';

export type ConsoleNavKey =
    | 'dashboard'
    | 'analytics'
    | 'productPages'
    | 'chatbotTest'
    | 'widget'
    | 'integration'
    | 'conversations'
    | 'reviewInsights'
    | 'workspace'
    | 'team'
    | 'billing';

interface NavItem {
    key: ConsoleNavKey;
    label: string;
    icon: LucideIcon;
}

/** The admin sidebar (`apps/admin/src/app/layouts/MainLayout.tsx` navGroups), in Korean. */
const NAV_GROUPS: readonly { label: string; items: readonly NavItem[] }[] = [
    {
        label: '개요',
        items: [
            { key: 'dashboard', label: '대시보드', icon: LayoutGrid },
            { key: 'analytics', label: '분석', icon: ChartColumn },
        ],
    },
    {
        label: 'AI 어시스턴트',
        items: [
            { key: 'productPages', label: '제품 페이지', icon: Box },
            { key: 'chatbotTest', label: '챗봇 테스트', icon: MessagesSquare },
            { key: 'widget', label: '위젯', icon: SlidersVertical },
            { key: 'integration', label: '연동', icon: Code },
        ],
    },
    {
        label: '고객 인사이트',
        items: [
            { key: 'conversations', label: '대화', icon: MessageSquare },
            { key: 'reviewInsights', label: '리뷰 인사이트', icon: BookOpen },
        ],
    },
    {
        label: '워크스페이스',
        items: [
            { key: 'workspace', label: '워크스페이스', icon: Settings },
            { key: 'team', label: '팀', icon: Users },
            { key: 'billing', label: '결제', icon: CreditCard },
        ],
    },
];

export interface ConsoleLikenessProps {
    /** Highlighted sidebar item. */
    active?: ConsoleNavKey;
    /** Icon-only sidebar (no group or item labels). */
    compact?: boolean;
    /** No sidebar at all (mobile). */
    hideSidebar?: boolean;
    /** Page title above the content, e.g. 대시보드 or 대화 로그. */
    title?: ReactNode;
    /** Shows the "예시 데이터" tag in the top bar (once per console). */
    sampleTag?: boolean;
    className?: string;
    /** The content slot: put the exported blocks here. */
    children?: ReactNode;
}

function Sidebar({ active, compact }: { active?: ConsoleNavKey; compact: boolean }) {
    return (
        <div className="lk-c-side">
            <div className="lk-c-logo">
                <PavyLogo variant={compact ? 'icon' : 'horizontal'} size="sm" theme="light" />
                {!compact && <Menu size={18} strokeWidth={1.6} className="lk-c-faint" aria-hidden="true" />}
            </div>
            <div className="lk-c-ws">
                <i className="lk-c-ws__mark">오</i>
                {!compact && (
                    <span>
                        <small>워크스페이스</small>
                        <b>{STORE.name}</b>
                    </span>
                )}
            </div>
            <nav className="lk-c-nav" aria-hidden="true">
                {NAV_GROUPS.map((group) => (
                    <div key={group.label} className="lk-c-group">
                        {!compact && <div className="lk-c-group__label">{group.label}</div>}
                        {group.items.map(({ key, label, icon: Icon }) => (
                            <div key={key} className={`lk-c-item${key === active ? ' is-active' : ''}`} title={label}>
                                <Icon size={17} strokeWidth={1.6} />
                                {!compact && <span>{label}</span>}
                            </div>
                        ))}
                    </div>
                ))}
            </nav>
        </div>
    );
}

/** The operator console chrome (light), with a content slot for the exported blocks. */
export function ConsoleLikeness({
    active = 'dashboard',
    compact = false,
    hideSidebar = false,
    title,
    sampleTag = true,
    className,
    children,
}: ConsoleLikenessProps) {
    const mods = `${compact ? ' lk-c--compact' : ''}${hideSidebar ? ' lk-c--bare' : ''}`;
    return (
        <div className={`lk-c${mods}${className ? ` ${className}` : ''}`}>
            {!hideSidebar && <Sidebar active={active} compact={compact} />}
            <div className="lk-c-main">
                <div className="lk-c-top">
                    {hideSidebar && <PavyLogo variant="horizontal" size="sm" theme="light" />}
                    {sampleTag && <SampleTag tone="light" />}
                    <span className="lk-c-top__tools" aria-hidden="true">
                        <Globe size={17} strokeWidth={1.6} />
                        <Bell size={17} strokeWidth={1.6} />
                        <i className="lk-c-avatar">OS</i>
                        <ChevronDown size={14} strokeWidth={1.6} />
                    </span>
                </div>
                <div className="lk-c-content">
                    {title && <div className="lk-c-title">{title}</div>}
                    {children}
                </div>
            </div>
        </div>
    );
}
