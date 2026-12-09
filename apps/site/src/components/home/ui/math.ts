// Pure easing and maths helpers shared by every act. No DOM, no state.

export const clamp = (v: number, lo = 0, hi = 1): number => Math.min(hi, Math.max(lo, v));

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Progress of `v` through the window [start, end], clamped to 0..1. Use it to cut a beat out of a pinned scene. */
export const range = (v: number, start: number, end: number): number => clamp((v - start) / (end - start));

export function smoothstep(edge0: number, edge1: number, v: number): number {
    const t = range(v, edge0, edge1);
    return t * t * (3 - 2 * t);
}

export function easeInOutCubic(t: number): number {
    const c = clamp(t);
    return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

export function easeOutCubic(t: number): number {
    return 1 - Math.pow(1 - clamp(t), 3);
}

export function easeOutExpo(t: number): number {
    const c = clamp(t);
    return c === 1 ? 1 : 1 - Math.pow(2, -10 * c);
}

/** Signed shortest angular distance from a to b, in (-π, π]. */
export function angleDelta(a: number, b: number): number {
    const d = (b - a) % (Math.PI * 2);
    if (d > Math.PI) return d - Math.PI * 2;
    if (d <= -Math.PI) return d + Math.PI * 2;
    return d;
}

/** Deterministic PRNG (mulberry32) so seeded layouts look the same on every visit. */
export function seededRandom(seed: number): () => number {
    let s = seed >>> 0;
    return () => {
        s = (s + 0x6d2b79f5) >>> 0;
        let t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/** Standard normal sample from a uniform source (Box–Muller). */
export function gaussian(rand: () => number): number {
    const u = Math.max(rand(), 1e-9);
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(Math.PI * 2 * rand());
}
