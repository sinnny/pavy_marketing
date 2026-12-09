import { useEffect, useRef, type RefObject } from 'react';
import { useTranslation } from '@pavy/i18n';
import { TOP_QUESTIONS } from '../data/store';
import DawnCanvas, { type DawnState } from '../ui/DawnCanvas';
import { SUN_AZ0, SUN_E0 } from '../ui/dawn-shader';
import { usePinned } from '../ui/usePinned';
import { StartButton } from '../ui/buttons';
import { clamp } from '../ui/math';
import { makeHeroLoop, writeHero, type HeroLoop } from './hero-frame';
import { collectHeroElements, measureHero, type HeroElements, type HeroMeasure } from './hero-measure';
import { scrollToReading } from './read-frame';
import ReadScene from './ReadScene';
import '../ui/ui.css';
import './act1.css';

const HEIGHT_VH = 260;
// The sample store's most asked question, the one this scene follows (Korean store, every locale).
const QUESTION = TOP_QUESTIONS[0];

/** Measures on mount, on resize and when fonts settle; returns refs the loop reads. */
function useHeroMeasure(viewRef: RefObject<HTMLDivElement | null>) {
    const els = useRef<HeroElements | null>(null);
    const measure = useRef<HeroMeasure | null>(null);
    useEffect(() => {
        const view = viewRef.current;
        if (!view) return undefined;
        const run = () => {
            els.current = els.current ?? collectHeroElements(view);
            if (els.current) measure.current = measureHero(els.current);
        };
        run();
        const resize = new ResizeObserver(run);
        resize.observe(view);
        document.fonts?.ready.then(run).catch(() => undefined);
        return () => resize.disconnect();
    }, [viewRef]);
    return { els, measure };
}

/** Pointer → a small nudge of the key light (fine pointers only); the loop eases toward it. */
function usePointerLight(loop: RefObject<HeroLoop>) {
    useEffect(() => {
        const handler = (event: PointerEvent) => {
            if (event.pointerType !== 'mouse') return;
            loop.current.lightTarget = {
                x: clamp((event.clientX / window.innerWidth) * 2 - 1, -1, 1),
                y: clamp((event.clientY / window.innerHeight) * 2 - 1, -1, 1),
            };
        };
        window.addEventListener('pointermove', handler, { passive: true });
        return () => window.removeEventListener('pointermove', handler);
    }, [loop]);
}

/** 묻다: a pearl seen from orbit just before sunrise, the headline; the camera pulls back, the headline parts, one question goes through. */
function HeroScene() {
    const { t } = useTranslation('site');
    const sectionRef = useRef<HTMLElement>(null);
    const viewRef = useRef<HTMLDivElement>(null);
    const dawn = useRef<DawnState>({ cx: 0, cy: 0, r: 1, sunE: SUN_E0, sunAz: SUN_AZ0, pointerX: 0, pointerY: 0, level: 0 });
    const loop = useRef(makeHeroLoop());
    const { els, measure } = useHeroMeasure(viewRef);

    usePinned(sectionRef, (p, frame) => {
        if (!els.current || !measure.current) return;
        writeHero({ p, now: performance.now(), reduced: frame.reduced, els: els.current, m: measure.current, dawn: dawn.current, loop: loop.current });
    });
    usePointerLight(loop);

    return (
        <section ref={sectionRef} data-chapter="ask" className="ui-pinned a1h" style={{ height: `${HEIGHT_VH}vh` }}>
            <div ref={viewRef} className="ui-pinned__view a1h-view">
                <DawnCanvas stateRef={dawn} className="a1h-dawn" />
                <i className="a1h-wire" data-h="wireIn" aria-hidden="true" />
                <i className="a1h-wire" data-h="wireOut" aria-hidden="true" />
                <i className="a1h-bead" data-h="beadIn" aria-hidden="true" />
                <i className="a1h-bead" data-h="beadOut" aria-hidden="true" />

                <div className="a1h-copy" data-h="copy">
                    <p className="a1h-eyebrow" data-h="eyebrow"><span className="a1h-in a1h-in--1">{t('home.hero.eyebrow')}</span></p>
                    <h1 className="a1h-h1" data-h="h1">
                        <span className="a1h-line" data-h="line1"><span className="a1h-in a1h-in--2">{t('home.hero.h1Line1')}</span></span>
                        <span className="a1h-line" data-h="line2"><span className="a1h-in a1h-in--3">{t('home.hero.h1Line2')}</span></span>
                    </h1>
                    <div className="a1h-actions" data-h="actions">
                        <div className="a1h-in a1h-in--4">
                            <StartButton placement="hero" size="md" className="a1h-start" />
                            <button type="button" className="a1h-how" onClick={scrollToReading}>
                                {t('home.hero.how')}
                                <svg className="a1h-chev" viewBox="0 0 7 11" aria-hidden="true"><path d="M1 1l4.5 4.5L1 10" /></svg>
                            </button>
                        </div>
                    </div>
                </div>

                <p className="a1h-bubble" data-h="bubble" aria-hidden="true">{QUESTION.question}</p>
                <div className="a1h-reading" data-h="reading" aria-hidden="true">
                    <p className="a1h-reading__label">{t('home.hero.topQuestions')}</p>
                    <p className="a1h-reading__q" data-h="question">{QUESTION.question}</p>
                    <p className="a1h-reading__count">
                        <span className="a1h-roll-mask">
                            <span className="a1h-roll" data-h="roll">
                                <span>{QUESTION.count - 1}</span>
                                <span>{QUESTION.count}</span>
                            </span>
                        </span>
                        <span className="a1h-reading__unit">{t('home.hero.frequency')}</span>
                    </p>
                </div>
                <p className="a1h-name" data-h="name" aria-hidden="true">Pavy</p>
            </div>
        </section>
    );
}

/** Act 1: the hero scene (묻다), then the reading scene (읽다) as its own pinned section. */
export default function Act1Hero() {
    return (
        <>
            <HeroScene />
            <ReadScene />
        </>
    );
}
