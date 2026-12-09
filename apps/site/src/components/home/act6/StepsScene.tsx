import { useEffect, useRef, useState } from 'react';
import { useTranslation } from '@pavy/i18n';
import { STORE } from '../data/store';
import { ConsoleLikeness } from '../ui/ConsoleLikeness';
import Pinned from '../ui/Pinned';
import Slab from '../ui/Slab';
import type { PinnedFrame } from '../ui/usePinned';
import { clamp, easeInOutCubic, lerp, range } from '../ui/math';
import { InstallCard } from './InstallCard';
import { FOUND_PAGES, SNIPPET_LENGTH, STEP_CARDS } from './install-data';
import { createInstallWriter, queryInstallNodes, type InstallNodes, type SceneValues } from './install-dom';
import { installFrame, stepAt, STEP_COUNT } from './install-motion';
import { useIsNarrow, NARROW_MAX } from '../ui/useIsNarrow';

const STEP_KEYS = ['step1', 'step2', 'step3', 'step4'] as const;
const SCENE_VH = 360;
/** Design size of the console slab; it is scaled to fit the viewport, never laid out again. */
const DESKTOP_PANEL = { w: 640, h: 588 } as const;
const MOBILE_PANEL_H = 508;
/** Space the copy column takes above the slab on phones (nav, eyebrow, headline, active step). */
const MOBILE_COPY_H = 350;
const DESKTOP_CHROME_H = 150;
const MIN_FIT = 0.56;

function sceneValues(p: number, { vw, vh, reduced }: PinnedFrame): SceneValues {
    if (vw <= NARROW_MAX) return { slabTurnDeg: 0, fit: clamp((vh - MOBILE_COPY_H) / MOBILE_PANEL_H, MIN_FIT, 1) };
    const column = Math.min(1240, vw - 2 * clamp(0.06 * vw, 24, 96)) * 0.56;
    const fit = clamp(Math.min((vh - DESKTOP_CHROME_H) / DESKTOP_PANEL.h, column / DESKTOP_PANEL.w), MIN_FIT, 1);
    // The slab turns from facing the copy toward the viewer as the steps go by (push-in), held still when reduced.
    return { slabTurnDeg: reduced ? -6 : lerp(-14, -4, easeInOutCubic(range(p, 0, 0.9))), fit };
}

function StepList({ step }: { step: number }) {
    const { t } = useTranslation('site');
    return (
        <ol className="a6-steplist">
            {STEP_KEYS.map((key, i) => (
                <li key={key} className="a6-step" data-state={i < step ? 'past' : i === step ? 'active' : 'future'} aria-current={i === step ? 'step' : undefined}>
                    <span className="a6-step__track" aria-hidden="true"><span className="a6-step__fill" data-a6="fill" /></span>
                    <span className="a6-step__num t-num">{String(i + 1).padStart(2, '0')}</span>
                    <div className="a6-step__text">
                        <h3 className="a6-step__title">{t(`home.start.${key}.title`)}</h3>
                        <div className="a6-step__more">
                            <p className="a6-step__body">{t(`home.start.${key}.body`)}</p>
                        </div>
                    </div>
                </li>
            ))}
        </ol>
    );
}

/** The three quiet lines under the steps. */
export function StartNotes({ className }: { className?: string }) {
    const { t } = useTranslation('site');
    return (
        <ul className={`a6-notes${className ? ` ${className}` : ''}`}>
            {(['reviewsNote', 'platforms', 'team'] as const).map((key) => (
                <li key={key} className="t-caption">{t(`home.start.${key}`)}</li>
            ))}
        </ul>
    );
}

/**
 * 시작하다, pinned: four steps on the left, one console card on the right that becomes the next step's card
 * as the visitor scrolls (domain → product list → snippet → install check).
 */
export default function StepsScene() {
    const { t } = useTranslation('site');
    const isNarrow = useIsNarrow();
    const [step, setStep] = useState(0);
    const stepRef = useRef(0);
    const sceneRef = useRef<HTMLDivElement>(null);
    const nodesRef = useRef<InstallNodes | null>(null);
    const [write] = useState(() => createInstallWriter(STORE.domain));

    // The console re-renders when the step or the breakpoint changes; look the nodes up again after it does.
    useEffect(() => {
        nodesRef.current = sceneRef.current ? queryInstallNodes(sceneRef.current) : null;
    }, [isNarrow, step]);

    const onProgress = (p: number, frame: PinnedFrame) => {
        const next = Math.min(stepAt(p), STEP_COUNT - 1);
        if (next !== stepRef.current) {
            stepRef.current = next;
            setStep(next);
        }
        const nodes = nodesRef.current;
        if (!nodes) return;
        const values = installFrame({ p, reduced: frame.reduced, domainLength: STORE.domain.length, snippetLength: SNIPPET_LENGTH, rowCount: FOUND_PAGES.length });
        write(nodes, values, sceneValues(p, frame));
    };

    const card = STEP_CARDS[step];
    return (
        <Pinned heightVh={SCENE_VH} onProgress={onProgress} className="a6-pin">
            <div ref={sceneRef} className="a6-scene" data-step={step}>
                <div className="a6-copy">
                    <p className="t-eyebrow">{t('home.start.eyebrow')}</p>
                    <h2 className="t-display a6-title">
                        <span>{t('home.start.line1')}</span>
                        <span>{t('home.start.line2')}</span>
                    </h2>
                    <StepList step={step} />
                    <StartNotes className="a6-notes--wide" />
                </div>
                <div className="a6-visual">
                    <div className="a6-fit" data-a6="fit">
                        <Slab rotateY={isNarrow ? 0 : -14} tilt={!isNarrow} className="a6-slab">
                            <ConsoleLikeness compact={!isNarrow} hideSidebar={isNarrow} active={card.nav} title={card.page}>
                                <InstallCard step={step} />
                            </ConsoleLikeness>
                        </Slab>
                    </div>
                </div>
            </div>
        </Pinned>
    );
}
