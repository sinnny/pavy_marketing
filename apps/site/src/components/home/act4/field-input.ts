// Spin input for the review map: drag the pearl to rotate it (it keeps turning with inertia when let
// go), and scroll speed adds spin. Events only record; the engine's loop asks for this frame's rotation.
import { clamp } from '../ui/math';

/** Inertia decay per second. */
const DECAY = 2.6;
/** Surface px/s of spin added per unit of scroll progress moved in one frame. */
const SCROLL_KICK = 2200;
const MAX_SPIN = 1600;
const VELOCITY_LERP = 0.35;

export interface SpinOptions {
    root: HTMLElement;
    /** Root-relative point is on the pearl and the map is live. */
    canGrab: (x: number, y: number) => boolean;
}

export interface Spin {
    /** Rotation (radians) to add this frame for a sphere of radius `r`. */
    step: (dt: number, r: number) => number;
    /** Scroll progress moved since the last frame. */
    kick: (dp: number) => void;
    isDragging: () => boolean;
    destroy: () => void;
}

export function createSpin({ root, canGrab }: SpinOptions): Spin {
    let dragging = false;
    let pointerId = -1;
    let lastX = 0;
    let lastT = 0;
    let pending = 0;
    let velocity = 0;
    let spin = 0;

    const local = (event: PointerEvent) => {
        const rect = root.getBoundingClientRect();
        return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };

    function onDown(event: PointerEvent) {
        if (event.button !== 0) return;
        const pt = local(event);
        if (!canGrab(pt.x, pt.y)) return;
        dragging = true;
        pointerId = event.pointerId;
        lastX = event.clientX;
        lastT = event.timeStamp;
        velocity = 0;
        spin = 0;
        root.setPointerCapture(pointerId);
        root.classList.add('is-grabbing');
    }

    function onMove(event: PointerEvent) {
        if (!dragging) {
            if (event.pointerType === 'mouse') {
                const pt = local(event);
                root.classList.toggle('can-grab', canGrab(pt.x, pt.y));
            }
            return;
        }
        if (event.pointerId !== pointerId) return;
        const dx = event.clientX - lastX;
        const dt = Math.max(1, event.timeStamp - lastT);
        pending += dx;
        velocity += ((dx / dt) * 1000 - velocity) * VELOCITY_LERP;
        lastX = event.clientX;
        lastT = event.timeStamp;
    }

    function onUp(event: PointerEvent) {
        if (!dragging || event.pointerId !== pointerId) return;
        dragging = false;
        // A drag that stopped before release should not fling.
        spin = event.timeStamp - lastT > 80 ? 0 : clamp(velocity, -MAX_SPIN, MAX_SPIN);
        if (root.hasPointerCapture(pointerId)) root.releasePointerCapture(pointerId);
        root.classList.remove('is-grabbing');
    }

    root.addEventListener('pointerdown', onDown);
    root.addEventListener('pointermove', onMove, { passive: true });
    root.addEventListener('pointerup', onUp);
    root.addEventListener('pointercancel', onUp);

    return {
        step: (dt, r) => {
            const px = pending + (dragging ? 0 : spin * dt);
            pending = 0;
            spin *= Math.exp(-DECAY * dt);
            if (Math.abs(spin) < 1) spin = 0;
            return px / Math.max(24, r);
        },
        kick: (dp) => {
            if (!dragging) spin = clamp(spin + dp * SCROLL_KICK, -MAX_SPIN, MAX_SPIN);
        },
        isDragging: () => dragging,
        destroy: () => {
            root.removeEventListener('pointerdown', onDown);
            root.removeEventListener('pointermove', onMove);
            root.removeEventListener('pointerup', onUp);
            root.removeEventListener('pointercancel', onUp);
        },
    };
}
