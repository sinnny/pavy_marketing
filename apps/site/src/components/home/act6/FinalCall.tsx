import { useRef, type CSSProperties } from 'react';
import { useTranslation } from '@pavy/i18n';
import { useLocale } from '../../../hooks/useLocale';
import DawnCanvas, { type DawnState } from '../ui/DawnCanvas';
import { dawnHorizon, SUN_AZ0, SUN_E0 } from '../ui/dawn-shader';
import { GhostButton, StartButton } from '../ui/buttons';
import { easeOutCubic, range } from '../ui/math';
import { useEntryProgress } from './useEntryProgress';

/** Must match .a6-final's min-height: the canvas fills the section, so its height is the section's. */
const MIN_SECTION_H = 640;
/** The copy shows past IN and hides again below OUT, so scrubbing back replays it without flicker. */
const COPY_IN = 0.2;
const COPY_OUT = 0.08;
/** Entry progress where the pearl starts to rise, and how far below its resting line it starts (in section heights). */
const RISE_FROM = 0.5;
const RISE_DEPTH = 0.36;

const order = (i: number): CSSProperties => ({ '--i': i }) as CSSProperties;

/**
 * The hero's Dawn horizon (the sketch at p = 0), with the hot point mirrored to the left so the page's last image
 * answers its first, rising while the section scrolls in. It rises relative to the section, so on screen it climbs
 * faster than the scroll; it never goes above its resting line, so it never crosses the copy.
 */
function horizon(e: number, w: number, viewportH: number): DawnState {
    const h = Math.max(viewportH, MIN_SECTION_H);
    const t = range(e, RISE_FROM, 1);
    const disc = dawnHorizon(w, h);
    return { ...disc, cy: disc.cy + RISE_DEPTH * (1 - t) * h, sunE: SUN_E0, sunAz: Math.PI - SUN_AZ0, pointerX: 0, pointerY: 0 };
}

/** The last screen: the pearl rises as a horizon behind the final headline, the two buttons and the plan line. */
export default function FinalCall() {
    const { t } = useTranslation('site');
    const { localePath } = useLocale();
    const sectionRef = useRef<HTMLElement>(null);
    const copyRef = useRef<HTMLDivElement>(null);
    const glowRef = useRef<HTMLDivElement>(null);
    const pearlRef = useRef<DawnState>(horizon(0, 1440, 900));

    useEntryProgress(sectionRef, (e, { vw, vh }) => {
        pearlRef.current = horizon(e, vw, vh);
        if (glowRef.current) glowRef.current.style.opacity = easeOutCubic(e).toFixed(3);
        const copy = copyRef.current;
        if (!copy) return;
        const isIn = copy.dataset.in === 'true';
        if (!isIn && e > COPY_IN) copy.dataset.in = 'true';
        if (isIn && e < COPY_OUT) copy.dataset.in = 'false';
    });

    return (
        <section ref={sectionRef} className="a6-final" aria-labelledby="a6-final-title">
            <div ref={glowRef} className="a6-final__glow" aria-hidden="true" />
            <DawnCanvas stateRef={pearlRef} className="a6-final__pearl" />
            <div ref={copyRef} className="a6-final__copy" data-in="false">
                <h2 id="a6-final-title" className="t-display a6-final__title">
                    <span className="a6-final__mask"><span className="a6-final__line" style={order(0)}>{t('home.final.h2Line1')}</span></span>
                    <span className="a6-final__mask"><span className="a6-final__line" style={order(1)}>{t('home.final.h2Line2')}</span></span>
                </h2>
                <p className="t-body a6-final__body a6-final__fade" style={order(2)}>{t('home.final.body')}</p>
                <div className="a6-final__actions a6-final__fade" style={order(3)}>
                    <StartButton placement="final" />
                    <GhostButton to={localePath('/pricing')}>{t('home.common.pricing')}</GhostButton>
                </div>
            </div>
        </section>
    );
}
