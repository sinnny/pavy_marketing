import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import { clamp } from './math';

export interface PinnedFrame {
    /** Viewport width and height in CSS px. */
    vw: number;
    vh: number;
    /** prefers-reduced-motion: progress is unsmoothed; scenes should cross-fade states instead of flying. */
    reduced: boolean;
}

export type PinnedProgress = (p: number, frame: PinnedFrame) => void;

const SMOOTHING = 0.12;
const SETTLE = 1e-4;
/** The loop runs while the section is within this much of the viewport. */
const NEAR_MARGIN = '50% 0px 50% 0px';

interface Layout {
    top: number;
    range: number;
    vw: number;
    vh: number;
}

function measure(el: HTMLElement): Layout {
    const vh = window.innerHeight;
    return {
        top: el.getBoundingClientRect().top + window.scrollY,
        range: Math.max(1, el.offsetHeight - vh),
        vw: window.innerWidth,
        vh,
    };
}

/**
 * While `ref`'s element is near the viewport, calls `onProgress(p, { vw, vh, reduced })` once per frame
 * with the smoothed scroll progress 0..1 through the element (0 when its top reaches the viewport top,
 * 1 when its bottom reaches the viewport bottom). No React state: write transforms through refs.
 * Layout is measured on resize only (the element's, the page's and the window's), never in the loop.
 */
export function usePinned(ref: RefObject<HTMLElement | null>, onProgress: PinnedProgress): void {
    const callback = useRef(onProgress);
    useLayoutEffect(() => {
        callback.current = onProgress;
    });

    useEffect(() => {
        const el = ref.current;
        if (!el) return undefined;
        const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
        let layout = measure(el);
        let p = clamp((window.scrollY - layout.top) / layout.range);
        let frame = 0;

        const tick = () => {
            frame = requestAnimationFrame(tick);
            const reduced = motion.matches;
            const target = clamp((window.scrollY - layout.top) / layout.range);
            p = reduced || Math.abs(target - p) < SETTLE ? target : p + (target - p) * SMOOTHING;
            callback.current(p, { vw: layout.vw, vh: layout.vh, reduced });
        };
        const start = () => {
            if (frame) return;
            // Snap on (re)entry so a long jump does not play back as a fly-through.
            p = clamp((window.scrollY - layout.top) / layout.range);
            frame = requestAnimationFrame(tick);
        };
        const stop = () => {
            cancelAnimationFrame(frame);
            frame = 0;
        };
        const remeasure = () => {
            layout = measure(el);
        };

        const near = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()), {
            rootMargin: NEAR_MARGIN,
        });
        const resize = new ResizeObserver(remeasure);
        near.observe(el);
        resize.observe(el);
        // Lazy acts above this one change its page offset without resizing it.
        resize.observe(document.body);
        window.addEventListener('resize', remeasure);
        return () => {
            stop();
            near.disconnect();
            resize.disconnect();
            window.removeEventListener('resize', remeasure);
        };
    }, [ref]);
}
