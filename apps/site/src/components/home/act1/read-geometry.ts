// The reading scene's layout: the product page frame and the copy column for a viewport. Pure functions.
import { clamp } from '../ui/math';

export interface ReadLayout {
    W: number;
    H: number;
    isMobile: boolean;
    /** Product page frame size and top-left, view px. */
    fw: number;
    fh: number;
    fx: number;
    fy: number;
    /** Copy column, view px. */
    copy: { left: number; top: number; width: number; height: number };
}

export const MOBILE_MAX = 900;
const NAV_CLEAR = 84;
const MOBILE_TOP = 76;

function desktopLayout(W: number, H: number): ReadLayout {
    const fw = Math.round(clamp(0.34 * W, 380, 500));
    const fy = Math.max(NAV_CLEAR + 6, 0.1 * H);
    const fh = Math.round(H - fy - 0.06 * H);
    const fx = Math.max(0.07 * W, W / 2 - fw - 0.045 * W);
    const left = fx + fw + Math.max(64, 0.06 * W);
    return { W, H, isMobile: false, fw, fh, fx, fy, copy: { left, top: fy, width: Math.min(600, W - left - 0.06 * W), height: fh } };
}

/** Mobile: the page above, the copy and its list below. */
function mobileLayout(W: number, H: number): ReadLayout {
    const fw = W - 32;
    const fh = Math.round((H < 700 ? 0.38 : 0.44) * H);
    const top = MOBILE_TOP + fh + 18;
    return { W, H, isMobile: true, fw, fh, fx: 16, fy: MOBILE_TOP, copy: { left: 16, top, width: W - 32, height: H - top - 14 } };
}

export function readLayout(W: number, H: number): ReadLayout {
    return W < MOBILE_MAX ? mobileLayout(W, H) : desktopLayout(W, H);
}
