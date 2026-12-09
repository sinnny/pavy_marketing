import { useImperativeHandle, useRef, type ReactNode, type Ref } from 'react';
import { lerp, range, smoothstep } from '../ui/math';
import type { PinnedFrame } from '../ui/usePinned';
import { BACK, FRONT, deskLayout, flipPose, swapAt, type DeskLayout, type FlipPose } from './act3-timeline';

export interface FlipHandle {
    /** Called from the act's scroll loop: writes transforms and opacities only. */
    update(p: number, frame: PinnedFrame, stacked: boolean): void;
}

interface FlipCardProps {
    front: ReactNode;
    back: ReactNode;
    frontCaption: string;
    backCaption: string;
    ref?: Ref<FlipHandle>;
}

type Els = Record<
    'card' | 'front' | 'back' | 'shadeF' | 'shadeB' | 'sheenF' | 'sheenB' | 'caption' | 'capF' | 'capB' | 'wipe' | 'wipeIn' | 'edge',
    HTMLElement | null
>;

const SHADE_MAX = 0.55;
const SHEEN_OPACITY = 0.85;

const shadeFor = (away: number): string => (Math.pow(away, 1.6) * SHADE_MAX).toFixed(3);

/** A light band crossing a face while it turns through `window` of the turn (degrees). */
function sheen(el: HTMLElement | null, turn: number, from: number, to: number) {
    if (!el) return;
    const k = range(turn, from, to);
    el.style.opacity = (Math.sin(Math.PI * k) * SHEEN_OPACITY).toFixed(3);
    el.style.transform = `translate3d(${(-120 + 340 * k).toFixed(1)}%, 0, 0) skewX(-14deg)`;
}

function writeFlip(els: Els, pose: FlipPose, reducedSwap: number | null) {
    const { card, front, back, shadeF, shadeB, caption, capF, capB } = els;
    if (!card || !caption || !capF || !capB || !front || !back) return;
    const { x, y, scale, turn, lift } = pose;
    card.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotateX(${(-6 * lift).toFixed(2)}deg) rotateY(${turn.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
    // Promote only while turning, so the resting console rasterises crisp at its final scale.
    card.style.willChange = turn > 0.5 && turn < 179.5 ? 'transform' : 'auto';
    const turning = reducedSwap === null;
    if (shadeF) shadeF.style.opacity = turning ? shadeFor(Math.min(turn, 90) / 90) : '0';
    if (shadeB) shadeB.style.opacity = turning ? shadeFor((180 - Math.max(turn, 90)) / 90) : '0';
    sheen(els.sheenF, turn, 28, 90);
    sheen(els.sheenB, turn, 90, 152);

    const swap = reducedSwap ?? smoothstep(80, 100, turn);
    if (reducedSwap !== null) {
        front.style.opacity = (1 - swap).toFixed(3);
        back.style.opacity = swap.toFixed(3);
    } else {
        front.style.opacity = '';
        back.style.opacity = '';
    }

    const half = (lerp(FRONT.h, BACK.h, swap) / 2) * scale;
    caption.style.transform = `translate3d(${x.toFixed(1)}px, ${(y - half - 30).toFixed(1)}px, 0)`;
    capF.style.opacity = (1 - swap).toFixed(3);
    capB.style.opacity = swap.toFixed(3);
}

/** Stacked layout: no turn; the console wipes in from the right over the widget. */
function writeWipe(els: Els, p: number, reduced: boolean) {
    const { front, wipe, wipeIn, edge, back } = els;
    if (!front || !wipe || !wipeIn || !edge || !back) return;
    const w = swapAt(p);
    if (reduced) {
        front.style.opacity = (1 - w).toFixed(3);
        back.style.opacity = w.toFixed(3);
        return;
    }
    const hidden = ((1 - w) * 100).toFixed(2);
    wipe.style.transform = `translate3d(${hidden}%, 0, 0)`;
    wipeIn.style.transform = `translate3d(-${hidden}%, 0, 0)`;
    edge.style.opacity = (Math.sin(Math.PI * w) * 0.9).toFixed(3);
    // The widget steps back under the incoming console and is gone once the wipe lands.
    front.style.transform = `translate3d(${(-4 * w).toFixed(2)}%, 0, 0) scale(${(1 - 0.06 * w).toFixed(4)})`;
    front.style.opacity = (1 - w).toFixed(3);
}

/** Drops the other mode's inline styles when the layout or the motion preference changes. */
function clearStyles(els: Els) {
    Object.values(els).forEach((el) => {
        if (!el) return;
        el.style.transform = '';
        el.style.opacity = '';
        el.style.willChange = '';
    });
}

/**
 * One object, two faces: the shopper widget turns over on its vertical axis and its back is the operator
 * console. Shading and a light band at the edge-on moment sell the turn.
 */
export default function FlipCard({ front, back, frontCaption, backCaption, ref }: FlipCardProps) {
    const els = useRef<Els>({
        card: null, front: null, back: null, shadeF: null, shadeB: null, sheenF: null, sheenB: null,
        caption: null, capF: null, capB: null, wipe: null, wipeIn: null, edge: null,
    });
    const cache = useRef<{ vw: number; vh: number; layout: DeskLayout | null; key: string; mode: string }>({
        vw: 0, vh: 0, layout: null, key: '', mode: '',
    });
    const bind = (name: keyof Els) => (el: HTMLElement | null) => {
        els.current[name] = el;
    };

    useImperativeHandle(ref, () => ({
        update(p, frame, stacked) {
            const memo = cache.current;
            const key = `${p.toFixed(5)}|${frame.vw}|${frame.vh}|${stacked}|${frame.reduced}`;
            if (key === memo.key) return;
            memo.key = key;
            const mode = `${stacked}|${frame.reduced}`;
            if (mode !== memo.mode) {
                memo.mode = mode;
                clearStyles(els.current);
            }
            if (stacked) {
                writeWipe(els.current, p, frame.reduced);
                return;
            }
            if (!memo.layout || memo.vw !== frame.vw || memo.vh !== frame.vh) {
                cache.current = { ...memo, vw: frame.vw, vh: frame.vh, layout: deskLayout(frame.vw, frame.vh) };
            }
            const layout = cache.current.layout as DeskLayout;
            writeFlip(els.current, flipPose(p, layout, frame.reduced), frame.reduced ? swapAt(p) : null);
        },
    }), []);

    return (
        <div className="a3-stage" aria-hidden="true">
            <div ref={bind('caption')} className="a3-caption">
                <span ref={bind('capF')}>{frontCaption}</span>
                <span ref={bind('capB')}>{backCaption}</span>
            </div>
            <div ref={bind('card')} className="a3-card">
                <div ref={bind('front')} className="a3-face a3-face--front">
                    {front}
                    <i ref={bind('shadeF')} className="a3-shade" />
                    <i className="a3-sheen"><i ref={bind('sheenF')} /></i>
                </div>
                <div ref={bind('back')} className="a3-face a3-face--back">
                    <div ref={bind('wipe')} className="a3-wipe">
                        <div ref={bind('wipeIn')} className="a3-wipe__in">{back}</div>
                        <i ref={bind('edge')} className="a3-wipe__edge" />
                    </div>
                    <i ref={bind('shadeB')} className="a3-shade" />
                    <i className="a3-sheen"><i ref={bind('sheenB')} /></i>
                </div>
            </div>
        </div>
    );
}
