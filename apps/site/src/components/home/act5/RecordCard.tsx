import type { CSSProperties, ReactNode } from 'react';
import { Check, ClipboardList, Sparkles } from 'lucide-react';
import { useTranslation } from '@pavy/i18n';
import { COMPARE, RECORD_STATUSES } from './act5-data';
import './act5-card.css';

interface RecordCardProps {
    /** Scene step from recordStep(): 0 추천 개선 … 2–6 개선 기록 by status … 7 전후 비교. */
    step: number;
}

interface CollapseProps {
    open: boolean;
    children: ReactNode;
}

/** Opens and closes its content by height (CSS grid rows), so the card visibly grows into a record. */
function Collapse({ open, children }: CollapseProps) {
    return (
        <div className="a5-collapse" data-open={open} aria-hidden={!open}>
            <div className="a5-collapse__inner">{children}</div>
        </div>
    );
}

interface RollProps {
    labels: readonly string[];
    index: number;
    className?: string;
}

/** Labels stacked in one cell; the visible one rolls up into place, like the sentences in scene 1. */
function Roll({ labels, index, className }: RollProps) {
    return (
        <span className={`a5-roll${className ? ` ${className}` : ''}`} style={{ '--i': index } as CSSProperties}>
            {labels.map((label, k) => (
                <span key={label} className="a5-roll__item" style={{ '--k': k } as CSSProperties} aria-hidden={k !== index}>{label}</span>
            ))}
        </span>
    );
}

/** One card that is first a 추천 개선 and then the same card as a 개선 기록 moving through its statuses. */
export default function RecordCard({ step }: RecordCardProps) {
    const { t } = useTranslation('site');
    const isRecord = step >= 2;
    const status = Math.min(Math.max(step - 2, 0), RECORD_STATUSES.length - 1);
    const isDone = isRecord && status === RECORD_STATUSES.length - 1;
    const statusLabels = RECORD_STATUSES.map((key) => t(`home.improve.statuses.${key}`));

    return (
        <article className="a5-card" data-record={isRecord} data-done={isDone} data-pressed={step === 1}>
            <header className="a5-card__head">
                <span className="a5-card__icon" aria-hidden="true">
                    <Sparkles size={15} strokeWidth={2} className="a5-card__icon-a" />
                    <ClipboardList size={15} strokeWidth={2} className="a5-card__icon-b" />
                </span>
                <Roll className="a5-card__kind" labels={[t('home.improve.recommend'), t('home.improve.recordTitle')]} index={isRecord ? 1 : 0} />
                <span className="a5-status" data-show={isRecord}>
                    <Check size={13} strokeWidth={2.5} className="a5-status__check" aria-hidden="true" />
                    <Roll labels={statusLabels} index={status} />
                </span>
            </header>

            <div className="a5-field a5-field--lead">
                <Collapse open={isRecord}><p className="a5-field__label">{t('home.improve.fields.change')}</p></Collapse>
                <p className="a5-field__value">{t('home.improve.sample.change')}</p>
            </div>
            <Collapse open={!isRecord}>
                <p className="a5-card__basis">{t('home.improve.basis')}</p>
            </Collapse>
            <Collapse open={isRecord}>
                <div className="a5-field">
                    <p className="a5-field__label">{t('home.improve.fields.hypothesis')}</p>
                    <p className="a5-field__value">{t('home.improve.sample.hypothesis')}</p>
                </div>
            </Collapse>
            <div className="a5-field a5-field--reason">
                <Collapse open={isRecord}><p className="a5-field__label">{t('home.improve.fields.reason')}</p></Collapse>
                <p className="a5-field__value t-num">{t('home.improve.sample.reason')}</p>
            </div>

            <Collapse open={!isRecord}>
                <div className="a5-card__action"><span className="a5-card__btn">{t('home.improve.record')}</span></div>
            </Collapse>
            <Collapse open={step >= 7}>
                <div className="a5-compare">
                    <p className="a5-compare__label">{t('home.improve.compare')}</p>
                    <p className="a5-compare__row">
                        <span>{COMPARE.metric}</span>
                        <span className="a5-compare__nums t-num">{COMPARE.before} <span aria-hidden="true">→</span> {COMPARE.after}</span>
                    </p>
                </div>
            </Collapse>
        </article>
    );
}
