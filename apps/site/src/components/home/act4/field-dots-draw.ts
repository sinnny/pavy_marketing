// Draws the 1,284 review dots: on the sphere, in flight (a little brighter, curved path), in the movers bars and in
// the trend columns. Every position is a pure function of scroll progress, so scrubbing back restores it.
import { MOVER_DUR, REVIEW_DOTS, TREND_DUR, rowSettle } from './field-dots';
import { MOVERS } from './review-trends';
import { PHASE, projectPoint, type Geometry } from './stage';
import type { DotTargets } from './chart-layout';
import { easeInOutCubic, lerp, range, smoothstep } from '../ui/math';

type Rgb = readonly [number, number, number];

const INK: Rgb = [38, 34, 84];
const DOWN: Rgb = [214, 216, 230];
const UP: Rgb = [165, 180, 252];
const AXIS: Rgb = [245, 245, 247];
const COLUMN: Rgb = [178, 180, 200];
const RISING: Rgb = [129, 140, 248];
const ACTIVE: Rgb = [79, 70, 229];

const SPHERE_ALPHA = 0.62;
const SPHERE_RADIUS = 1.4;
const MUTED = 0.25;
/** Bar dots dim to this share once the solid bar is in. */
const SOLID_DIM = 0.15;

export interface DotsFrame {
    size: { w: number; h: number; dpr: number };
    p: number;
    g: Geometry;
    rot: number;
    active: number;
    dotsIn: number;
    bars: DotTargets | null;
    cols: DotTargets | null;
    chip: number;
}

const N = REVIEW_DOTS.length;
const X = new Float32Array(N);
const Y = new Float32Array(N);
const R = new Float32Array(N);
const A = new Float32Array(N);
const GL = new Float32Array(N);
const C: string[] = new Array<string>(N).fill('');

const colorCache = new Map<number, string>();

function rgb(a: Rgb, b: Rgb, t: number): string {
    const r = Math.round(lerp(a[0], b[0], t) / 4) * 4;
    const g = Math.round(lerp(a[1], b[1], t) / 4) * 4;
    const bl = Math.round(lerp(a[2], b[2], t) / 4) * 4;
    const key = (r << 16) | (g << 8) | bl;
    const hit = colorCache.get(key);
    if (hit) return hit;
    const made = `rgb(${r}, ${g}, ${bl})`;
    colorCache.set(key, made);
    return made;
}

const mix = (a: Rgb, b: Rgb, t: number): Rgb => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** Quadratic Bézier between a and b through control c. */
const bezier = (a: number, c: number, b: number, t: number): number => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * c + t * t * b;

/** 0..1: how solid a movers row is (rises once its dots land, falls as the trend breaks it up). */
export function rowSolid(row: number, p: number): number {
    const qm = range(p, PHASE.movers[0], PHASE.movers[1]);
    const qt = range(p, PHASE.trend[0], PHASE.trend[1]);
    const settle = rowSettle(row);
    return smoothstep(settle - 0.04, settle + 0.08, qm) * (1 - smoothstep(0, 0.1, qt));
}

const barColor = (row: number): Rgb => (row < 0 ? AXIS : MOVERS[row].pull < 0 ? DOWN : UP);

interface Place {
    x: number;
    y: number;
    r: number;
    a: number;
    c: Rgb;
}

function spherePlace(i: number, f: DotsFrame): Place {
    const dot = REVIEW_DOTS[i];
    const pt = projectPoint(dot.lat, dot.lon, f.rot, f.g);
    const depth = pt.z > 0 ? smoothstep(0, 0.28, pt.z) : 0;
    const isActive = f.active >= 0 && dot.theme === f.active;
    const focus = f.active < 0 ? 1 : isActive ? 1.5 : MUTED;
    const radius = SPHERE_RADIUS * (0.78 + 0.32 * Math.max(0, pt.z)) * Math.min(1, f.g.r / 160 + 0.4);
    return { x: pt.x, y: pt.y, r: radius, a: SPHERE_ALPHA * depth * f.dotsIn * focus, c: isActive ? ACTIVE : INK };
}

function barPlace(i: number, f: DotsFrame, bars: DotTargets): Place {
    const dot = REVIEW_DOTS[i];
    const focus = f.active < 0 || dot.theme === f.active ? 1 : 0.35;
    const solid = dot.row < 0 ? 0 : rowSolid(dot.row, f.p);
    return { x: bars.x[i], y: bars.y[i], r: bars.radius, a: 0.92 * (1 - SOLID_DIM * solid) * focus, c: barColor(dot.row) };
}

function columnPlace(i: number, f: DotsFrame, cols: DotTargets): Place {
    const dot = REVIEW_DOTS[i];
    const lit = dot.rising ? f.chip : 0;
    return { x: cols.x[i], y: cols.y[i], r: cols.radius * (1 + 0.25 * lit), a: lerp(0.78, 1, lit), c: lit > 0 ? mix(COLUMN, RISING, lit) : COLUMN };
}

function write(i: number, from: Place, to: Place, m: number, lift: number, bend: number): void {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const cx = (from.x + to.x) / 2 - dy * bend;
    const cy = (from.y + to.y) / 2 + dx * bend - lift;
    X[i] = bezier(from.x, cx, to.x, m);
    Y[i] = bezier(from.y, cy, to.y, m);
    R[i] = lerp(from.r, to.r, m);
    A[i] = lerp(from.a, to.a, smoothstep(0, 0.3, m));
    C[i] = rgb(from.c, to.c, smoothstep(0.05, 0.5, m));
    GL[i] = m > 0 && m < 1 ? Math.sin(Math.PI * m) : 0;
}

function place(f: DotsFrame): void {
    const qm = range(f.p, PHASE.movers[0], PHASE.movers[1]);
    const qt = range(f.p, PHASE.trend[0], PHASE.trend[1]);
    for (let i = 0; i < N; i += 1) {
        const dot = REVIEW_DOTS[i];
        const m2 = f.bars && f.cols ? easeInOutCubic(range(qt, dot.trendDelay, dot.trendDelay + TREND_DUR)) : 0;
        const m1 = f.bars ? easeInOutCubic(range(qm, dot.moverDelay, dot.moverDelay + MOVER_DUR)) : 0;
        if (m2 > 0 && f.bars && f.cols) {
            const from = barPlace(i, f, f.bars);
            const to = columnPlace(i, f, f.cols);
            write(i, from, to, m2, 60 + Math.abs(to.x - from.x) * 0.18, dot.bend * 0.08);
        } else if (m1 > 0 && f.bars) {
            write(i, spherePlace(i, f), barPlace(i, f, f.bars), m1, 0, dot.bend * 0.28);
        } else {
            const s = spherePlace(i, f);
            write(i, s, s, 0, 0, 0);
        }
    }
}

/** Clears and redraws the dot canvas for this frame. No layout reads. */
export function drawReviewDots(ctx: CanvasRenderingContext2D, f: DotsFrame): void {
    place(f);
    ctx.setTransform(f.size.dpr, 0, 0, f.size.dpr, 0, 0);
    ctx.clearRect(0, 0, f.size.w, f.size.h);
    let fill = '';
    for (let i = 0; i < N; i += 1) {
        if (A[i] < 0.01) continue;
        if (C[i] !== fill) {
            fill = C[i];
            ctx.fillStyle = fill;
        }
        // In flight a dot only brightens a little; no halo.
        ctx.globalAlpha = Math.min(1, A[i] + 0.25 * GL[i]);
        ctx.beginPath();
        ctx.arc(X[i], Y[i], R[i], 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1;
}

const LINE_COLOR = 'rgba(245, 245, 247, 0.95)';
const HEAD_RADIUS = 5;
const VERTEX_RADIUS = 2.6;

/** Draws the monthly mean line across the plot up to `progress` (0..1 of its length), with a soft neutral head. */
export function drawMeanLine(ctx: CanvasRenderingContext2D, points: readonly { x: number; y: number }[], progress: number): void {
    if (progress <= 0 || points.length < 2) return;
    const lengths = points.slice(1).map((pt, i) => Math.hypot(pt.x - points[i].x, pt.y - points[i].y));
    let left = progress * lengths.reduce((sum, l) => sum + l, 0);
    ctx.save();
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = LINE_COLOR;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    const reached = [points[0]];
    let head = points[0];
    for (let i = 0; i < lengths.length && left > 0; i += 1) {
        const t = Math.min(1, left / lengths[i]);
        head = { x: lerp(points[i].x, points[i + 1].x, t), y: lerp(points[i].y, points[i + 1].y, t) };
        ctx.lineTo(head.x, head.y);
        if (t >= 1) reached.push(points[i + 1]);
        left -= lengths[i];
    }
    ctx.stroke();
    ctx.fillStyle = LINE_COLOR;
    for (const pt of reached) {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, VERTEX_RADIUS, 0, Math.PI * 2);
        ctx.fill();
    }
    if (progress < 1) {
        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        ctx.arc(head.x, head.y, HEAD_RADIUS, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
}
