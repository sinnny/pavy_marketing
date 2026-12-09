import type { ReactNode } from 'react';
import { FileText, History, MessageSquareQuote, Store } from 'lucide-react';
import { useTranslation } from '@pavy/i18n';
import { CONVERSATION, STORE, type Evidence, type EvidenceKind, type Turn } from '../data/store';
import { ConsoleCard } from './likeness-console-blocks';
import { NotesPanel } from './likeness-panels';
import './likeness.css';
import './likeness-console-parts.css';

const KIND_KEY: Readonly<Record<EvidenceKind, string>> = {
    page: 'home.operator.kindPage',
    seller: 'home.operator.kindSeller',
    review: 'home.operator.kindReview',
};

const KIND_ICON: Readonly<Record<EvidenceKind, typeof FileText>> = {
    page: FileText,
    seller: Store,
    review: MessageSquareQuote,
};

export interface EvidenceCardProps {
    evidence: Evidence;
    /** Drawn as the card a hairline points to. */
    active?: boolean;
    className?: string;
}

/** One 답변 근거 entry: kind chip, excerpt, source line; the scent notes get their thumbnail. */
export function EvidenceCard({ evidence, active = false, className }: EvidenceCardProps) {
    const { t } = useTranslation('site');
    const Icon = KIND_ICON[evidence.kind];
    const excerpt = evidence.kind === 'review' ? `“${evidence.excerpt}”` : evidence.excerpt;
    return (
        <div className={`lk-ev${active ? ' is-active' : ''}${className ? ` ${className}` : ''}`} data-evidence={evidence.kind}>
            <div className="lk-ev__body">
                <div className="lk-ev__chips">
                    <i className={`lk-kind lk-kind--${evidence.kind}`}>
                        <Icon size={12} strokeWidth={2} aria-hidden="true" />
                        {t(KIND_KEY[evidence.kind])}
                    </i>
                    {evidence.fromImage && <i className="lk-kind lk-kind--image">{t('home.read.fromImage')}</i>}
                </div>
                <div className="lk-ev__excerpt">{excerpt}</div>
                <div className="lk-ev__source">{evidence.source}</div>
            </div>
            {evidence.noteRow && (
                <div className="lk-ev__thumb" aria-hidden="true">
                    <NotesPanel thumb highlightRow={evidence.noteRow} />
                </div>
            )}
        </div>
    );
}

export interface EvidencePanelProps {
    items: readonly Evidence[];
    /** Index of the card drawn as active. */
    activeIndex?: number;
    className?: string;
}

/** The 답변 근거 panel: a titled stack of evidence cards (operator-only). */
export function EvidencePanel({ items, activeIndex, className }: EvidencePanelProps) {
    const { t } = useTranslation('site');
    return (
        <ConsoleCard
            title={t('home.operator.evidence')}
            aside={<span className="lk-muted">{items.length}</span>}
            className={`lk-evp${className ? ` ${className}` : ''}`}
        >
            <div className="lk-evp__list">
                {items.map((item, index) => (
                    <EvidenceCard key={`${item.kind}-${item.excerpt}`} evidence={item} active={index === activeIndex} />
                ))}
            </div>
        </ConsoleCard>
    );
}

interface AnswerProps {
    turn: Turn;
    index: number;
    selected: boolean;
    onSelect?: (index: number) => void;
}

function Answer({ turn, index, selected, onSelect }: AnswerProps) {
    const { t } = useTranslation('site');
    const count = turn.evidence.length;
    const evidenceLabel = count > 0
        ? t('home.operator.evidenceCount', { count })
        : t('home.operator.evidenceNone');
    const bubble: ReactNode = <span className="lk-cd__answer">{turn.answer}</span>;
    return (
        <div className={`lk-cd__bot${selected ? ' is-selected' : ''}`} data-answer={index}>
            <i className="lk-cd__ai">AI</i>
            <div className="lk-cd__col">
                {onSelect ? (
                    <button type="button" className="lk-cd__pick" aria-pressed={selected} onClick={() => onSelect(index)}>
                        {bubble}
                    </button>
                ) : (
                    bubble
                )}
                <div className="lk-cd__meta">
                    <span>{turn.time}</span>
                    <i className="lk-cd__mode">{t('home.operator.answerMode')}</i>
                    <span className={count > 0 ? 'lk-cd__ev' : ''}>{evidenceLabel}</span>
                </div>
            </div>
        </div>
    );
}

export interface ConversationDetailProps {
    /** Answer index drawn as selected. */
    selected?: number;
    /** Makes answers buttons. */
    onSelect?: (index: number) => void;
    /** Turns shown from the top (default all three). */
    turns?: number;
    className?: string;
}

/** 대화 상세 for the sample conversation; each answer carries `data-answer={i}` for hairlines. */
export function ConversationDetail({ selected, onSelect, turns, className }: ConversationDetailProps) {
    const { t } = useTranslation('site');
    const shown = CONVERSATION.slice(0, turns ?? CONVERSATION.length);
    return (
        <ConsoleCard
            title={t('home.operator.detail')}
            icon={<History className="lk-card__icon" size={16} strokeWidth={1.8} aria-hidden="true" />}
            aside={<i className="lk-badge lk-badge--path">{STORE.productPath}</i>}
            className={`lk-cd${className ? ` ${className}` : ''}`}
        >
            <div className="lk-cd__thread">
                {shown.map((turn, index) => (
                    <div key={turn.question} className="lk-cd__turn" data-turn={index}>
                        <div className="lk-cd__user">
                            <span className="lk-cd__q">{turn.question}</span>
                            <i className="lk-cd__who">사</i>
                        </div>
                        <Answer turn={turn} index={index} selected={index === selected} onSelect={onSelect} />
                    </div>
                ))}
            </div>
        </ConsoleCard>
    );
}
