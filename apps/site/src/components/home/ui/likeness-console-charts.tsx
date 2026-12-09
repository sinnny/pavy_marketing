import { memo } from 'react';
import { useTranslation } from '@pavy/i18n';
import { FUNNEL, PEAK_DAYS, PEAK_HOURS } from '../data/store';
import { ConsoleCard } from './likeness-console-blocks';
import './likeness.css';
import './likeness-console-parts.css';

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
const easeOut = (v: number): number => 1 - (1 - v) ** 3;

/** Bar i grows over its own window of progress, one after another with overlap. */
const BAR_WINDOW = 0.4;
const BAR_STEP = (1 - BAR_WINDOW) / (FUNNEL.length - 1);
const FUNNEL_SHADES = ['#4338CA', '#4F46E5', '#6366F1', '#818CF8'] as const;

function barProgress(progress: number, index: number): number {
    return easeOut(clamp01((progress - index * BAR_STEP) / BAR_WINDOW));
}

export interface FunnelBarsProps {
    /** 0..1: bars grow in sequence and their counts count up (scrubbable). */
    progress?: number;
    className?: string;
}

/** 전환 퍼널: 페이지 노출 → 위젯 클릭 → 채팅 열림 → 첫 메시지 전송. */
export const FunnelBars = memo(function FunnelBars({ progress = 1, className }: FunnelBarsProps) {
    const { t } = useTranslation('site');
    const max = FUNNEL[0].count;
    return (
        <ConsoleCard title={t('home.operator.funnel')} className={`lk-fn${className ? ` ${className}` : ''}`}>
            <div className="lk-fn__rows">
                {FUNNEL.map((step, index) => {
                    const grow = barProgress(progress, index);
                    const prev = index > 0 ? FUNNEL[index - 1].count : 0;
                    const rate = prev > 0 ? `${((step.count / prev) * 100).toFixed(1)}%` : '';
                    return (
                        <div key={step.stepKey} className="lk-fn__row">
                            <span className="lk-fn__label">{t(`home.operator.funnelSteps.${step.stepKey}`)}</span>
                            <span className="lk-fn__track">
                                <i
                                    style={{
                                        transform: `scaleX(${grow})`,
                                        width: `${(step.count / max) * 100}%`,
                                        background: FUNNEL_SHADES[index],
                                    }}
                                />
                            </span>
                            <span className="lk-fn__value">
                                <b>{Math.round(step.count * grow).toLocaleString('ko-KR')}</b>
                                {rate && (
                                    <small style={{ opacity: grow }}>
                                        {t('home.operator.conversion')} {rate}
                                    </small>
                                )}
                            </span>
                        </div>
                    );
                })}
            </div>
        </ConsoleCard>
    );
});

const HOUR_TICKS = [0, 3, 6, 9, 12, 15, 18, 21] as const;
const CELLS = PEAK_DAYS.length * 24;

export interface PeakHeatmapProps {
    /** 0..1: cells light one by one, hour by hour (scrubbable). */
    progress?: number;
    className?: string;
}

/** 피크 사용 시간대: a 7 × 24 grid, busiest 20–23시. */
export const PeakHeatmap = memo(function PeakHeatmap({ progress = 1, className }: PeakHeatmapProps) {
    const { t } = useTranslation('site');
    const lit = progress * CELLS;
    return (
        <ConsoleCard
            title={t('home.operator.peak')}
            aside={
                <span className="lk-hm__legend">
                    {t('home.operator.low')}
                    {[0, 1, 2, 3, 4].map((level) => (
                        <i key={level} className={`lk-hm__cell lk-l${level}`} />
                    ))}
                    {t('home.operator.high')}
                </span>
            }
            className={`lk-hm${className ? ` ${className}` : ''}`}
        >
            <div className="lk-hm__grid">
                <span />
                <span className="lk-hm__hours">
                    {HOUR_TICKS.map((hour) => (
                        <i key={hour} style={{ left: `${(hour / 24) * 100}%` }}>{`${hour}:00`}</i>
                    ))}
                </span>
                {PEAK_DAYS.map((day, d) => (
                    <div key={day} className="lk-hm__row">
                        <span className="lk-hm__day">{day}</span>
                        <span className="lk-hm__cells">
                            {Array.from(PEAK_HOURS[d], (level, h) => (
                                <i
                                    key={h}
                                    className={`lk-hm__cell lk-l${h * PEAK_DAYS.length + d < lit ? level : 0}`}
                                />
                            ))}
                        </span>
                    </div>
                ))}
            </div>
        </ConsoleCard>
    );
});
