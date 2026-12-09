import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { useTranslation } from '@pavy/i18n';
import Pinned from '../ui/Pinned';
import Reveal from '../ui/Reveal';
import Slab from '../ui/Slab';
import { SampleTag } from '../ui/SampleTag';
import { clamp } from '../ui/math';
import type { PinnedFrame } from '../ui/usePinned';
import RecordCard from './RecordCard';
import { RECORD_STATUSES, RECORD_TIMELINE, recordStep, stepped } from './act5-data';

const SCENE_VH = 340;
const LAST_STOP = RECORD_STATUSES.length - 1;
/** Rail ends sit this far in when the card is as wide as the track (mobile). */
const NARROW_INSET = 22;

interface TrackSize {
    trackW: number;
    cardW: number;
    inset: number;
}

/** The rail's first and last stops sit under the card's centre at either end, so the card never clamps. */
function insetFor(trackW: number, cardW: number): number {
    return cardW * 1.5 < trackW ? cardW / 2 : NARROW_INSET;
}

/** Measures the track and the card on resize only, and writes the rail inset as a CSS variable. */
function useTrackSize(track: RefObject<HTMLDivElement | null>, mover: RefObject<HTMLDivElement | null>) {
    const size = useRef<TrackSize>({ trackW: 0, cardW: 0, inset: NARROW_INSET });
    useEffect(() => {
        const trackEl = track.current;
        const moverEl = mover.current;
        if (!trackEl || !moverEl) return undefined;
        const measure = () => {
            const trackW = trackEl.clientWidth;
            const cardW = moverEl.offsetWidth;
            size.current = { trackW, cardW, inset: insetFor(trackW, cardW) };
            trackEl.style.setProperty('--a5-inset', `${size.current.inset}px`);
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(trackEl);
        observer.observe(moverEl);
        return () => observer.disconnect();
    }, [track, mover]);
    return size;
}

/** Coarse phase for CSS: short phones show less copy once the card needs the room. */
const phaseOf = (step: number): string => (step < 2 ? 'recommend' : step < 8 ? 'record' : 'close');

/** 개선 기록: a 추천 개선 card becomes a record and travels the five-stop status rail. */
export default function RecordScene() {
    const { t } = useTranslation('site');
    const trackRef = useRef<HTMLDivElement>(null);
    const moverRef = useRef<HTMLDivElement>(null);
    const fillRef = useRef<HTMLDivElement>(null);
    const markerRef = useRef<HTMLDivElement>(null);
    const size = useTrackSize(trackRef, moverRef);
    const stepRef = useRef(0);
    const lastKey = useRef('');
    const [step, setStep] = useState(0);

    const onProgress = (p: number, frame: PinnedFrame) => {
        const smooth = stepped(p, RECORD_TIMELINE.travel);
        // Reduced motion: the card moves stop to stop with no flight in between.
        const travel = frame.reduced ? Math.round(smooth) : smooth;
        const next = recordStep(p, smooth);
        if (next !== stepRef.current) {
            stepRef.current = next;
            setStep(next);
        }
        const { trackW, cardW, inset } = size.current;
        const key = `${travel.toFixed(4)}|${trackW}|${cardW}`;
        if (key === lastKey.current) return;
        lastKey.current = key;
        const span = Math.max(0, trackW - inset * 2);
        const markerX = inset + (travel / LAST_STOP) * span;
        const cardX = clamp(markerX - cardW / 2, 0, Math.max(0, trackW - cardW));
        if (moverRef.current) moverRef.current.style.transform = `translate3d(${cardX.toFixed(1)}px, 0, 0)`;
        if (markerRef.current) markerRef.current.style.transform = `translate3d(${(markerX - inset).toFixed(1)}px, 0, 0)`;
        if (fillRef.current) fillRef.current.style.transform = `scaleX(${(travel / LAST_STOP).toFixed(4)})`;
    };

    const status = step >= 2 ? Math.min(step - 2, LAST_STOP) : -1;
    return (
        <Pinned heightVh={SCENE_VH} onProgress={onProgress} className="a5-rec" data-step={step} data-phase={phaseOf(step)}>
            <div className="a5-wrap a5-rec__layout">
                <div className="a5-rec__top">
                    <Reveal className="a5-rec__head">
                        <p className="t-eyebrow">{t('home.improve.eyebrow')}</p>
                        <h2 className="t-display"><span>{t('home.improve.line1')}</span><span>{t('home.improve.line2')}</span></h2>
                    </Reveal>
                    <div className="a5-rec__aside">
                        <div className="a5-rec__swap">
                            <p className="t-body a5-swap" data-show={step < 8}>{t('home.improve.body')}</p>
                            <p className="t-body a5-swap a5-honesty" data-show={step >= 8} aria-live="polite">{t('home.improve.honesty')}</p>
                        </div>
                        <div className="a5-rec__hint">
                            <p className="t-caption">{t('home.improve.flow')}</p>
                            <SampleTag tone="dark" />
                        </div>
                    </div>
                </div>
                <div className="a5-track" ref={trackRef}>
                    <div className="a5-mover" ref={moverRef}>
                        <Slab tone="light" className="a5-slab"><RecordCard step={step} /></Slab>
                    </div>
                    <div className="a5-rail" data-live={status >= 0}>
                        <div className="a5-rail__line"><div className="a5-rail__fill" ref={fillRef} /></div>
                        <div className="a5-rail__marker" ref={markerRef} aria-hidden="true" />
                        <ol className="a5-rail__stops">
                            {RECORD_STATUSES.map((key, i) => (
                                <li
                                    key={key}
                                    className="a5-stop"
                                    data-reached={i <= status}
                                    data-current={i === status}
                                    style={{ '--x': `${(i / LAST_STOP) * 100}%` } as CSSProperties}
                                >
                                    <span className="a5-stop__dot" aria-hidden="true" />
                                    <span className="a5-stop__label">{t(`home.improve.statuses.${key}`)}</span>
                                </li>
                            ))}
                        </ol>
                    </div>
                </div>
            </div>
        </Pinned>
    );
}
