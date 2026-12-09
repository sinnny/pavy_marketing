import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import { clamp } from '../ui/math';

export type EntryProgress = (e: number, frame: { vw: number; vh: number; reduced: boolean }) => void;

const SMOOTHING = 0.1;
const SETTLE = 1e-4;

/**
 * Local variant of ui/usePinned for an unpinned section: `e` is 0 when the element's top meets the viewport
 * bottom and 1 when it meets the viewport top. Smoothed, called once per frame only while the element is
 * on screen; layout is measured on resize only. Reduced motion: called with e = 1 (the end state) unsmoothed.
 */
export function useEntryProgress(ref: RefObject<HTMLElement | null>, onProgress: EntryProgress): void {
    const callback = useRef(onProgress);
    useLayoutEffect(() => {
        callback.current = onProgress;
    });

    useEffect(() => {
        const el = ref.current;
        if (!el) return undefined;
        const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
        const measure = () => ({ top: el.getBoundingClientRect().top + window.scrollY, vw: window.innerWidth, vh: window.innerHeight });
        let layout = measure();
        const target = () => (motion.matches ? 1 : clamp((window.scrollY + layout.vh - layout.top) / layout.vh));
        let e = target();
        let frame = 0;

        const tick = () => {
            frame = requestAnimationFrame(tick);
            const goal = target();
            e = motion.matches || Math.abs(goal - e) < SETTLE ? goal : e + (goal - e) * SMOOTHING;
            callback.current(e, { vw: layout.vw, vh: layout.vh, reduced: motion.matches });
        };
        const start = () => {
            if (frame) return;
            e = target();
            frame = requestAnimationFrame(tick);
        };
        const stop = () => {
            cancelAnimationFrame(frame);
            frame = 0;
        };
        const remeasure = () => {
            layout = measure();
        };

        const near = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()));
        const resize = new ResizeObserver(remeasure);
        near.observe(el);
        resize.observe(el);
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
