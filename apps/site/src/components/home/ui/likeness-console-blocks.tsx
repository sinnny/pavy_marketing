import type { ReactNode } from 'react';
import { CircleHelp } from 'lucide-react';
import { useTranslation } from '@pavy/i18n';
import { CONVERSATION_LOG, TOP_QUESTIONS, UNANSWERED } from '../data/store';
import './likeness.css';
import './likeness-console.css';

interface CardProps {
    title: ReactNode;
    icon?: ReactNode;
    aside?: ReactNode;
    className?: string;
    children: ReactNode;
}

/** The admin's white card with a title row. */
export function ConsoleCard({ title, icon, aside, className, children }: CardProps) {
    return (
        <div className={`lk-card${className ? ` ${className}` : ''}`}>
            <div className="lk-card__head">
                {icon}
                <span className="lk-card__title">{title}</span>
                {aside && <span className="lk-card__aside">{aside}</span>}
            </div>
            {children}
        </div>
    );
}

export interface TopQuestionsProps {
    /** Row index drawn as highlighted. */
    highlightIndex?: number;
    /** Count shown for the highlighted row (e.g. 23 → 24); a change replays its flash. */
    highlightCount?: number;
    /** Rows to show from the top (default all six). */
    limit?: number;
    className?: string;
}

/** 대시보드 › 인기 질문: rank, question, frequency with a thin bar, status 답변됨 / 공백. */
export function TopQuestions({ highlightIndex, highlightCount, limit, className }: TopQuestionsProps) {
    const { t } = useTranslation('site');
    const rows = TOP_QUESTIONS.slice(0, limit ?? TOP_QUESTIONS.length);
    const max = Math.max(...TOP_QUESTIONS.map((row) => row.count), highlightCount ?? 0);
    return (
        <ConsoleCard title={t('home.operator.topQuestions')} className={`lk-tq${className ? ` ${className}` : ''}`}>
            <div className="lk-table" role="table">
                <div className="lk-tr lk-tr--head" role="row">
                    <span role="columnheader">#</span>
                    <span role="columnheader">{t('home.operator.question')}</span>
                    <span role="columnheader" className="lk-num">{t('home.operator.frequency')}</span>
                    <span role="columnheader" className="lk-center">{t('home.operator.status')}</span>
                </div>
                {rows.map((row, index) => {
                    const isHit = index === highlightIndex;
                    const count = isHit && highlightCount !== undefined ? highlightCount : row.count;
                    return (
                        <div
                            key={isHit ? `${row.question}-${count}` : row.question}
                            role="row"
                            data-question-row={index}
                            className={`lk-tr${isHit ? ' is-hit' : ''}`}
                        >
                            <span role="cell">
                                <i className="lk-rank">{index + 1}</i>
                            </span>
                            <span role="cell" className="lk-q">{row.question}</span>
                            <span role="cell" className="lk-freq">
                                <i className="lk-freq__bar">
                                    <i style={{ width: `${(count / max) * 100}%` }} />
                                </i>
                                <b>{count}</b>
                            </span>
                            <span role="cell" className="lk-center">
                                <i className={`lk-status lk-status--${row.status}`}>
                                    {t(row.status === 'gap' ? 'home.operator.gap' : 'home.operator.answered')}
                                </i>
                            </span>
                        </div>
                    );
                })}
            </div>
        </ConsoleCard>
    );
}

export interface UnansweredQuestionsProps {
    highlightIndex?: number;
    className?: string;
}

/** 대시보드 › 미답변 질문 with 발생 횟수. */
export function UnansweredQuestions({ highlightIndex, className }: UnansweredQuestionsProps) {
    const { t } = useTranslation('site');
    return (
        <ConsoleCard
            title={t('home.operator.unanswered')}
            icon={<CircleHelp className="lk-card__icon lk-card__icon--amber" size={16} strokeWidth={1.8} aria-hidden="true" />}
            className={`lk-un${className ? ` ${className}` : ''}`}
        >
            <div className="lk-table" role="table">
                <div className="lk-tr lk-tr--head" role="row">
                    <span role="columnheader">{t('home.operator.question')}</span>
                    <span role="columnheader" className="lk-num">{t('home.operator.occurrences')}</span>
                </div>
                {UNANSWERED.map((row, index) => (
                    <div
                        key={row.question}
                        role="row"
                        data-question-row={index}
                        className={`lk-tr${index === highlightIndex ? ' is-hit' : ''}`}
                    >
                        <span role="cell" className="lk-q">{row.question}</span>
                        <span role="cell" className="lk-num"><b>{row.count}</b></span>
                    </div>
                ))}
            </div>
        </ConsoleCard>
    );
}

export interface ConversationListProps {
    /** Row drawn as selected (0 is the sample conversation). */
    selectedIndex?: number;
    className?: string;
}

/** 대화 로그 with the "보관: 90일" badge; four rows, the first is the sample conversation. */
export function ConversationList({ selectedIndex, className }: ConversationListProps) {
    const { t } = useTranslation('site');
    return (
        <ConsoleCard
            title={t('home.operator.conversations')}
            aside={<i className="lk-badge">{t('home.operator.retention')}</i>}
            className={`lk-cl${className ? ` ${className}` : ''}`}
        >
            <div className="lk-table" role="table">
                {CONVERSATION_LOG.map((row, index) => (
                    <div
                        key={`${row.time}-${row.first}`}
                        role="row"
                        data-conversation-row={index}
                        className={`lk-tr${index === selectedIndex ? ' is-hit' : ''}`}
                    >
                        <span role="cell" className="lk-cl__time">{row.time}</span>
                        <span role="cell" className="lk-cl__path"><i>{row.path}</i></span>
                        <span role="cell" className="lk-cl__count"><i>{row.messages}</i></span>
                        <span role="cell" className="lk-cl__first">“{row.first}”</span>
                    </div>
                ))}
            </div>
        </ConsoleCard>
    );
}
