// Pure geometry for the review stage. Everything that places the pearl, the ring sentences,
// the dots or the label pills reads these functions. Easing and maths live in ui/math.
import { clamp, easeInOutCubic, lerp, range } from '../ui/math';

export const MOBILE_BREAKPOINT = 900;
export const TILT = (16 * Math.PI) / 180;
export const TURN_SECONDS = 90;
export const ANGULAR_SPEED = (Math.PI * 2) / TURN_SECONDS;

/** Pull-back keyframes in pull units (0 = pull starts, 1 = docked), kept from stage 1. */
const pullAt = (q: number): number => 0.12 + q * 0.2;

/**
 * Scroll phases of the 660vh stage: collect (sentences arrive from their sources), pull-back to the map,
 * map hold, the movers re-form, the trend re-form. Each layer starts arriving before the previous one is gone.
 */
export const PHASE = {
    arriveEnd: 0.1,
    heroOutEnd: pullAt(0.3),
    pullStart: pullAt(0),
    pullSpan: 0.2,
    dotsIn: [pullAt(0.7), pullAt(1.05)],
    copyIn: [pullAt(0.8), pullAt(1.15)],
    pillsIn: pullAt(0.95),
    hold: pullAt(1.3),
    mapOut: [0.49, 0.52],
    movers: [0.5, 0.61],
    companion: [0.49, 0.555],
    trend: [0.71, 0.82],
    line: [0.8, 0.89],
    chip: [0.87, 0.92],
} as const;

/** Copy beats: 0 collect, 1 map, 2 movers, 3 trend. */
const BEAT_STARTS: readonly number[] = [0, pullAt(0.4), 0.545, 0.7];
export const beatAt = (p: number): number => BEAT_STARTS.reduce((beat, start, i) => (p >= start ? i : beat), 0);

export interface Geometry {
    cx: number;
    cy: number;
    r: number;
}

export interface Projected {
    x: number;
    y: number;
    z: number;
}

export const isMobileWidth = (w: number): boolean => w < MOBILE_BREAKPOINT;

/** Camera progress of the pull-back (0 at hero, 1 docked). */
export const pullProgress = (p: number): number => easeInOutCubic((p - PHASE.pullStart) / PHASE.pullSpan);

/** Pearl top as a fraction of H: 0.735 from 900 px up, sinking to 0.84 at 720 px on short laptop screens. */
export const heroTopFraction = (h: number): number => 0.735 + 0.105 * clamp((900 - h) / 180);

/** Desktop ring gaps shrink with short viewports (never below 80%). */
export const ringGapScale = (w: number, h: number): number => (isMobileWidth(w) ? 1 : clamp(h / 900, 0.8, 1));

/** The opening horizon: a huge pearl whose top sits low in the frame, rings of sentences above it. */
function heroGeometry(w: number, h: number): Geometry {
    if (isMobileWidth(w)) {
        const r = Math.max(1.25 * w, 0.62 * h);
        return { cx: w / 2, cy: 0.8 * h + r, r };
    }
    const r = Math.max(0.6 * w, 0.95 * h);
    return { cx: w / 2, cy: heroTopFraction(h) * h + r, r };
}

/** Lowest y the docked mobile pearl's top may reach: the 76 px nav pill plus a 16 px gap. */
const MOBILE_NAV_CLEAR = 92;
/** Clear space between the docked pearl's right edge (pills included) and the map copy panel. */
export const DOCK_PANEL_GAP = 56;

function dockGeometry(w: number, h: number): Geometry {
    if (isMobileWidth(w)) {
        // Spec: cy 0.26·H, r min(0.4·W, 0.2·H). Keep its bottom (0.46·H, where the copy starts) but shrink it
        // so the top clears the nav on short phones instead of sliding under the pill.
        const bottom = 0.46 * h;
        const r = Math.min(0.4 * w, 0.2 * h, (bottom - MOBILE_NAV_CLEAR) / 2);
        return { cx: w / 2, cy: bottom - r, r };
    }
    // The copy panel starts at 0.58·W; 0.27·W − 56 keeps a 56 px gap to it on narrow desktops.
    return { cx: 0.31 * w, cy: 0.52 * h, r: Math.min(0.36 * h, 0.225 * w, 0.27 * w - DOCK_PANEL_GAP) };
}

/** The pearl's centre and radius at stage progress p (spec §3). */
export function stageGeometry(w: number, h: number, p: number): Geometry {
    const a = heroGeometry(w, h);
    const b = dockGeometry(w, h);
    const c = companionGeometry(w, h);
    const e = pullProgress(p);
    const k = companionProgress(p);
    const docked = { cx: lerp(a.cx, b.cx, e), cy: lerp(a.cy, b.cy, e), r: a.r * Math.pow(b.r / a.r, e) };
    if (k <= 0) return docked;
    return { cx: lerp(docked.cx, c.cx, k), cy: lerp(docked.cy, c.cy, k), r: docked.r * Math.pow(c.r / docked.r, k) };
}

/** 0 while the pearl holds the map, 1 once it has become the small companion of the charts. */
export const companionProgress = (p: number): number => easeInOutCubic(range(p, PHASE.companion[0], PHASE.companion[1]));

/** Left edge of the chart copy: a wider margin from WIDE_MIN_WIDTH (charts.css matches). */
const WIDE_MIN_WIDTH = 1100;
const copyLeft = (w: number): number => (w >= WIDE_MIN_WIDTH ? Math.max(136, 0.09 * w) : Math.max(48, 0.07 * w));

/** The charts' companion: a small pearl top left above the copy (top right on phones, beside the copy). */
function companionGeometry(w: number, h: number): Geometry {
    if (isMobileWidth(w)) {
        const r = 22;
        return { cx: w - 20 - r, cy: MOBILE_NAV_CLEAR + 8 + r, r };
    }
    const r = clamp(0.05 * h, 30, 46);
    return { cx: copyLeft(w) + r, cy: Math.max(104 + r, 0.22 * h), r };
}

/** Project a sphere point (lat, lon in radians) with rotation and the fixed tilt toward the viewer. */
export function projectPoint(lat: number, lon: number, rot: number, g: Geometry): Projected {
    const cl = Math.cos(lat);
    const x = cl * Math.sin(lon + rot);
    const y = Math.sin(lat);
    const z = cl * Math.cos(lon + rot);
    const y2 = y * Math.cos(TILT) - z * Math.sin(TILT);
    const z2 = y * Math.sin(TILT) + z * Math.cos(TILT);
    return { x: g.cx + g.r * x, y: g.cy - g.r * y2, z: z2 };
}

/** Rotation that brings longitude `lon` to the front of the sphere. */
export const frontRotation = (lon: number): number => -lon;
