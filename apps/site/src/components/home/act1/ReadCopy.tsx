import { Check } from 'lucide-react';
import { useTranslation } from '@pavy/i18n';
import { READ_FACTS } from '../data/store';
import './act1-read.css';

/**
 * The reading scene's copy column: headline, body, and the list "Pavy가 읽은 내용" that fills as facts
 * lift out of the page. The loop sets `data-lifted` on rows and `data-state` on the status line.
 */
export function ReadCopy() {
    const { t } = useTranslation('site');
    return (
        <div className="a1-read" data-a1="read" aria-hidden="true">
            <p className="t-eyebrow">{t('home.read.eyebrow')}</p>
            <h2 className="t-display a1-read__title">
                <span>{t('home.read.h2Line1')}</span>
                <span>{t('home.read.h2Line2')}</span>
            </h2>
            <p className="t-body a1-read__body">{t('home.read.body')}</p>
            <div className="a1-list">
                <p className="a1-list__title">{t('home.read.listTitle')}</p>
                <ul className="a1-list__rows">
                    {READ_FACTS.map((fact) => (
                        <li key={fact.key} className="a1-row" data-a1-row={fact.key} data-lifted="false">
                            <span className="a1-row__label">{t(`home.read.items.${fact.labelKey}`)}</span>
                            <span className="a1-row__value" data-a1-value="">
                                <span className="a1-row__text">{fact.value}</span>
                                {fact.fromImage && <span className="a1-row__tag">{t('home.read.fromImage')}</span>}
                            </span>
                        </li>
                    ))}
                </ul>
                <p className="a1-status" data-a1="status" data-state="idle">
                    <span className="a1-status__mark" aria-hidden="true">
                        <Check size={12} strokeWidth={2.4} />
                    </span>
                    <span className="a1-status__reading">{t('home.read.statusReading')}</span>
                    <span className="a1-status__done">{t('home.read.statusDone')}</span>
                </p>
            </div>
        </div>
    );
}

/** The facts in flight: one chip per `data-read` block, positioned by the loop. */
export function FactFlyers() {
    return (
        <div className="a1-flyers" aria-hidden="true">
            {READ_FACTS.map((fact) => (
                <div key={fact.key} className="a1-fly" data-a1-fly={fact.key} data-on="false">
                    <i className="a1-fly__dot" />
                    <span className="a1-fly__text">{fact.value}</span>
                </div>
            ))}
        </div>
    );
}
