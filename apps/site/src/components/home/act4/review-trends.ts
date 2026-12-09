// Sample numbers for the 평점을 움직이는 이야기 and 최근 변화 charts (stage-2 spec §4). Kept beside the act
// because data/voices.ts carries only the map themes. Fictional store "오후 스튜디오".
import type { ThemeKey } from '../data/voices';
import { clamp } from '../ui/math';

export interface Mover {
    theme: ThemeKey;
    /** Change in the average rating attributed to the theme. */
    pull: number;
    uncertain?: boolean;
}

/** Sorted by pull, most negative first. */
export const MOVERS: readonly Mover[] = [
    { theme: 'lasting', pull: -0.27 },
    { theme: 'batch', pull: -0.11 },
    { theme: 'pump', pull: -0.07 },
    { theme: 'opening', pull: 0.01, uncertain: true },
    { theme: 'packaging', pull: 0.04 },
    { theme: 'gift', pull: 0.07 },
    { theme: 'delivery', pull: 0.07 },
    { theme: 'soft', pull: 0.15 },
];

export const MOVER_MAX = 0.27;
/** Share of a row's track the longest bar takes on its side of the centre line (the rest holds the value). */
export const BAR_SPAN = 0.36;

/** Signed with a true minus sign: −0.27, +0.15. */
export const formatPull = (v: number): string => `${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(2)}`;

/** Bar length as a fraction of the track width. */
export const barFraction = (pull: number): number => (Math.abs(pull) / MOVER_MAX) * BAR_SPAN;

export interface Month {
    month: number;
    year?: number;
    count: number;
    mean: number;
}

/** 2025-10 → 2026-11; the last month is partial. */
export const MONTHS: readonly Month[] = [
    { month: 10, year: 2025, count: 37, mean: 4.49 },
    { month: 11, count: 30, mean: 4.24 },
    { month: 12, count: 24, mean: 4.21 },
    { month: 1, year: 2026, count: 21, mean: 4.48 },
    { month: 2, count: 30, mean: 4.67 },
    { month: 3, count: 50, mean: 4.44 },
    { month: 4, count: 87, mean: 4.26 },
    { month: 5, count: 137, mean: 4.58 },
    { month: 6, count: 176, mean: 4.43 },
    { month: 7, count: 195, mean: 4.42 },
    { month: 8, count: 169, mean: 4.11 },
    { month: 9, count: 125, mean: 4.15 },
    { month: 10, count: 130, mean: 3.82 },
    { month: 11, count: 60, mean: 3.93 },
];

/** The last three columns cover the recent 90 days. */
export const RECENT_MONTHS = 3;
export const RECENT_MEAN = 3.98;
export const PREVIOUS_MEAN = 4.45;
export const RISING_THEME: ThemeKey = 'batch';
/** 최근 향이 연해졌어요 per month: 3, 3, 5, 18, 10, 16 over the last six full months, the rest spread thinly. */
export const RISING_BY_MONTH: readonly number[] = [0, 1, 0, 1, 0, 1, 1, 3, 3, 5, 18, 10, 16, 4];

/** Plot bands as fractions of the plot height: the mean line on top, the count columns below. */
const MEAN_HI = 4.75;
const MEAN_LO = 3.75;
const MEAN_TOP = 0.04;
const MEAN_BAND = 0.28;
export const COLUMN_BAND = 0.58;

/** y of a mean rating inside the plot, as a fraction of its height from the top. */
export const meanY = (v: number): number => MEAN_TOP + clamp((MEAN_HI - v) / (MEAN_HI - MEAN_LO)) * MEAN_BAND;

/** Column centre x as a fraction of the plot width. */
export const columnX = (i: number): number => (i + 0.5) / MONTHS.length;
