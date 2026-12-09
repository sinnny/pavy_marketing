// Per-frame writers for the map layers: the label pills and the quote card (dots: field-dots-draw).
// Called from the single field rAF loop; no layout reads here.
import { CENTROIDS } from './field-layout';
import { DOCK_PANEL_GAP, PHASE, projectPoint, type Geometry } from './stage';
import { clamp, easeOutExpo, smoothstep } from '../ui/math';

export interface PillFrame {
    p: number;
    g: Geometry;
    rot: number;
    active: number;
    instant: boolean;
    widths: readonly number[];
    viewW: number;
    mobile: boolean;
    /** 1 while the map holds, falling to 0 as the dots leave for the charts. */
    fade: number;
}

const PILL_ANCHOR = 9;
const PILL_HALF_H = 13;
const PILL_ENTER_STEP = 0.014;
const PILL_ENTER_SPAN = 0.08;
/** A pill fades as its box crosses this far past the disc edge and is gone beyond the second value. */
const RIM_OVERFLOW: readonly [number, number] = [6, 12];
const PANEL_LEFT = 0.58;

/** How far (px) the pill box at anchor (x, y) reaches past the disc edge; negative when inside. */
function rimOverflow(x: number, y: number, width: number, g: Geometry): number {
    const dx = Math.max(Math.abs(x - PILL_ANCHOR - g.cx), Math.abs(x - PILL_ANCHOR + width - g.cx));
    const dy = Math.abs(y - g.cy) + PILL_HALF_H;
    return Math.hypot(dx, dy) - g.r;
}

/** Label pills spring in with a stagger once the map assembles and follow their centroid. */
export function writePills(pills: readonly HTMLElement[], frame: PillFrame): void {
    const panelLimit = frame.mobile ? Infinity : PANEL_LEFT * frame.viewW - DOCK_PANEL_GAP;
    pills.forEach((pill, i) => {
        const c = CENTROIDS[i];
        const pt = projectPoint(c.lat, c.lon, frame.rot, frame.g);
        const width = frame.widths[i] ?? 0;
        const enter = frame.instant ? 1 : easeOutExpo(clamp((frame.p - (PHASE.pillsIn + i * PILL_ENTER_STEP)) / PILL_ENTER_SPAN));
        const front = smoothstep(0.3, 0.5, pt.z);
        // Pills never hang off the pearl: fade out near the rim and before reaching the copy panel.
        const inside = 1 - smoothstep(RIM_OVERFLOW[0], RIM_OVERFLOW[1], rimOverflow(pt.x, pt.y, width, frame.g));
        const clear = 1 - smoothstep(-RIM_OVERFLOW[0], 0, pt.x - PILL_ANCHOR + width - panelLimit);
        const focus = frame.active < 0 || frame.active === i ? 1 : 0.45;
        const shown = enter * front * inside * clear * frame.fade;
        // Reduced motion: a pill is either fully shown or hidden, never a half-faded ghost at the rim.
        const alpha = (frame.instant ? (shown >= 0.5 ? 1 : 0) : shown) * focus;
        pill.style.opacity = alpha.toFixed(3);
        pill.style.visibility = alpha > 0.01 ? 'visible' : 'hidden';
        pill.style.transform = `translate3d(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px, 0) translate(-${PILL_ANCHOR}px, -50%) scale(${(0.88 + 0.12 * enter).toFixed(3)})`;
    });
}

export interface QuoteFrame {
    g: Geometry;
    rot: number;
    active: number;
    alpha: number;
    mobile: boolean;
    width: number;
    viewW: number;
}

/** Desktop: beside the active pill, kept left of the copy panel. Mobile: centred on the lower pearl. */
export function writeQuote(card: HTMLElement, frame: QuoteFrame): void {
    card.style.opacity = frame.alpha.toFixed(3);
    card.style.visibility = frame.alpha > 0.01 ? 'visible' : 'hidden';
    if (frame.active < 0) return;
    if (frame.mobile) {
        // Bottom edge just below the pearl's rim; the active cluster turns to the upper front.
        const x = (frame.viewW - frame.width) / 2;
        const y = frame.g.cy + frame.g.r + 20;
        card.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translateY(-100%)`;
        return;
    }
    const c = CENTROIDS[frame.active];
    const pt = projectPoint(c.lat, c.lon, frame.rot, frame.g);
    const maxX = 0.58 * frame.viewW - frame.width - 24;
    const x = clamp(pt.x - 9, 16, maxX);
    // Below the pill on the upper half of the pearl, above it on the lower half.
    const below = pt.y <= frame.g.cy;
    const y = below ? pt.y + 22 : pt.y - 22;
    card.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)${below ? '' : ' translateY(-100%)'}`;
}
