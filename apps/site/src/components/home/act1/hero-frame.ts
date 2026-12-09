// One frame of the hero and the scene after it: pure positions from progress and the intro clock,
// written as transform / opacity. No layout reads.
import { clamp, easeInOutCubic, easeOutCubic, lerp, range } from '../ui/math';
import type { DawnState } from '../ui/DawnCanvas';
import { DEG, pullBack, SUN_AZ0, SUN_E0 } from '../ui/dawn-shader';
import type { Segment } from './hero-geometry';
import type { HeroElements, HeroMeasure } from './hero-measure';
import { at, setAttr } from './read-frame';

/** Mutable loop state, owned by the render loop only. */
export interface HeroLoop {
    startedAt: number;
    light: { x: number; y: number };
    lightTarget: { x: number; y: number };
    attrs: Map<Element, string>;
}

export interface HeroFrameInput {
    p: number;
    now: number;
    reduced: boolean;
    els: HeroElements;
    m: HeroMeasure;
    dawn: DawnState;
    loop: HeroLoop;
}

/** The limb light comes up first; the copy's CSS entrance (act1.css) is timed to follow it. */
const LAMP_DELAY_MS = 200;
const LAMP_MS = 1600;
/** The sketch's pointer easing per frame. */
const POINTER_LERP = 0.035;
/**
 * Where the sun ends: risen only a little (the sketch's sun is at 10.5 deg at its p25 and 44 deg at its p50),
 * swung to the upper left so the lit limb faces the question coming in from the left.
 */
const SUN_END_E = 42 * DEG;
const SUN_END_AZ = 162 * DEG;
/** The pearl brightens this much, briefly, as the question goes in. */
const SWELL_GAIN = 0.14;
const BEAT = {
    chrome: [0.0, 0.05],
    split: [0.03, 0.3],
    camera: [0.02, 0.34],
    sun: [0.06, 0.4],
    bubble: [0.36, 0.43],
    wireIn: [0.43, 0.49],
    beadIn: [0.47, 0.56],
    swell: [0.54, 0.7],
    wireOut: [0.62, 0.68],
    beadOut: [0.64, 0.72],
    reading: [0.69, 0.77],
    tick: [0.8, 0.84],
    name: [0.86, 0.94],
} as const;

export function makeHeroLoop(): HeroLoop {
    return { startedAt: performance.now(), light: { x: 0, y: 0 }, lightTarget: { x: 0, y: 0 }, attrs: new Map() };
}

const easeInOutSine = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(t));
const px = (v: number) => `${v.toFixed(2)}px`;

function place(el: HTMLElement, x: number, y: number, opacity: number) {
    el.style.transform = `translate3d(${px(x)}, ${px(y)}, 0)`;
    el.style.opacity = opacity.toFixed(3);
}

/** Reduced motion: no travel. A state holds until halfway, fades out, and the next fades in where it belongs. */
function crossFade(t: number, reduced: boolean): { k: number; opacity: number } {
    if (!reduced) return { k: easeInOutCubic(t), opacity: 1 };
    return t < 0.5 ? { k: 0, opacity: 1 - 2 * t } : { k: 1, opacity: 2 * t - 1 };
}

/** Rises in at the end of `t`; reduced motion only fades. */
function arrive(el: HTMLElement, x: number, y: number, t: number, reduced: boolean) {
    place(el, x, y + (reduced ? 0 : 18 * (1 - easeOutCubic(t))), t);
}

function drawWire(el: HTMLElement, s: Segment, t: number, reduced: boolean) {
    const angle = Math.atan2(s.y2 - s.y1, s.x2 - s.x1);
    el.style.transform = `translate3d(${px(s.x1)}, ${px(s.y1)}, 0) rotate(${angle.toFixed(4)}rad) scaleX(${(reduced ? 1 : t).toFixed(4)})`;
    el.style.opacity = (reduced ? t : clamp(t * 4)).toFixed(3);
}

/** A bead of light along a hairline; `into` is how far past the end it runs (into the pearl). */
function drawBead(el: HTMLElement, s: Segment, t: number, reduced: boolean, into: number, from: number) {
    const isOn = !reduced && t > 0 && t < 1;
    el.style.visibility = isOn ? 'visible' : 'hidden';
    if (!isOn) return;
    const len = Math.hypot(s.x2 - s.x1, s.y2 - s.y1) || 1;
    const k = lerp(-from / len, 1 + into / len, easeInOutCubic(t));
    const fade = range(t, 0, 0.12) * (1 - range(t, 0.8, 1));
    place(el, lerp(s.x1, s.x2, k) - 3, lerp(s.y1, s.y2, k) - 3, fade);
}

function swellAt(t: number): number {
    return t < 0.3 ? easeOutCubic(t / 0.3) : 1 - easeInOutCubic((t - 0.3) / 0.7);
}

function writeCopy(f: HeroFrameInput) {
    const { els, m, p, reduced, loop } = f;
    const chrome = at(BEAT.chrome, p);
    const lift = reduced ? '' : `translate3d(0, ${px(-14 * chrome)}, 0)`;
    [els.eyebrow, els.actions].forEach((el) => {
        el.style.opacity = (1 - chrome).toFixed(3);
        el.style.transform = lift;
    });
    setAttr(loop.attrs, els.actions, 'data-out', String(chrome >= 0.99));
    const t = at(BEAT.split, p);
    const { k, opacity } = crossFade(t, reduced);
    // The lines part sideways first and settle to one height after, so they never cross each other.
    const kx = reduced ? k : easeInOutCubic(range(t, 0, 0.75));
    const ky = reduced ? k : easeInOutCubic(range(t, 0.25, 1));
    els.lines.forEach((line, i) => {
        const from = m.sizes.lines[i];
        const to = m.layout.lineEnd[i];
        const dx = (to.x - (from.x + from.w / 2)) * kx;
        const dy = (to.y - (from.y + from.h / 2)) * ky;
        line.style.transform = `translate3d(${px(dx)}, ${px(dy)}, 0) scale(${lerp(1, to.s, k).toFixed(4)})`;
        line.style.opacity = opacity.toFixed(3);
    });
}

function writeDawn(f: HeroFrameInput) {
    const { m, p, reduced, loop, now, dawn } = f;
    const L = m.layout;
    // Reduced motion: no travel; the light dims and comes back up while the camera jumps to its end.
    const cam = at(BEAT.camera, p);
    const jump = crossFade(cam, reduced);
    const tCam = reduced ? jump.k : cam;
    const kSun = reduced ? jump.k : easeInOutSine(at(BEAT.sun, p));
    const lamp = reduced ? 1 : easeInOutSine(range(now - loop.startedAt, LAMP_DELAY_MS, LAMP_DELAY_MS + LAMP_MS));
    const dim = reduced && cam > 0 && cam < 1 ? jump.opacity : 1;
    if (!reduced) {
        loop.light.x += (loop.lightTarget.x - loop.light.x) * POINTER_LERP;
        loop.light.y += (loop.lightTarget.y - loop.light.y) * POINTER_LERP;
    }
    Object.assign(dawn, pullBack(L.hero, L.end, tCam), {
        sunE: lerp(SUN_E0, SUN_END_E, kSun),
        sunAz: lerp(SUN_AZ0, SUN_END_AZ, kSun),
        pointerX: reduced ? 0 : loop.light.x,
        pointerY: reduced ? 0 : loop.light.y,
        level: lamp * dim * (1 + SWELL_GAIN * swellAt(at(BEAT.swell, p))),
    });
}

function writeScene(f: HeroFrameInput) {
    const { els, m, p, reduced } = f;
    const L = m.layout;
    arrive(els.bubble, L.bubble.x, L.bubble.y, at(BEAT.bubble, p), reduced);
    drawWire(els.wireIn, L.wireIn, at(BEAT.wireIn, p), reduced);
    drawBead(els.beadIn, L.wireIn, at(BEAT.beadIn, p), reduced, 34, 0);
    drawWire(els.wireOut, L.wireOut, at(BEAT.wireOut, p), reduced);
    drawBead(els.beadOut, L.wireOut, at(BEAT.beadOut, p), reduced, 0, 20);
    arrive(els.reading, L.reading.x, L.reading.y, at(BEAT.reading, p), reduced);
    els.roll.style.transform = `translate3d(0, ${(-50 * easeInOutCubic(at(BEAT.tick, p))).toFixed(3)}%, 0)`;
    if (L.name) arrive(els.name, L.name.x, L.name.y, at(BEAT.name, p), reduced);
    else els.name.style.opacity = '0';
}

/** Writes every layer for progress `p`. */
export function writeHero(f: HeroFrameInput) {
    writeCopy(f);
    writeDawn(f);
    writeScene(f);
}
