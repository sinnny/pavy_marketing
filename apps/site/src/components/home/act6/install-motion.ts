// Pure timeline of the 시작하다 steps scene: scroll progress in, every visual value out. No DOM.
import { easeInOutCubic, easeOutCubic, range } from '../ui/math';

/** Scroll windows of the four steps inside the pinned section; 0.90–1 is the hold. */
export const STEP_WINDOWS = [
    [0.02, 0.24],
    [0.24, 0.46],
    [0.46, 0.68],
    [0.68, 0.9],
] as const;

export const STEP_COUNT = STEP_WINDOWS.length;

/** Index of the step whose window `p` is in (step 0 also covers the lead-in). */
export const stepAt = (p: number): number =>
    STEP_WINDOWS.reduce((current, [start], i) => (p >= start ? i : current), 0);

export interface InstallFrame {
    /** Rail fill per step, 0..1. */
    fills: readonly number[];
    /** Step 1: characters of the domain typed, and the "48개 발견" line. */
    domainChars: number;
    found: number;
    /** Step 2: each product row fans out of the found line (0..1), then is ticked. */
    rows: readonly number[];
    done: readonly boolean[];
    indexed: number;
    /** Step 3: the code card rolls up over the list, then the snippet types. */
    codeReveal: number;
    snippetChars: number;
    /** Step 4: the code card folds into the install-check row; the launcher lands on the store page. */
    collapse: number;
    codeFade: number;
    checkIn: number;
    preview: number;
    detected: boolean;
}

interface FrameInput {
    p: number;
    reduced: boolean;
    domainLength: number;
    snippetLength: number;
    rowCount: number;
}

const ROW_STAGGER = 0.07;
const TICK_START = 0.38;
const TICK_STAGGER = 0.1;

/**
 * Every value is a pure function of progress, so scrubbing backwards restores each earlier state.
 * Reduced motion: each step's local progress snaps to 0 or 1, and the CSS cross-fades the change.
 */
export function installFrame({ p, reduced, domainLength, snippetLength, rowCount }: FrameInput): InstallFrame {
    const step = stepAt(p);
    const local = STEP_WINDOWS.map(([start, end], i) => (reduced ? (step >= i ? 1 : 0) : range(p, start, end)));
    const [t1, t2, t3, t4] = local;
    const rowIndexes = Array.from({ length: rowCount }, (_, i) => i);
    return {
        fills: local,
        domainChars: Math.round(range(t1, 0.04, 0.6) * domainLength),
        found: range(t1, 0.68, 0.88),
        rows: rowIndexes.map((i) => easeOutCubic(range(t2, i * ROW_STAGGER, 0.32 + i * ROW_STAGGER))),
        done: rowIndexes.map((i) => t2 >= TICK_START + i * TICK_STAGGER),
        indexed: range(t2, 0.86, 0.98),
        codeReveal: easeInOutCubic(range(t3, 0, 0.32)),
        snippetChars: Math.round(range(t3, 0.34, 0.9) * snippetLength),
        collapse: easeInOutCubic(range(t4, 0, 0.3)),
        codeFade: range(t4, 0.2, 0.32),
        checkIn: range(t4, 0.28, 0.44),
        preview: easeOutCubic(range(t4, 0.28, 0.6)),
        detected: t4 >= 0.62,
    };
}
