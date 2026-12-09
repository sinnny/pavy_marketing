import { useCallback, type RefCallback } from 'react';

const DEFAULT_MAX_PX = 6;
const FOLLOW = 0.2;
const SETTLE_PX = 0.05;

const isEnabled = (): boolean =>
    window.matchMedia('(pointer: fine)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Magnetic pull toward a fine pointer, at most `maxPx` (6 px by default). Returns a callback ref; it
 * writes the CSS `translate` property, so the element's own `transform` stays free for other motion.
 * Does nothing on touch or under reduced motion.
 */
export function useMagnetic(maxPx: number = DEFAULT_MAX_PX): RefCallback<HTMLElement> {
    return useCallback((el: HTMLElement | null) => {
        if (!el || !isEnabled()) return undefined;
        const pos = { x: 0, y: 0, tx: 0, ty: 0 };
        let rect: DOMRect | null = null;
        let frame = 0;

        const step = () => {
            pos.x += (pos.tx - pos.x) * FOLLOW;
            pos.y += (pos.ty - pos.y) * FOLLOW;
            const settled = Math.abs(pos.tx - pos.x) < SETTLE_PX && Math.abs(pos.ty - pos.y) < SETTLE_PX;
            if (settled) {
                pos.x = pos.tx;
                pos.y = pos.ty;
            }
            el.style.translate = pos.x || pos.y ? `${pos.x.toFixed(2)}px ${pos.y.toFixed(2)}px` : '';
            frame = settled ? 0 : requestAnimationFrame(step);
        };
        const kick = () => {
            if (!frame) frame = requestAnimationFrame(step);
        };
        const onEnter = () => {
            rect = el.getBoundingClientRect();
        };
        const onMove = (event: PointerEvent) => {
            if (event.pointerType !== 'mouse') return;
            rect ??= el.getBoundingClientRect();
            pos.tx = ((event.clientX - rect.left) / rect.width - 0.5) * 2 * maxPx;
            pos.ty = ((event.clientY - rect.top) / rect.height - 0.5) * 2 * maxPx;
            kick();
        };
        const onLeave = () => {
            rect = null;
            pos.tx = 0;
            pos.ty = 0;
            kick();
        };

        el.addEventListener('pointerenter', onEnter);
        el.addEventListener('pointermove', onMove);
        el.addEventListener('pointerleave', onLeave);
        return () => {
            cancelAnimationFrame(frame);
            el.removeEventListener('pointerenter', onEnter);
            el.removeEventListener('pointermove', onMove);
            el.removeEventListener('pointerleave', onLeave);
            el.style.translate = '';
        };
    }, [maxPx]);
}
