import type { CSSProperties } from 'react';
import { useTranslation } from '@pavy/i18n';
import { SampleTag } from '../ui/SampleTag';
import { themeByKey } from '../data/voices';
import { MONTHS, PREVIOUS_MEAN, RECENT_MEAN, RECENT_MONTHS, RISING_THEME, meanY } from './review-trends';

const pct = (v: number): string => `${(v * 100).toFixed(2)}%`;

const RECENT_FROM = (MONTHS.length - RECENT_MONTHS) / MONTHS.length;

interface RefLineProps {
    from: number;
    to: number;
    value: number;
    label?: string;
    strong?: boolean;
}

function RefLine({ from, to, value, label, strong }: RefLineProps) {
    const style = { left: pct(from), width: pct(to - from), top: pct(meanY(value)) } as CSSProperties;
    return (
        <span className={`rv-trend__ref${strong ? ' is-strong' : ''}`} style={style} data-tr-late>
            {label && <span className="rv-trend__ref-label t-num">{label}</span>}
        </span>
    );
}

/**
 * 최근 변화: the review dots stack into fourteen monthly columns on the canvas (height by review count);
 * the mean line is drawn there too. This frame adds the shaded last 90 days with 3.98 against 4.45, months and the chip.
 */
export default function TrendChart() {
    const { t } = useTranslation('site');
    const recent = t('home.reviews.trend.recent');
    return (
        <div className="rv-chart rv-trend" data-trend>
            <div className="rv-chart__head">
                <h3 className="rv-chart__title">{t('home.reviews.trend.chartTitle')}</h3>
                <SampleTag tone="dark" />
            </div>
            <div className="rv-trend__plot" data-tr-plot>
                <span className="rv-trend__shade" style={{ left: pct(RECENT_FROM), width: pct(1 - RECENT_FROM) }} data-tr-late>
                    <span className="rv-trend__shade-label t-num">{`${recent} ${RECENT_MEAN.toFixed(2)}`}</span>
                </span>
                <span className="rv-trend__base" data-tr-frame />
                <RefLine from={0} to={RECENT_FROM} value={PREVIOUS_MEAN} label={`${t('home.reviews.trend.previous')} ${PREVIOUS_MEAN.toFixed(2)}`} />
                <RefLine from={RECENT_FROM} to={1} value={RECENT_MEAN} strong />
            </div>
            <ol className="rv-trend__months" aria-hidden="true" data-tr-frame>
                {MONTHS.map((m, i) => (
                    <li key={`${m.month}-${i}`} className={i >= MONTHS.length - RECENT_MONTHS ? 'is-recent' : undefined}>
                        <span className="t-num">{m.month}</span>
                        {m.year && <span className="rv-trend__year t-num">{m.year}</span>}
                    </li>
                ))}
            </ol>
            <p className="rv-trend__chip" data-tr-chip>
                <span className="rv-trend__chip-dot" aria-hidden="true" />
                {t('home.reviews.trend.rising')} · {themeByKey(RISING_THEME).label}
            </p>
        </div>
    );
}
