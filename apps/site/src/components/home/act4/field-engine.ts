// The review-stage engine: one rAF loop that reads scroll progress, the lerped pointer and the spin
// input, feeds the pearl's state ref and writes transform/opacity to the sentence, source, dot, pill,
// copy and chart layers. Layout is read only in measure() (on resize), never inside the loop.
import type { PearlState } from '../ui/PearlCanvas';
import { DESKTOP_RINGS, HOME_ROTATION, MOBILE_RINGS, ringMembers, themeIndex, CENTROIDS, type RingSpec } from './field-layout';
import { buildTrack, voiceFrame, type RingTrack, type VoiceFrame } from './field-voices';
import { writePills, writeQuote } from './field-draw';
import { drawMeanLine, drawReviewDots } from './field-dots-draw';
import { MONTHS, columnX, meanY } from './review-trends';
import { barTargets, columnTargets, type DotTargets, type Rect } from './chart-layout';
import { queryCharts, writeCharts } from './field-charts';
import { ARRIVALS, ARRIVE_SECONDS, nearestSource, sourcePoints, writeSources, type Point } from './field-sources';
import { createSpin } from './field-input';
import { COUNT_SLOT, VOICES, voiceMeta, type ThemeKey } from '../data/voices';
import { ANGULAR_SPEED, PHASE, beatAt, frontRotation, isMobileWidth, pullProgress, ringGapScale, stageGeometry, type Geometry } from './stage';
import { angleDelta, clamp, easeOutCubic, easeOutExpo, lerp, range, smoothstep } from '../ui/math';

const POINTER_LERP = 0.08;
const ROT_LERP = 0.08;
const SCROLL_LERP = 0.12;
const LIGHT_DEFAULT = { x: 0.25, y: -0.55 };
const INTRO_RISE = 120;
const INTRO_RISE_MS = 1400;
const RINGS_IN: readonly [number, number] = [1000, 1800];
const RESUME_MS = 1200;
const COUNT_MS = 1100;
const META_RADIUS = 90;

export interface FieldEngineOptions {
    root: HTMLElement;
    section: HTMLElement | null;
    pearl: { current: PearlState };
    fixedProgress: number | null;
    reduced: boolean;
    /** Called when the copy beat changes (0 collect, 1 map, 2 movers, 3 trend); never per frame. */
    onBeat: (beat: number) => void;
}

export interface FieldEngine {
    setActiveTheme: (key: ThemeKey | null) => void;
    destroy: () => void;
}

function queryElements(root: HTMLElement) {
    const all = <T extends HTMLElement>(sel: string) => [...root.querySelectorAll<T>(sel)];
    const voices = all('[data-voice]');
    return {
        voices,
        texts: voices.map((v) => v.querySelector<HTMLElement>('[data-voice-text]') as HTMLElement),
        dots: voices.map((v) => v.querySelector<HTMLElement>('[data-voice-dot]') as HTMLElement),
        meta: root.querySelector<HTMLElement>('[data-voice-meta]'),
        canvas: root.querySelector<HTMLCanvasElement>('canvas[data-dot-canvas]'),
        pills: all('[data-pill]'),
        sources: all('[data-source]'),
        quote: root.querySelector<HTMLElement>('[data-quote-card]'),
        mapPanel: root.querySelector<HTMLElement>('[data-map-panel]'),
        counts: all('[data-count]'),
        tracks: all('[data-mv-track]'),
        plot: root.querySelector<HTMLElement>('[data-tr-plot]'),
        charts: queryCharts(root),
    };
}

const setVisible = (el: HTMLElement, alpha: number) => {
    el.style.opacity = alpha.toFixed(3);
    el.style.visibility = alpha > 0.005 ? 'visible' : 'hidden';
};

function relativeRect(el: Element, origin: DOMRect): Rect {
    const r = el.getBoundingClientRect();
    return { x: r.left - origin.left, y: r.top - origin.top, w: r.width, h: r.height };
}

export function createFieldEngine(opts: FieldEngineOptions): FieldEngine {
    const { root, section, pearl, fixedProgress, reduced, onBeat } = opts;
    const els = queryElements(root);
    const ctx = els.canvas?.getContext('2d') ?? null;
    const fine = window.matchMedia('(pointer: fine)').matches;
    const t0 = performance.now();

    const view = { w: 1, h: 1, dpr: 1, mobile: false };
    let rings: readonly RingSpec[] = DESKTOP_RINGS;
    let track: RingTrack = { slots: [], offsets: [] };
    let quoteWidth = 280;
    let pillWidths: number[] = [];
    let bars: DotTargets | null = null;
    let cols: DotTargets | null = null;
    let meanPoints: Point[] = [];
    let scrollTop = 0;
    let scrollRange = 1;
    let pRaw = fixedProgress ?? 0;
    let p = pRaw;
    let lastRaw = pRaw;
    let geo: Geometry = { cx: 0, cy: 0, r: 1 };
    const pointer = { x: 0, y: 0, tx: 0, ty: 0, has: false };
    const light = { x: LIGHT_DEFAULT.x, y: LIGHT_DEFAULT.y };
    let heroRot = 0;
    let mapRot = HOME_ROTATION;
    let active = -1;
    let activeLeftAt = 0;
    let quoteAlpha = 0;
    let countStart: number | null = reduced ? -COUNT_MS : null;
    let metaIndex = -1;
    let isMap = false;
    let beat = beatAt(p);
    let lastTime = t0;
    let frame = 0;
    let inView = true;
    let dirty = true;
    const frames: (VoiceFrame | null)[] = VOICES.map(() => null);
    const arrive: number[] = ARRIVALS.map((at) => (p >= at ? 1 : 0));
    const sourceOf = VOICES.map(() => 0);

    const mapLive = () => !reduced && p > PHASE.hold - 0.03 && p < PHASE.mapOut[0];
    const spin = createSpin({
        root,
        canGrab: (x, y) => mapLive() && Math.hypot(x - geo.cx, y - geo.cy) < geo.r,
    });

    function measure() {
        view.w = root.clientWidth;
        view.h = root.clientHeight;
        view.dpr = Math.min(window.devicePixelRatio || 1, 2);
        view.mobile = isMobileWidth(view.w);
        const gapScale = ringGapScale(view.w, view.h);
        rings = (view.mobile ? MOBILE_RINGS : DESKTOP_RINGS).map((ring) => ({ ...ring, gap: ring.gap * gapScale }));
        const members = ringMembers(rings.length);
        members.forEach((list, ring) => list.forEach((index) => {
            els.voices[index].dataset.ring = String(ring);
        }));
        track = buildTrack(members, els.texts.map((t) => t.offsetWidth), rings, VOICES.length);
        quoteWidth = els.quote?.offsetWidth || quoteWidth;
        pillWidths = els.pills.map((pill) => pill.offsetWidth);
        const origin = root.getBoundingClientRect();
        bars = barTargets(els.tracks.map((t) => relativeRect(t, origin)), els.charts.bars.map((b) => relativeRect(b, origin)));
        const plot = els.plot ? relativeRect(els.plot, origin) : null;
        cols = plot ? columnTargets(plot) : null;
        meanPoints = plot ? MONTHS.map((m, i) => ({ x: plot.x + columnX(i) * plot.w, y: plot.y + meanY(m.mean) * plot.h })) : [];
        if (els.canvas) {
            els.canvas.width = Math.round(view.w * view.dpr);
            els.canvas.height = Math.round(view.h * view.dpr);
        }
        if (section) {
            scrollTop = section.getBoundingClientRect().top + window.scrollY;
            scrollRange = Math.max(1, section.offsetHeight - view.h);
        }
        onScroll();
        dirty = true;
    }

    function onScroll() {
        if (fixedProgress !== null) return;
        pRaw = clamp((window.scrollY - scrollTop) / scrollRange);
        dirty = true;
    }

    function onPointer(event: PointerEvent) {
        if (!fine || event.pointerType !== 'mouse') return;
        const rect = root.getBoundingClientRect();
        pointer.tx = event.clientX - rect.left;
        pointer.ty = event.clientY - rect.top;
        if (!pointer.has || reduced) {
            pointer.x = pointer.tx;
            pointer.y = pointer.ty;
        }
        pointer.has = true;
        dirty = true;
    }

    function stepInputs(now: number) {
        if (fixedProgress === null) {
            p = reduced ? pRaw : p + (pRaw - p) * SCROLL_LERP;
            if (Math.abs(pRaw - p) < 1e-4) p = pRaw;
        }
        if (mapLive()) spin.kick(pRaw - lastRaw);
        lastRaw = pRaw;
        const k = reduced ? 1 : POINTER_LERP;
        pointer.x = lerp(pointer.x, pointer.tx, k);
        pointer.y = lerp(pointer.y, pointer.ty, k);
        const target = pointer.has
            ? { x: clamp((pointer.x / view.w) * 2 - 1, -1, 1), y: clamp((pointer.y / view.h) * 2 - 1, -1, 1) }
            : LIGHT_DEFAULT;
        light.x = lerp(light.x, target.x, k);
        light.y = lerp(light.y, target.y, k);
        if (countStart === null && p >= PHASE.pillsIn) countStart = now;
    }

    function stepRotation(dt: number, now: number, r: number) {
        if (reduced) {
            if (active >= 0) mapRot = frontRotation(CENTROIDS[active].lon);
            return;
        }
        heroRot += ANGULAR_SPEED * dt;
        if (p < PHASE.pullStart + 0.02) mapRot = HOME_ROTATION;
        mapRot += spin.step(dt, r);
        if (active >= 0 && !spin.isDragging()) {
            mapRot += angleDelta(mapRot, frontRotation(CENTROIDS[active].lon)) * ROT_LERP;
        } else if (now - activeLeftAt > RESUME_MS) {
            mapRot += ANGULAR_SPEED * dt;
        }
    }

    function stepArrivals(dt: number) {
        ARRIVALS.forEach((at, i) => {
            const target = p >= at ? 1 : 0;
            arrive[i] = reduced ? target : clamp(arrive[i] + Math.sign(target - arrive[i]) * (dt / ARRIVE_SECONDS));
        });
    }

    function writeVoices(now: number, g: Geometry, rot: number, sources: readonly Point[], leave: number): number[] {
        const time = reduced ? 0 : (now - t0) / 1000;
        const intro = reduced ? 1 : smoothstep(RINGS_IN[0], RINGS_IN[1], now - t0);
        const pull = clamp((p - PHASE.pullStart) / PHASE.pullSpan);
        const pointerIn = { x: pointer.x, y: pointer.y, active: pointer.has && p < PHASE.heroOutEnd };
        const pulse = sources.map(() => 0);
        let nearest = -1;
        let nearestD = META_RADIUS;
        VOICES.forEach((_, index) => {
            const slot = track.slots[index];
            if (!slot) return;
            const a = arrive[index];
            // A sentence keeps its source for the whole rise; it picks the nearest one before leaving.
            if (a <= 0 || a >= 1) sourceOf[index] = nearestSource(sources, frames[index]?.ringX ?? view.w / 2);
            const f = voiceFrame({
                index, slot, spec: rings[slot.ring], offset: track.offsets[slot.ring], time, g, rot, pull,
                view, intro, pointer: pointerIn, arrive: easeOutCubic(a), source: sources[sourceOf[index]] ?? { x: g.cx, y: g.cy - g.r },
            });
            frames[index] = f;
            if (a > 0 && a < 1 && f.textAlpha > 0.05) pulse[sourceOf[index]] = Math.max(pulse[sourceOf[index]], Math.sin(Math.PI * a));
            const text = els.texts[index];
            text.style.opacity = f.textAlpha.toFixed(3);
            text.style.visibility = f.textAlpha > 0.004 ? 'visible' : 'hidden';
            els.voices[index].style.transform = `translate3d(${f.x.toFixed(1)}px, ${f.y.toFixed(1)}px, 0)`;
            if (f.textAlpha > 0.004) {
                text.style.transform = `translate(-50%, -50%) rotate(${f.angle.toFixed(4)}rad) scale(${f.scale.toFixed(3)})`;
            }
            setVisible(els.dots[index], f.dotAlpha * leave);
            const d = Math.hypot(f.x - pointer.x, f.y - pointer.y);
            if (pointerIn.active && f.textAlpha > 0.12 && d < nearestD) {
                nearest = index;
                nearestD = d;
            }
        });
        writeMeta(nearest);
        return pulse;
    }

    function writeMeta(index: number) {
        const meta = els.meta;
        if (!meta) return;
        if (index !== metaIndex) {
            metaIndex = index;
            meta.textContent = index >= 0 ? voiceMeta(VOICES[index]) : '';
        }
        const f = index >= 0 ? frames[index] : null;
        setVisible(meta, f ? Math.min(1, f.textAlpha) : 0);
        if (f) meta.style.transform = `translate3d(${f.x.toFixed(1)}px, ${f.y.toFixed(1)}px, 0) rotate(${f.angle.toFixed(4)}rad) translate(-50%, 12px)`;
    }

    function writeCopy(now: number, leave: number) {
        if (els.mapPanel) {
            const enter = smoothstep(PHASE.copyIn[0], PHASE.copyIn[1], p);
            setVisible(els.mapPanel, enter * leave);
            els.mapPanel.style.transform = `translate3d(0, ${((1 - enter) * 24 - (1 - leave) * 24).toFixed(1)}px, 0)`;
        }
        const map = p > PHASE.hold && leave > 0.5;
        if (map !== isMap) {
            isMap = map;
            root.classList.toggle('is-map', map);
        }
        if (countStart !== null) writeCounts(now);
        const next = beatAt(p);
        if (next !== beat) {
            beat = next;
            onBeat(next);
        }
    }

    function writeCounts(now: number) {
        const t = easeOutExpo((now - (countStart ?? now)) / COUNT_MS);
        els.counts.forEach((el) => {
            const n = Math.round(Number(el.dataset.count) * t);
            const text = (el.dataset.countTemplate ?? String(COUNT_SLOT)).replace(String(COUNT_SLOT), n.toLocaleString('ko-KR'));
            if (el.textContent !== text) el.textContent = text;
        });
    }

    function writeMap(g: Geometry, rot: number, leave: number) {
        const chip = writeCharts(els.charts, p);
        const dotsIn = smoothstep(PHASE.dotsIn[0], PHASE.dotsIn[1], p);
        if (els.canvas && ctx) {
            els.canvas.style.opacity = dotsIn.toFixed(3);
            if (dotsIn > 0) {
                drawReviewDots(ctx, { size: { w: view.w, h: view.h, dpr: view.dpr }, p, g, rot, active, dotsIn, bars, cols, chip });
                drawMeanLine(ctx, meanPoints, range(p, PHASE.line[0], PHASE.line[1]));
            }
        }
        writePills(els.pills, { p, g, rot, active, instant: reduced, widths: pillWidths, viewW: view.w, mobile: view.mobile, fade: leave });
        quoteAlpha = reduced ? (active >= 0 ? 1 : 0) : lerp(quoteAlpha, active >= 0 ? 1 : 0, 0.15);
        if (els.quote) {
            writeQuote(els.quote, {
                g, rot, active, alpha: quoteAlpha * smoothstep(PHASE.copyIn[1], PHASE.hold, p) * leave,
                mobile: view.mobile, width: quoteWidth, viewW: view.w,
            });
        }
    }

    function tick(now: number) {
        frame = requestAnimationFrame(tick);
        if (!inView || (reduced && !dirty)) return;
        dirty = false;
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        stepInputs(now);
        const g = stageGeometry(view.w, view.h, p);
        const pull = pullProgress(p);
        const rise = reduced ? 0 : INTRO_RISE * (1 - easeOutExpo((now - t0) / INTRO_RISE_MS)) * (1 - pull);
        geo = { ...g, cy: g.cy + rise };
        stepRotation(dt, now, geo.r);
        stepArrivals(dt);
        const rot = heroRot + angleDelta(heroRot, mapRot) * pull;
        pearl.current = { cx: geo.cx, cy: geo.cy, r: geo.r, lightX: light.x, lightY: light.y, rot };
        const leave = 1 - smoothstep(PHASE.mapOut[0], PHASE.mapOut[1], p);
        const sources = sourcePoints(geo, view.w, view.h, view.mobile);
        const pulse = writeVoices(now, geo, rot, sources, leave);
        writeSources(els.sources, sources, 1 - smoothstep(PHASE.pullStart, PHASE.pullStart + 0.05, p), pulse);
        writeCopy(now, leave);
        writeMap(geo, rot, leave);
    }

    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(root);
    // Acts above load lazily and change the stage's page offset without resizing it.
    resizeObserver.observe(document.body);
    const intersection = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        dirty = true;
    });
    intersection.observe(root);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', onPointer, { passive: true });
    measure();
    void document.fonts?.ready.then(measure);
    frame = requestAnimationFrame(tick);

    return {
        setActiveTheme: (key) => {
            const next = themeIndex(key);
            if (next < 0 && active >= 0) activeLeftAt = performance.now();
            active = next;
            els.voices.forEach((v, i) => {
                const theme = VOICES[i].theme;
                v.classList.toggle('is-active', next >= 0 && theme === key);
                v.classList.toggle('is-muted', next >= 0 && theme !== key);
            });
            dirty = true;
        },
        destroy: () => {
            cancelAnimationFrame(frame);
            spin.destroy();
            resizeObserver.disconnect();
            intersection.disconnect();
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('pointermove', onPointer);
        },
    };
}
