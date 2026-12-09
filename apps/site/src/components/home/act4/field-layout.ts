// Static layout of the voice field: which ring each sentence rides and where it lands on the
// sphere (the review dots live in field-dots). Pure and seeded, computed once per viewport class.
import { THEMES, VOICES, AUTOPLAY_THEME, themeByKey, type ThemeKey } from '../data/voices';
import { projectPoint } from './stage';
import { gaussian, seededRandom } from '../ui/math';

const DEG = Math.PI / 180;
const LAT_MIN = -45 * DEG;
const LAT_MAX = 55 * DEG;
const LON_SPREAD = 0.78; // keeps the clusters on a front-weighted band so the map reads at a glance
const ANCHOR_SIGMA = 9 * DEG;
export const DOT_SIGMA = 11 * DEG;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

export interface RingSpec {
    gap: number;
    speed: number;
    dir: 1 | -1;
    alpha: number;
    /** Arc position (px) of the autoplay evidence sentence 5 s after load. */
    evidenceAt: number;
}

export const DESKTOP_RINGS: readonly RingSpec[] = [
    { gap: 24, speed: 14, dir: 1, alpha: 0.42, evidenceAt: -400 },
    { gap: 58, speed: 20, dir: -1, alpha: 0.3, evidenceAt: 420 },
    { gap: 92, speed: 11, dir: 1, alpha: 0.2, evidenceAt: -560 },
];

export const MOBILE_RINGS: readonly RingSpec[] = [
    { gap: 18, speed: 14, dir: 1, alpha: 0.42, evidenceAt: -40 },
    { gap: 46, speed: 20, dir: -1, alpha: 0.3, evidenceAt: 60 },
];

export const RING_GUTTER = 56;

export interface SpherePoint {
    lat: number;
    lon: number;
}

/** Sentence indices interleaved by theme so neighbours on a ring rarely repeat a topic. */
function interleavedOrder(): number[] {
    const buckets = new Map<string, number[]>();
    VOICES.forEach((voice, index) => {
        const key = voice.theme ?? 'none';
        buckets.set(key, [...(buckets.get(key) ?? []), index]);
    });
    const lists = [...buckets.values()];
    const longest = Math.max(...lists.map((list) => list.length));
    return Array.from({ length: longest }, (_, round) => lists.map((list) => list[round]))
        .flat()
        .filter((index): index is number => index !== undefined);
}

/** Sentence indices per ring. The first autoplay evidence sentence in each ring is listed first. */
export function ringMembers(ringCount: number): number[][] {
    const order = interleavedOrder();
    const rings = Array.from({ length: ringCount }, (_, ring) => order.filter((_, i) => i % ringCount === ring));
    const evidence = new Set<string>(themeByKey(AUTOPLAY_THEME).evidence);
    return rings.map((members) => {
        const lead = members.findIndex((index) => evidence.has(VOICES[index].id));
        return lead > 0 ? [...members.slice(lead), ...members.slice(0, lead)] : members;
    });
}

/**
 * Fibonacci slot per theme (THEMES order). The headline themes take the mid latitudes, which face the
 * viewer through the 16° tilt, so bringing one to the front never parks it on the pearl's lower rim.
 */
const FIB_SLOT: readonly number[] = [4, 3, 5, 2, 6, 1, 7, 0];

/** Theme centroids on a latitude-limited Fibonacci sphere. */
export const CENTROIDS: readonly SpherePoint[] = FIB_SLOT.map((i) => {
    const t = (i + 0.5) / THEMES.length;
    const lat = Math.asin(Math.sin(LAT_MIN) + t * (Math.sin(LAT_MAX) - Math.sin(LAT_MIN)));
    const raw = (((i * GOLDEN) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    return { lat, lon: (raw - Math.PI) * LON_SPREAD };
});

const THEME_INDEX = new Map<ThemeKey, number>(THEMES.map((theme, i) => [theme.key, i]));
export const themeIndex = (key: ThemeKey | null): number => (key ? THEME_INDEX.get(key) ?? -1 : -1);

export function jittered(center: SpherePoint, sigma: number, rand: () => number): SpherePoint {
    const lat = Math.max(LAT_MIN - 0.2, Math.min(LAT_MAX + 0.2, center.lat + gaussian(rand) * sigma));
    return { lat, lon: center.lon + (gaussian(rand) * sigma) / Math.max(0.35, Math.cos(center.lat)) };
}

export function scattered(rand: () => number): SpherePoint {
    const z = Math.sin(LAT_MIN) + rand() * (Math.sin(LAT_MAX) - Math.sin(LAT_MIN));
    return { lat: Math.asin(z), lon: rand() * Math.PI * 2 };
}

/** One sphere anchor per sentence, clustered by theme. */
export const ANCHORS: readonly SpherePoint[] = (() => {
    const rand = seededRandom(0x6b620101);
    return VOICES.map((voice) => {
        const index = themeIndex(voice.theme);
        return index < 0 ? scattered(rand) : jittered(CENTROIDS[index], ANCHOR_SIGMA, rand);
    });
})();

const FRONT_Z = 0.3;
const UNIT = { cx: 0, cy: 0, r: 1 };

/** Rotation that shows the most clusters at once; the map settles here when it assembles. */
export const HOME_ROTATION: number = (() => {
    const candidates = Array.from({ length: 72 }, (_, i) => (i / 72) * Math.PI * 2);
    const score = (rot: number) =>
        CENTROIDS.reduce((sum, c) => sum + (projectPoint(c.lat, c.lon, rot, UNIT).z > FRONT_Z ? 1 : 0), 0);
    return candidates.reduce((best, rot) => (score(rot) > score(best) ? rot : best), 0);
})();
