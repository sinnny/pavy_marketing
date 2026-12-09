// The review dots: one dot per review (1,284). Each dot has a place on the sphere (clustered by theme),
// a slot in its theme's bar of the movers chart and a slot in its month's column of the trend chart.
// Pure and seeded, computed once; the draw module flies dots between those places by scroll.
import { REVIEW_TOTAL, THEMES } from '../data/voices';
import { CENTROIDS, DOT_SIGMA, jittered, scattered } from './field-layout';
import { MONTHS, MOVERS, RISING_BY_MONTH, RISING_THEME } from './review-trends';
import { seededRandom } from '../ui/math';

const SCATTER_SHARE = 0.07;
/** Movers flights: rows leave the sphere one after another (in q units of the movers window). */
const ROW_STEP = 0.055;
const ROW_JITTER = 0.14;
const LOOSE_DELAY = 0.46;
/** Trend flights: columns fill left to right, each column from the bottom up. */
const MONTH_STEP = 0.03;
const STACK_SPREAD = 0.22;
/** Flight lengths in q units of their window. */
export const MOVER_DUR = 0.42;
export const TREND_DUR = 0.35;

/** q at which a movers row's last dot lands; its bar solidifies just after. */
export const rowSettle = (row: number): number => row * ROW_STEP + ROW_JITTER + MOVER_DUR;

export interface ReviewDot {
    lat: number;
    lon: number;
    /** Index into THEMES, -1 when unclustered. */
    theme: number;
    /** Row in MOVERS, -1 when unclustered (those form the centre line). */
    row: number;
    /** 0..1 along the bar from the centre line outward, by arrival order. */
    barU: number;
    /** 0..1 across the bar's thickness. */
    barV: number;
    moverDelay: number;
    /** −1..1 sideways bend of the flight path. */
    bend: number;
    month: number;
    /** Position in its month's column, from the bottom. */
    stack: number;
    trendDelay: number;
    rising: boolean;
}

type Seed = Pick<ReviewDot, 'lat' | 'lon' | 'theme'>;

function sphereSeeds(rand: () => number): Seed[] {
    const total = THEMES.reduce((sum, theme) => sum + theme.count, 0);
    const clustered = THEMES.flatMap((theme, i) => {
        const n = Math.round((theme.count / total) * REVIEW_TOTAL * (1 - SCATTER_SHARE));
        return Array.from({ length: n }, () => ({ ...jittered(CENTROIDS[i], DOT_SIGMA, rand), theme: i }));
    });
    const loose = Array.from({ length: Math.max(0, REVIEW_TOTAL - clustered.length) }, () => ({ ...scattered(rand), theme: -1 }));
    return [...clustered, ...loose];
}

const ROW_OF_THEME: readonly number[] = THEMES.map((theme) => MOVERS.findIndex((m) => m.theme === theme.key));

/** Rank of each item by key within its group (0 = smallest key). */
function ranks(groups: readonly number[], keys: readonly number[]): number[] {
    const order = keys.map((_, i) => i).sort((a, b) => keys[a] - keys[b]);
    const seen = new Map<number, number>();
    const out = new Array<number>(keys.length).fill(0);
    order.forEach((i) => {
        const n = seen.get(groups[i]) ?? 0;
        out[i] = n;
        seen.set(groups[i], n + 1);
    });
    return out;
}

/** Month column sizes scaled so the columns hold every dot exactly once. */
function monthSizes(total: number): number[] {
    const sum = MONTHS.reduce((s, m) => s + m.count, 0);
    const sizes = MONTHS.map((m) => Math.round((m.count / sum) * total));
    const peak = sizes.indexOf(Math.max(...sizes));
    return sizes.map((n, i) => (i === peak ? n + total - sizes.reduce((s, v) => s + v, 0) : n));
}

function shuffled(list: readonly number[], rand: () => number): number[] {
    return list.map((v) => ({ v, k: rand() })).sort((a, b) => a.k - b.k).map(({ v }) => v);
}

/** Month of each dot: the rising theme follows its own monthly pattern, everyone else fills the rest. */
function assignMonths(seeds: readonly Seed[], rand: () => number): number[] {
    const risingIndex = THEMES.findIndex((theme) => theme.key === RISING_THEME);
    const sizes = monthSizes(seeds.length);
    const rising = shuffled(seeds.flatMap((s, i) => (s.theme === risingIndex ? [i] : [])), rand);
    const risingSlots = RISING_BY_MONTH.flatMap((n, month) => Array.from({ length: Math.min(n, sizes[month]) }, () => month));
    const months = new Array<number>(seeds.length).fill(-1);
    rising.slice(0, risingSlots.length).forEach((dot, k) => {
        months[dot] = risingSlots[k];
    });
    const used = MONTHS.map((_, month) => risingSlots.filter((m) => m === month).length);
    const freeSlots = sizes.flatMap((n, month) => Array.from({ length: Math.max(0, n - used[month]) }, () => month));
    const rest = shuffled(months.flatMap((m, i) => (m < 0 ? [i] : [])), rand);
    rest.forEach((dot, k) => {
        months[dot] = freeSlots[k] ?? MONTHS.length - 1;
    });
    return months;
}

export const REVIEW_DOTS: readonly ReviewDot[] = (() => {
    const rand = seededRandom(0x2c0ffee5);
    const seeds = sphereSeeds(rand);
    const risingIndex = THEMES.findIndex((theme) => theme.key === RISING_THEME);
    const rows = seeds.map((s) => (s.theme < 0 ? -1 : ROW_OF_THEME[s.theme]));
    const moverDelays = rows.map((row) => (row < 0 ? LOOSE_DELAY + rand() * 0.08 : row * ROW_STEP + rand() * ROW_JITTER));
    const barRank = ranks(rows, moverDelays);
    const rowSize = rows.reduce((map, row) => map.set(row, (map.get(row) ?? 0) + 1), new Map<number, number>());
    const months = assignMonths(seeds, rand);
    // Rising dots sit on top of their column, so the chip lights a visible band.
    const stackKeys = seeds.map((s) => (s.theme === risingIndex ? 1 : 0) + rand() * 0.9);
    const stacks = ranks(months, stackKeys);
    const monthSize = months.reduce((map, m) => map.set(m, (map.get(m) ?? 0) + 1), new Map<number, number>());
    return seeds.map((seed, i) => ({
        ...seed,
        row: rows[i],
        barU: (barRank[i] + 0.5) / (rowSize.get(rows[i]) ?? 1),
        barV: rand(),
        moverDelay: moverDelays[i],
        bend: rand() * 2 - 1,
        month: months[i],
        stack: stacks[i],
        trendDelay: months[i] * MONTH_STEP + (stacks[i] / (monthSize.get(months[i]) ?? 1)) * STACK_SPREAD,
        rising: seed.theme === risingIndex,
    }));
})();

/** Tallest column, for the column scale. */
export const MAX_COLUMN: number = Math.max(...REVIEW_DOTS.map((d) => d.stack + 1));
