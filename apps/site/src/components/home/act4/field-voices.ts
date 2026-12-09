// Where each review sentence sits on its ring, and how it travels to its dot on the sphere.
// Pure per-frame math; the engine writes the results to the DOM.
import { ANCHORS, RING_GUTTER, type RingSpec } from './field-layout';
import { projectPoint, type Geometry } from './stage';
import { clamp, easeInOutCubic, easeOutCubic, lerp, smoothstep } from '../ui/math';

/** Seconds after load at which the autoplay evidence sentences sit at `RingSpec.evidenceAt`. */
const EVIDENCE_TIME = 5.6;
const POINTER_NEAR = 40;
const POINTER_FAR = 220;
/** Sentences ride their rings around the receding pearl first, then fly in (pull progress units). */
const FLY_START = 0.3;
const FLY_SPAN = 0.5;
const FLY_STAGGER = 0.2;
/** Ring alpha during the pull-back, when the sentences are the subject of the screen. */
const PULL_ALPHA = 0.72;
/** Sentences fade out toward the ring's equator instead of popping at it (radians). */
const ARC_FADE: readonly [number, number] = [0.38 * Math.PI, 0.5 * Math.PI];

export interface RingSlot {
    ring: number;
    center: number;
    loop: number;
    width: number;
}

export interface RingTrack {
    slots: readonly (RingSlot | null)[];
    offsets: readonly number[];
}

/** Lay sentences end to end along each ring (measured width + gutter) and phase each ring. */
export function buildTrack(members: readonly number[][], widths: readonly number[], rings: readonly RingSpec[], count: number): RingTrack {
    const slots: (RingSlot | null)[] = Array.from({ length: count }, () => null);
    const offsets = members.map((list, ring) => {
        const loop = list.reduce((sum, index) => sum + widths[index] + RING_GUTTER, 0);
        list.reduce((cursor, index) => {
            slots[index] = { ring, center: cursor + widths[index] / 2, loop, width: widths[index] };
            return cursor + widths[index] + RING_GUTTER;
        }, 0);
        const spec = rings[ring];
        const lead = list.length ? widths[list[0]] / 2 : 0;
        return spec.evidenceAt - lead - spec.dir * spec.speed * EVIDENCE_TIME;
    });
    return { slots, offsets };
}

const wrap = (v: number, loop: number): number => ((((v + loop / 2) % loop) + loop) % loop) - loop / 2;

export interface VoiceInput {
    index: number;
    slot: RingSlot;
    spec: RingSpec;
    offset: number;
    time: number;
    g: Geometry;
    rot: number;
    pull: number;
    view: { w: number; h: number };
    intro: number;
    pointer: { x: number; y: number; active: boolean };
    /** 0..1 eased rise from `source` to the ring (collect opening). */
    arrive: number;
    source: { x: number; y: number };
}

export interface VoiceFrame {
    x: number;
    y: number;
    angle: number;
    scale: number;
    textAlpha: number;
    dotAlpha: number;
    ringAlpha: number;
    front: number;
    /** x of the sentence's ring slot, for picking its nearest source. */
    ringX: number;
}

const stagger = (index: number): number => ((index * 0.618034) % 1) * FLY_STAGGER;

function ringAlpha(input: VoiceInput, x: number, y: number, theta: number, visible: boolean): number {
    if (!visible) return 0;
    const { view, spec, pointer } = input;
    const half = view.w / 2;
    const edge = (1 - smoothstep(0.6, 1, Math.abs(x - half) / half)) * (1 - smoothstep(ARC_FADE[0], ARC_FADE[1], Math.abs(theta)));
    let alpha = lerp(spec.alpha, PULL_ALPHA, smoothstep(0, FLY_START, input.pull)) * input.intro;
    if (pointer.active) {
        const near = smoothstep(POINTER_FAR, POINTER_NEAR, Math.hypot(x - pointer.x, y - pointer.y));
        alpha = lerp(alpha, input.intro, near);
    }
    return alpha * edge;
}

export function voiceFrame(input: VoiceInput): VoiceFrame {
    const { slot, spec, g } = input;
    const radius = g.r + spec.gap;
    const arc = wrap(slot.center + input.offset + spec.dir * spec.speed * input.time, slot.loop);
    const theta = clamp(arc / radius, -Math.PI, Math.PI);
    const rx = g.cx + radius * Math.sin(theta);
    const ry = g.cy - radius * Math.cos(theta);
    const onArc = Math.abs(theta) < Math.PI / 2;
    const onScreen = ry < input.view.h + 40 && Math.abs(rx - input.view.w / 2) < input.view.w / 2 + slot.width;
    const settled = ringAlpha(input, rx, ry, theta, onArc && onScreen);
    // While it rises the sentence is brighter than the ring, so each arrival reads as an event.
    const a = input.arrive;
    const rising = onArc && onScreen ? 0.9 * Math.sin(Math.PI * a) * input.intro : 0;
    const alpha = Math.max(settled * smoothstep(0, 0.3, a), rising);
    const bx = a < 1 ? lerp(input.source.x, rx, a) : rx;
    const by = a < 1 ? lerp(input.source.y, ry, easeOutCubic(a)) : ry;

    const anchor = ANCHORS[input.index];
    const pt = projectPoint(anchor.lat, anchor.lon, input.rot, g);
    const m = easeInOutCubic(clamp((input.pull - FLY_START - stagger(input.index)) / FLY_SPAN));
    const front = smoothstep(0, 0.2, pt.z);
    return {
        x: lerp(bx, pt.x, m),
        y: lerp(by, pt.y, m),
        angle: theta * a * (1 - m),
        scale: (0.6 + 0.4 * a) * (1 - 0.4 * m),
        textAlpha: alpha * (1 - smoothstep(0.35, 0.7, m)),
        dotAlpha: smoothstep(0.55, 0.8, m) * front,
        ringAlpha: alpha,
        front,
        ringX: rx,
    };
}
