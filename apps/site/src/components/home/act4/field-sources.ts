// The collect opening: five review sources sit just inside the pearl's horizon, and each ring sentence
// rises out of the nearest one when scroll reaches its arrival point. Pure helpers plus one DOM writer.
import { VOICES } from '../data/voices';
import { PHASE, type Geometry } from './stage';
import { lerp, seededRandom } from '../ui/math';

export interface Point {
    x: number;
    y: number;
}

interface SourceSpot {
    /** Desktop: −1..1 of the row's spread around the pearl centre. Phones: fraction of the viewport width. */
    fx: number;
    /** How far inside the rim the label sits (px). */
    inset: number;
}

/** Desktop: one row centred on the pearl, as wide as the visible arc allows (fx is −1..1 of that spread). */
const DESKTOP_SPOTS: readonly SourceSpot[] = [-1, -0.5, 0, 0.5, 1].map((fx) => ({ fx, inset: 30 }));
const DESKTOP_SPREAD = 0.3;
/** Lowest a desktop label may sit, measured from the bottom edge. */
const BOTTOM_CLEAR = 48;
/** Phones: three on the rim, two a step lower, so five labels fit 360 px. */
const MOBILE_SPOTS: readonly SourceSpot[] = [
    { fx: 0.18, inset: 24 },
    { fx: 0.5, inset: 24 },
    { fx: 0.82, inset: 24 },
    { fx: 0.32, inset: 64 },
    { fx: 0.68, inset: 64 },
];

/** Label positions on the current pearl (they ride it while it sinks away in the pull-back). */
export function sourcePoints(g: Geometry, w: number, h: number, mobile: boolean): Point[] {
    const inner = Math.max(1, g.r - (mobile ? 0 : 30));
    const drop = Math.max(0, g.cy - (h - BOTTOM_CLEAR));
    const visible = drop < inner ? Math.sqrt(inner * inner - drop * drop) : inner;
    const spread = Math.min(DESKTOP_SPREAD * w, 0.92 * visible);
    return (mobile ? MOBILE_SPOTS : DESKTOP_SPOTS).map(({ fx, inset }) => {
        const x = mobile ? fx * w : g.cx + fx * spread;
        const r = Math.max(1, g.r - inset);
        const dx = Math.min(Math.abs(x - g.cx), r * 0.98);
        return { x, y: g.cy - Math.sqrt(r * r - dx * dx) };
    });
}

export const nearestSource = (points: readonly Point[], x: number): number =>
    points.reduce((best, pt, i) => (Math.abs(pt.x - x) < Math.abs(points[best].x - x) ? i : best), 0);

/** Scroll progress at which each sentence arrives; about a fifth are already on the rings at p = 0. */
export const ARRIVALS: readonly number[] = (() => {
    const rand = seededRandom(0x5011ec7);
    const keys = VOICES.map(() => rand());
    const order = keys.map((_, i) => i).sort((a, b) => keys[a] - keys[b]);
    const rank = new Array<number>(VOICES.length).fill(0);
    order.forEach((index, r) => {
        rank[index] = r;
    });
    return rank.map((r) => lerp(-0.025, PHASE.arriveEnd, r / Math.max(1, VOICES.length - 1)));
})();

/** Seconds one sentence takes to rise from its source to its ring. */
export const ARRIVE_SECONDS = 1.1;

/** Labels fade with the horizon; `pulse` (0..1 per source) brightens one while a sentence leaves it. */
export function writeSources(labels: readonly HTMLElement[], points: readonly Point[], alpha: number, pulse: readonly number[]): void {
    labels.forEach((label, i) => {
        const pt = points[i];
        if (!pt) return;
        label.style.opacity = alpha.toFixed(3);
        label.style.visibility = alpha > 0.01 ? 'visible' : 'hidden';
        if (alpha <= 0.01) return;
        label.style.transform = `translate3d(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
        label.style.setProperty('--pulse', (pulse[i] ?? 0).toFixed(3));
    });
}
