// Act 3 timeline and geometry: pure functions of scroll progress and viewport. No DOM.
import { clamp, easeInOutCubic, lerp, range } from '../ui/math';

/** Natural (unscaled) face sizes in CSS px; the card is scaled to fit its slot. */
export const FRONT = { w: 380, h: 620 } as const;
export const BACK = { w: 760, h: 660 } as const;

/** Below this width the act uses the stacked layout: no 3D flip, a horizontal wipe instead. */
export const STACKED_MAX_W = 1024;

/** The flip: the widget turns over (and travels right) across this window of progress. */
const FLIP_START = 0.05;
const FLIP_END = 0.25;

/** Copy beat thresholds for beats 2–4; beat 1 shows from the first frame, beside the widget. */
const BEATS = [0.41, 0.61, 0.79] as const;

export type Scene = 'log' | 'evidenceA' | 'evidenceC' | 'questions' | 'funnel';

const SCENES: readonly { from: number; scene: Scene }[] = [
    { from: 0.79, scene: 'funnel' },
    { from: 0.61, scene: 'questions' },
    { from: 0.51, scene: 'evidenceC' },
    { from: 0.41, scene: 'evidenceA' },
    { from: 0, scene: 'log' },
];

/** Charts are fed quantised progress so React re-renders a few dozen times per beat, not per frame. */
const CHART_STEPS = 40;

export interface ActState {
    beat: number;
    scene: Scene;
    funnel: number;
    peak: number;
}

export function actStateAt(p: number): ActState {
    const passed = BEATS.filter((at) => p >= at).length;
    const quantise = (v: number) => Math.round(v * CHART_STEPS) / CHART_STEPS;
    return {
        beat: passed,
        scene: SCENES.find(({ from }) => p >= from)?.scene ?? 'log',
        funnel: quantise(range(p, 0.81, 0.89)),
        peak: quantise(range(p, 0.87, 0.97)),
    };
}

export const sameState = (a: ActState, b: ActState): boolean =>
    a.beat === b.beat && a.scene === b.scene && a.funnel === b.funnel && a.peak === b.peak;

/** Nav bottom (76) plus room for the caption line above the card. */
const CAPTION_CLEAR = 136;

export interface DeskLayout {
    copyLeft: number;
    copyW: number;
    /** Card centre at the start (right half, beside the copy) and once landed (right of the copy). */
    cx0: number;
    cx1: number;
    cy: number;
    s0: number;
    s1: number;
}

export function deskLayout(vw: number, vh: number): DeskLayout {
    // From 1100 px the copy keeps a wide left margin.
    const copyLeft = vw >= 1100 ? 112 : 48;
    const gutterR = vw >= 1100 ? 64 : 40;
    const gap = 52;
    const copyW = clamp(0.31 * vw, 300, 460);
    const slotW = vw - copyLeft - copyW - gap - gutterR;
    const slotH = vh - 180;
    const s1 = Math.min(1, slotW / BACK.w, slotH / BACK.h);
    const s0 = Math.min(1, (vh - 210) / FRONT.h);
    const slotLeft = copyLeft + copyW + gap;
    const cx1 = slotLeft + slotW / 2;
    return {
        copyLeft,
        copyW,
        // Halfway between hugging the copy and the console's centre: one composition with the copy.
        cx0: lerp(slotLeft + (FRONT.w * s0) / 2, cx1, 0.5),
        cx1,
        // Low enough that the caption above the card clears the floating nav on short screens.
        cy: Math.max(vh * 0.53, CAPTION_CLEAR + (BACK.h * s1) / 2),
        s0,
        s1,
    };
}

export interface FlipPose {
    x: number;
    y: number;
    scale: number;
    /** rotateY in degrees, 0 (widget) → 180 (console). */
    turn: number;
    /** 0..1..0: how far the card is lifted toward the viewer mid-turn. */
    lift: number;
}

export function flipPose(p: number, layout: DeskLayout, reduced: boolean): FlipPose {
    const t = reduced ? 1 : easeInOutCubic(range(p, FLIP_START, FLIP_END));
    const travel = reduced ? 1 : easeInOutCubic(range(p, FLIP_START + 0.02, FLIP_END));
    const turn = reduced ? 0 : 180 * t;
    const lift = reduced ? 0 : Math.sin(Math.PI * t);
    const scale = lerp(layout.s0, layout.s1, travel) * (1 + 0.03 * lift);
    return {
        x: lerp(layout.cx0, layout.cx1, travel),
        y: layout.cy,
        scale,
        turn,
        lift,
    };
}

/** Reduced motion and the stacked layout cross the two faces over this window instead of turning. */
export const swapAt = (p: number): number => range(p, 0.1, 0.22);
