// Where every review dot lands in the two charts, from rects measured on resize (never per frame).
import { MAX_COLUMN, REVIEW_DOTS } from './field-dots';
import { COLUMN_BAND, MONTHS, MOVERS, columnX } from './review-trends';
import { clamp } from '../ui/math';

export interface Rect {
    x: number;
    y: number;
    w: number;
    h: number;
}

export interface DotTargets {
    x: Float32Array;
    y: Float32Array;
    radius: number;
}

/** Bar dot radius as a share of the bar's thickness, kept between these bounds. */
const BAR_DOT_SHARE = 0.06;
const BAR_DOT_MIN = 1.3;
const BAR_DOT_MAX = 1.8;
/** Share of the bar's thickness the dots fill, so the solid bar reads slightly fuller than its dots. */
const BAR_FILL = 0.78;
/** Column width as a share of its month slot. */
const COLUMN_SHARE = 0.6;

/**
 * Bars grow from the centre line over the measured solid bars (CSS sizes them per breakpoint);
 * unclustered dots line up along the centre line itself.
 */
export function barTargets(tracks: readonly Rect[], bars: readonly Rect[]): DotTargets | null {
    if (tracks.length !== MOVERS.length || bars.length !== MOVERS.length) return null;
    const first = tracks[0];
    const last = tracks[tracks.length - 1];
    const axisX = first.x + first.w / 2;
    const axisTop = first.y;
    const axisH = last.y + last.h - first.y;
    const x = new Float32Array(REVIEW_DOTS.length);
    const y = new Float32Array(REVIEW_DOTS.length);
    REVIEW_DOTS.forEach((dot, i) => {
        if (dot.row < 0) {
            x[i] = axisX;
            y[i] = axisTop + dot.barV * axisH;
            return;
        }
        const bar = bars[dot.row];
        const along = dot.barU * bar.w;
        x[i] = MOVERS[dot.row].pull < 0 ? bar.x + bar.w - along : bar.x + along;
        y[i] = bar.y + bar.h / 2 + (dot.barV - 0.5) * bar.h * BAR_FILL;
    });
    return { x, y, radius: clamp(bars[0].h * BAR_DOT_SHARE, BAR_DOT_MIN, BAR_DOT_MAX) };
}

/** Dots per column row (k) that gives the largest spacing while the tallest column fits its band. */
function columnGrid(columnW: number, maxH: number): { k: number; s: number } {
    const options = Array.from({ length: 11 }, (_, i) => i + 2).map((k) => ({
        k,
        s: Math.min(columnW / k, maxH / Math.ceil(MAX_COLUMN / k)),
    }));
    return options.reduce((best, o) => (o.s > best.s ? o : best), options[0]);
}

/** Fourteen monthly columns stacked from the plot's bottom edge, height by review count. */
export function columnTargets(plot: Rect): DotTargets {
    const slot = plot.w / MONTHS.length;
    const { k, s } = columnGrid(slot * COLUMN_SHARE, plot.h * COLUMN_BAND);
    const x = new Float32Array(REVIEW_DOTS.length);
    const y = new Float32Array(REVIEW_DOTS.length);
    REVIEW_DOTS.forEach((dot, i) => {
        const col = dot.stack % k;
        const row = Math.floor(dot.stack / k);
        x[i] = plot.x + columnX(dot.month) * plot.w + (col - (k - 1) / 2) * s;
        y[i] = plot.y + plot.h - (row + 0.5) * s;
    });
    return { x, y, radius: clamp(s * 0.36, 1, 2.4) };
}
