import { useEffect, useRef, type CSSProperties, type ReactNode, type Ref, type RefObject } from 'react';
import './ui.css';

interface SlabProps {
    tone?: 'light' | 'dark';
    /** Base rotation in degrees. Per frame, write `--slab-rx` / `--slab-ry` (e.g. '12deg') on the root instead. */
    rotateX?: number;
    rotateY?: number;
    /** Small label above the panel, e.g. 구매자 화면 / 운영자 화면. */
    caption?: ReactNode;
    /** Pointer-reactive tilt (±4°) on fine pointers; off under reduced motion either way. */
    tilt?: boolean;
    className?: string;
    style?: CSSProperties;
    children: ReactNode;
    ref?: Ref<HTMLElement>;
}

const MAX_TILT_DEG = 4;
const FOLLOW = 0.08;
const SETTLE_DEG = 0.01;

/**
 * Tilts the panel toward the pointer with the CSS `rotate` property (one rotation about an axis in the
 * screen plane), so the panel's own `transform` — the base rotation, or an act's push-in or flip — is untouched.
 * The loop only runs while the panel is on screen and still settling.
 */
function usePointerTilt(panelRef: RefObject<HTMLDivElement | null>, enabled: boolean) {
    useEffect(() => {
        const panel = panelRef.current;
        const fine = window.matchMedia('(pointer: fine)').matches;
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!panel || !enabled || !fine || reduced) return undefined;
        const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
        let onScreen = false;
        let frame = 0;

        const step = () => {
            tilt.x += (tilt.tx - tilt.x) * FOLLOW;
            tilt.y += (tilt.ty - tilt.y) * FOLLOW;
            const settled = Math.abs(tilt.tx - tilt.x) < SETTLE_DEG && Math.abs(tilt.ty - tilt.y) < SETTLE_DEG;
            const angle = Math.hypot(tilt.x, tilt.y);
            // Axis (rx, ry, 0): rx tips the top toward/away from the viewer, ry turns left/right.
            panel.style.rotate = angle > 0.001 ? `${(tilt.x / angle).toFixed(4)} ${(tilt.y / angle).toFixed(4)} 0 ${angle.toFixed(3)}deg` : '';
            frame = settled || !onScreen ? 0 : requestAnimationFrame(step);
        };
        const onMove = (event: PointerEvent) => {
            if (event.pointerType !== 'mouse') return;
            tilt.ty = ((event.clientX / window.innerWidth) * 2 - 1) * MAX_TILT_DEG;
            tilt.tx = -((event.clientY / window.innerHeight) * 2 - 1) * MAX_TILT_DEG;
            if (onScreen && !frame) frame = requestAnimationFrame(step);
        };
        const visibility = new IntersectionObserver(([entry]) => {
            onScreen = entry.isIntersecting;
        });
        visibility.observe(panel);
        window.addEventListener('pointermove', onMove, { passive: true });
        return () => {
            cancelAnimationFrame(frame);
            visibility.disconnect();
            window.removeEventListener('pointermove', onMove);
            panel.style.rotate = '';
        };
    }, [panelRef, enabled]);
}

/**
 * A product screen as a 3D panel in the dark room: light (white surface, slate text) or dark, a 1 px top
 * edge highlight and one neutral shadow, with an optional caption above it.
 */
export default function Slab({ tone = 'light', rotateX = 0, rotateY = 0, caption, tilt = true, className, style, children, ref }: SlabProps) {
    const panelRef = useRef<HTMLDivElement>(null);
    usePointerTilt(panelRef, tilt);
    const vars = { '--slab-rx': `${rotateX}deg`, '--slab-ry': `${rotateY}deg`, ...style } as CSSProperties;

    return (
        <figure ref={ref} className={`ui-slab ui-slab--${tone}${className ? ` ${className}` : ''}`} style={vars}>
            {caption && <figcaption className="ui-slab__caption">{caption}</figcaption>}
            <div className="ui-slab__stage">
                <div ref={panelRef} className="ui-slab__panel">{children}</div>
            </div>
        </figure>
    );
}
