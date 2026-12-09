// The hero and the scene after it: where the pearl, the two headline lines, the bubble and the reading sit
// at the start and at the end, for a viewport. Pure functions over sizes measured on resize.
import { dawnHorizon, type DawnDisc } from '../ui/dawn-shader';
import { clamp } from '../ui/math';
import { MOBILE_MAX } from './read-geometry';

export interface Box {
    x: number;
    y: number;
    w: number;
    h: number;
}

export type Disc = DawnDisc;

/** A headline line's end: its centre in view px and its scale from the hero size. */
export interface Spot {
    x: number;
    y: number;
    s: number;
}

/** A hairline from (x1, y1) to (x2, y2), view px. */
export interface Segment {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
}

export interface HeroSizes {
    W: number;
    H: number;
    /** The headline's font size, px. */
    fontPx: number;
    /** The two headline lines where the hero lays them out (untransformed). */
    lines: readonly [Box, Box];
    bubble: { w: number; h: number };
    /** The reading's size, and its question line's left edge and centre inside it. */
    reading: { w: number; h: number; qx: number; qy: number };
    name: { w: number; h: number };
}

export interface HeroLayout {
    isMobile: boolean;
    /** The camera at the first screen (the sketch's p = 0) and pulled back at the end of the scene. */
    hero: Disc;
    end: Disc;
    lineEnd: readonly [Spot, Spot];
    /** Top-left corners, view px. */
    bubble: { x: number; y: number };
    reading: { x: number; y: number };
    name: { x: number; y: number } | null;
    wireIn: Segment;
    wireOut: Segment;
}

const WIRE_PAD = 14;
const MOBILE_TOP = 84;
/** The whole pearl at the end: this share of the view height, and never wider than this share of the width. */
const END_R_H = 0.24;
const END_R_W = 0.2;
const NAME_GAP = 30;

/** Where a horizontal line at height y meets the pearl's edge on one side. */
function edgeX(d: Disc, y: number, side: 1 | -1): number {
    const dy = clamp(Math.abs(y - d.cy), 0, d.r * 0.96);
    return d.cx + side * Math.sqrt(d.r * d.r - dy * dy);
}

function desktopLayout(z: HeroSizes): HeroLayout {
    const { W, H } = z;
    const end: Disc = { cx: W / 2, cy: H / 2, r: Math.min(END_R_H * H, END_R_W * W) };
    const s = clamp(0.029 * W, 38, 44) / z.fontPx;
    const lineH = z.lines[0].h * s;
    const xL = (end.cx - end.r) * 0.52;
    const xR = W - xL;
    const lineY = end.cy - end.r + lineH / 2;
    const under = lineY + lineH / 2;
    const bubble = { x: xL - z.bubble.w / 2, y: under + 28 };
    const reading = { x: xR - z.reading.w / 2, y: under + 22 };
    const inY = bubble.y + z.bubble.h / 2;
    const outY = reading.y + z.reading.qy;
    return {
        isMobile: false,
        hero: dawnHorizon(W, H),
        end,
        lineEnd: [{ x: xL, y: lineY, s }, { x: xR, y: lineY, s }],
        bubble,
        reading,
        name: { x: end.cx - z.name.w / 2, y: end.cy + end.r + NAME_GAP },
        wireIn: { x1: bubble.x + z.bubble.w + WIRE_PAD, y1: inY, x2: edgeX(end, inY, -1) - WIRE_PAD, y2: inY },
        wireOut: { x1: edgeX(end, outY, 1) + WIRE_PAD, y1: outY, x2: reading.x + z.reading.qx - WIRE_PAD, y2: outY },
    };
}

/** Mobile: 구매자는 묻고 and the bubble above the pearl, 운영자는 압니다 and the reading below it. */
function mobileLayout(z: HeroSizes): HeroLayout {
    const { W, H } = z;
    const s = clamp(0.077 * W, 26, 30) / z.fontPx;
    const lineH = z.lines[0].h * s;
    const wire = 30;
    const above = lineH + 12 + z.bubble.h + wire;
    const below = wire + lineH + 10 + z.reading.h + 20;
    // The pearl takes what is left.
    const room = H - MOBILE_TOP - above - below;
    const r = clamp(room / 2, 0.2 * W, 0.32 * W);
    const top = MOBILE_TOP + Math.max(0, (room - 2 * r) * 0.5);
    const end: Disc = { cx: W / 2, cy: top + above + r, r };
    const bubble = { x: W / 2 - z.bubble.w / 2, y: top + lineH + 12 };
    const line2Y = end.cy + r + wire + lineH / 2;
    const reading = { x: W / 2 - z.reading.w / 2, y: line2Y + lineH / 2 + 10 };
    return {
        isMobile: true,
        hero: dawnHorizon(W, H),
        end,
        lineEnd: [{ x: W / 2, y: top + lineH / 2, s }, { x: W / 2, y: line2Y, s }],
        bubble,
        reading,
        name: null,
        wireIn: { x1: W / 2, y1: bubble.y + z.bubble.h + 8, x2: W / 2, y2: end.cy - r - 8 },
        wireOut: { x1: W / 2, y1: end.cy + r + 8, x2: W / 2, y2: line2Y - lineH / 2 - 6 },
    };
}

export function heroLayout(z: HeroSizes): HeroLayout {
    return z.W < MOBILE_MAX ? mobileLayout(z) : desktopLayout(z);
}
