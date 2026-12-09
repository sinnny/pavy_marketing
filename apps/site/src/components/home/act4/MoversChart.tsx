import type { CSSProperties } from 'react';
import { useTranslation } from '@pavy/i18n';
import { SampleTag } from '../ui/SampleTag';
import { hasEmoji, themeByKey, voiceById, voiceDetail, type ThemeKey } from '../data/voices';
import { MOVERS, barFraction, formatPull, type Mover } from './review-trends';

interface MoversChartProps {
    activeTheme: ThemeKey | null;
    onActiveTheme: (key: ThemeKey | null) => void;
}

/** Rows from here down open their evidence card above the row so it stays on screen. */
const CARD_UP_FROM = 5;

function EvidenceCard({ mover, up }: { mover: Mover; up: boolean }) {
    const { t } = useTranslation('site');
    const voices = themeByKey(mover.theme).evidence.slice(0, 2).map(voiceById).filter((v) => v !== undefined);
    return (
        <div className={`rv-card${up ? ' rv-card--up' : ''}`} id={`rv-card-${mover.theme}`} role="note">
            {voices.map((voice) => (
                <p key={voice.id} className="rv-card__quote">
                    <span className={hasEmoji(voice.text) ? 'vs-mono' : undefined}>“{voice.text}”</span>
                    <span className="rv-card__meta">{voiceDetail(voice)}</span>
                </p>
            ))}
            <p className="rv-card__note">{t('home.reviews.evidenceNote')}</p>
        </div>
    );
}

/**
 * 평점을 움직이는 이야기: a diverging bar per theme. The bars are assembled on the dot canvas from the
 * theme's own dots; the solid bar here fades in once they land (the engine writes every opacity).
 */
export default function MoversChart({ activeTheme, onActiveTheme }: MoversChartProps) {
    const { t } = useTranslation('site');
    return (
        <div className="rv-chart rv-movers" data-movers>
            <div className="rv-chart__head">
                <h3 className="rv-chart__title">{t('home.reviews.movers.chartTitle')}</h3>
                <SampleTag tone="dark" />
            </div>
            <div className="rv-movers__axis" aria-hidden="true">
                <span>← {t('home.reviews.movers.down')}</span>
                <span>{t('home.reviews.movers.up')} →</span>
            </div>
            <ol className="rv-movers__rows">
                {MOVERS.map((mover, i) => {
                    const label = themeByKey(mover.theme).label;
                    const isActive = activeTheme === mover.theme;
                    const side = mover.pull < 0 ? 'down' : 'up';
                    return (
                        <li key={mover.theme} className={`rv-movers__row${isActive ? ' is-active' : ''}`} data-mv-row>
                            <button
                                type="button"
                                className="rv-movers__hit"
                                aria-describedby={isActive ? `rv-card-${mover.theme}` : undefined}
                                onPointerEnter={(event) => event.pointerType === 'mouse' && onActiveTheme(mover.theme)}
                                onPointerLeave={(event) => event.pointerType === 'mouse' && onActiveTheme(null)}
                                onFocus={() => onActiveTheme(mover.theme)}
                                onBlur={() => onActiveTheme(null)}
                                onClick={() => onActiveTheme(isActive ? null : mover.theme)}
                            >
                                <span className="rv-movers__label">{label}</span>
                                <span className="rv-movers__track" data-mv-track>
                                    <span
                                        className={`rv-movers__solid rv-movers__solid--${side}${mover.uncertain ? ' is-uncertain' : ''}`}
                                        style={{ '--len': `${(barFraction(mover.pull) * 100).toFixed(2)}%` } as CSSProperties}
                                        data-mv-solid
                                    >
                                        <span className="rv-movers__out">
                                            <span className="rv-movers__value t-num">{formatPull(mover.pull)}</span>
                                            {mover.uncertain && <span className="rv-movers__tag">{t('home.reviews.movers.uncertain')}</span>}
                                        </span>
                                    </span>
                                </span>
                            </button>
                            {isActive && <EvidenceCard mover={mover} up={i >= CARD_UP_FROM} />}
                        </li>
                    );
                })}
            </ol>
        </div>
    );
}
