// "Dawn": the owner-approved sketch (handoffs/marketing-rebuild-20261207/stage4/dawn) as a module.
// GLSL ES 1.00, one fullscreen triangle. The review dots of the sketch's last phase are left out: no scene
// on the page reaches that phase.

export const DAWN_VERTEX = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

/** One degree in radians. */
export const DEG = Math.PI / 180;
/** Sun just hidden behind the limb: the sketch at p = 0. */
export const SUN_E0 = 3.38 * DEG;
/** Azimuth of the hot point at p = 0 (90 deg = straight up, larger = further left). */
export const SUN_AZ0 = 80 * DEG;
/** Sun in front, upper left: the sketch at p = 1 (only the pointer's reach is scaled by it). */
export const SUN_E1 = 118 * DEG;

/** A disc in CSS px of the canvas, y down. */
export interface DawnDisc {
    cx: number;
    cy: number;
    r: number;
}

const smooth = (x: number) => {
    const t = Math.min(1, Math.max(0, x));
    return t * t * (3 - 2 * t);
};

/** The sketch's p = 0 framing: a colossal pearl whose top limb sits low in the frame. */
export function dawnHorizon(w: number, h: number): DawnDisc {
    const isPortrait = h > w * 1.15;
    const r = isPortrait ? 1.7 * w : 1.25 * w;
    const top = (isPortrait ? 0.7 : 0.745) * h;
    return { cx: w / 2, cy: top + r, r };
}

/** The sketch's camera pull-back from `from` to `to` at t (0..1): log radius, the limb leading a little. */
export function pullBack(from: DawnDisc, to: DawnDisc, t: number): DawnDisc {
    const r = from.r * Math.pow(to.r / from.r, smooth(t));
    const k = smooth(t * 1.05);
    const top = from.cy - from.r + (to.cy - to.r - (from.cy - from.r)) * k;
    return { cx: from.cx + (to.cx - from.cx) * k, cy: top + r, r };
}

// Sphere space: unit sphere at the origin, x right, y up, z toward the viewer. The camera is a long
// telephoto lens, so view rays are parallel for geometry and a narrow perspective (uTanA) for the angle to
// the sun, which shapes the forward-scattering hot point.
export const DAWN_FRAGMENT = `
precision highp float;

uniform vec3  uSphere;  // xy: sphere centre (buffer px, y up), z: radius (buffer px)
uniform vec3  uSun;     // unit vector toward the sun
uniform float uTime;    // seconds
uniform float uPx;      // buffer px per CSS px
uniform float uTanA;    // tan of the angle one radius subtends: the lens widens as the sun climbs so it stays just behind the limb
uniform float uHot;     // 1 while the sun hides behind the limb, 0 once it has swung toward the viewer
uniform float uLevel;   // exposure ramp: 0 black (the intro), 1 as approved

const float PI        = 3.14159265;
const float ATM_HS_R  = 0.0016;                        // gas scale height (radii): the cyan upper air
const float ATM_HS_M  = 0.00045;                       // aerosol scale height (radii): the razor-thin white core
const float ATM_MIN_PX= 1.1;                           // never let a scale height fall below this many CSS px
const float ATM_TOP_K = 5.0;                           // shell top, in gas scale heights
const int   ATM_STEPS = 12;                            // samples through the shell
const vec3  BETA_R    = vec3(0.30, 0.72, 1.00) * 40.0; // gas scattering at the surface (per radius)
const vec3  BETA_EXT  = vec3(0.30, 0.66, 0.50) * 45.0; // gas extinction: green dies first, so grazing light turns rose/lilac, not orange
const float BETA_M    = 60.0;                          // neutral aerosol scattering at the surface (per radius)
const float MIE_G1    = 0.70;                          // broad forward lobe
const float MIE_G2    = 0.995;                         // sharp aureole lobe (the white-hot point)
const float GAIN_R    = 0.10;                          // gas brightness
const float GAIN_M    = 0.006;                         // aerosol brightness
const float SUN_ANG   = 0.0011;                        // sun angular radius (rad), only softens shadows
const vec3  SUN_COLOR = vec3(1.00, 0.97, 0.93);
const float SUN_E     = 0.95;                          // sunlight irradiance on the pearl
const vec3  ALBEDO    = vec3(0.95, 0.91, 0.85);        // cream nacre
const float EARTHSHINE= 0.0035;                        // night-side fill
const float SPEC_ROUGH= 0.045;                         // GGX alpha of the tight lustre
const float SHEEN_ROUGH=0.34;                          // GGX alpha of the broad satin sheen
const float SPEC_W    = 0.12;                          // kept faint: a hard glint is what makes a sphere read as a CG ball
const float SHEEN_W   = 1.30;
const float SPIN_TILT = 0.38;                          // axis tilt (rad)
const float SPIN_RATE = 0.012;                         // rad per second
const float IRID_AMT  = 0.60;                          // how much the orient colours the body
const float FILM_PHASE= 0.05;                          // palette position at the centre of the disc (cream)
const float FILM_VIEW = 0.75;                          // palette travel from centre to limb
const float FILM_FLOW = 0.60;                          // palette travel from the flowing nacre
const vec3  SHADE_TINT= vec3(0.74, 0.74, 0.90);        // cool lilac-grey of the half-tones
const float NACRE_F0  = 0.10;                          // reflectance of layered nacre at normal incidence
const float NACRE_LUMA= 0.10;                          // brightness swing of the flowing nacre
const float NACRE_RINGS= 7.0;                          // contour frequency of the growth layers
const float NACRE_RING_AMT = 0.035;                    // palette shift of the growth layers
const float ORIENT    = 0.60;                          // film-coloured glow on the lit limb
const float SSS       = 0.05;                          // blush glow of light scattered inside the nacre at the terminator
const float LIT_RIM   = 0.90;                          // crisp bright edge on the lit limb
const float MINNAERT  = 1.45;                          // limb-darkening exponent (1 = Lambert)
const float NIGHT_RIM = 0.030;                         // faint cool rim on the night limb
const float GLARE     = 0.55;                          // lens veil around the hot point
const float STREAK    = 0.20;                          // anamorphic streak
const float EXPOSURE  = 0.80;
const float HALO      = 0.06;                          // glow just outside the lit limb

float gOpt = 1.0;   // keeps optical depth constant when a scale height is widened for legibility

float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec3 hash33(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }

// 3D gradient noise
float gnoise(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    float n000 = dot(hash33(i) * 2.0 - 1.0, f);
    float n100 = dot(hash33(i + vec3(1,0,0)) * 2.0 - 1.0, f - vec3(1,0,0));
    float n010 = dot(hash33(i + vec3(0,1,0)) * 2.0 - 1.0, f - vec3(0,1,0));
    float n110 = dot(hash33(i + vec3(1,1,0)) * 2.0 - 1.0, f - vec3(1,1,0));
    float n001 = dot(hash33(i + vec3(0,0,1)) * 2.0 - 1.0, f - vec3(0,0,1));
    float n101 = dot(hash33(i + vec3(1,0,1)) * 2.0 - 1.0, f - vec3(1,0,1));
    float n011 = dot(hash33(i + vec3(0,1,1)) * 2.0 - 1.0, f - vec3(0,1,1));
    float n111 = dot(hash33(i + vec3(1,1,1)) * 2.0 - 1.0, f - vec3(1,1,1));
    return mix(mix(mix(n000, n100, u.x), mix(n010, n110, u.x), u.y),
               mix(mix(n001, n101, u.x), mix(n011, n111, u.x), u.y), u.z);
}

float hg(float c, float g) { float g2 = g * g; return (1.0 - g2) / (4.0 * PI * pow(1.0 + g2 - 2.0 * g * c, 1.5)); }
float normCdf(float x) { return 1.0 / (1.0 + exp(-1.702 * x)); }

// Optical depth (density x radii) from P toward the sun for one scale height: Gaussian Chapman approximation.
float sunDepth(vec3 P, vec3 L, float hs) {
    float b = dot(P, L);
    float h = sqrt(max(dot(P, P) - b * b, 0.0)) - 1.0;
    return exp(-max(h, 0.0) / hs) * sqrt(2.0 * PI * hs) * normCdf(-b / sqrt(hs));
}
vec3 sunTrans(vec3 P, vec3 L, vec2 hs) {
    return exp(-gOpt * (BETA_EXT * sunDepth(P, L, hs.x) + BETA_M * sunDepth(P, L, hs.y)));
}
// Soft visibility of the sun from P past the sphere.
float sunVis(vec3 P, vec3 L) {
    float b = dot(P, L);
    if (b > 0.0) return 1.0;
    float h = sqrt(max(dot(P, P) - b * b, 0.0)) - 1.0;
    float pw = max(-b * SUN_ANG * 4.0, 2e-4);
    return smoothstep(-pw, pw, h);
}

// Single scattering through the shell along the (parallel) view ray at q. hs = (gas, aerosol) scale heights in radii.
vec3 atmosphere(vec2 q, float r, vec3 L, float cosT, vec2 hs, out vec3 viewT) {
    viewT = vec3(1.0);
    float ra = 1.0 + ATM_TOP_K * hs.x;
    if (r >= ra) return vec3(0.0);
    float zf = sqrt(ra * ra - r * r);
    float zb = r < 1.0 ? sqrt(1.0 - r * r) : -zf;
    float ds = (zf - zb) / float(ATM_STEPS);
    vec3 sumR = vec3(0.0), sumM = vec3(0.0);
    vec2 depthV = vec2(0.0);
    for (int i = 0; i < ATM_STEPS; i++) {
        vec3 P = vec3(q, zf - (float(i) + 0.5) * ds);
        float alt = max(length(P) - 1.0, 0.0);
        vec2 d = exp(-alt / hs) * ds;
        depthV += 0.5 * d;
        vec3 T = sunTrans(P, L, hs) * exp(-gOpt * (BETA_EXT * depthV.x + BETA_M * depthV.y)) * sunVis(P, L);
        sumR += d.x * T;
        sumM += d.y * T;
        depthV += 0.5 * d;
    }
    viewT = exp(-gOpt * (BETA_EXT * depthV.x + BETA_M * depthV.y));
    float phR = 3.0 / (16.0 * PI) * (1.0 + cosT * cosT);
    // the aureole belongs to the air beside the limb; in front of the dark disc it would draw a teardrop toward the hidden sun
    float aureole = uHot * smoothstep(1.0 - 3.0 * hs.x, 1.0, r);
    float phM = 0.25 * hg(cosT, MIE_G1) + 0.75 * aureole * hg(cosT, MIE_G2);
    return gOpt * (sumR * BETA_R * phR * GAIN_R + sumM * BETA_M * phM * GAIN_M);
}

// The pearl's own palette, in order: cream, blush, lilac, sky, mint (t wraps).
vec3 pearlPalette(float t) {
    t = fract(t) * 5.0;
    vec3 c0 = vec3(1.00, 0.95, 0.88), c1 = vec3(1.00, 0.83, 0.86), c2 = vec3(0.87, 0.82, 1.00),
         c3 = vec3(0.78, 0.90, 1.00), c4 = vec3(0.82, 1.00, 0.93);
    float w = smoothstep(0.0, 1.0, fract(t));
    float i = floor(t);
    vec3 a = i < 1.0 ? c0 : i < 2.0 ? c1 : i < 3.0 ? c2 : i < 4.0 ? c3 : c4;
    vec3 b = i < 1.0 ? c1 : i < 2.0 ? c2 : i < 3.0 ? c3 : i < 4.0 ? c4 : c0;
    return mix(a, b, w);
}

// The pearl turns slowly about a tilted axis; the nacre is fixed to its body.
vec3 bodyFrame(vec3 n, float t) {
    float ca = cos(SPIN_TILT), sa = sin(SPIN_TILT);
    n = vec3(n.x, ca * n.y - sa * n.z, sa * n.y + ca * n.z);
    float cb = cos(t * SPIN_RATE), sb = sin(t * SPIN_RATE);
    return vec3(cb * n.x + sb * n.z, n.y, -sb * n.x + cb * n.z);
}

vec3 pearlSurface(vec2 q, float r, vec3 L, vec2 hs, vec3 viewT) {
    vec3 n = vec3(q, sqrt(max(1.0 - r * r, 0.0)));
    vec3 V = vec3(0.0, 0.0, 1.0);
    float ndl = dot(n, L);
    float ndv = max(n.z, 1e-3);

    // sunlight reaching the surface, reddened near the terminator
    vec3 Ts = sunTrans(n, L, hs * 0.4);   // shallower on the body so the terminator blushes instead of browning
    float lit = smoothstep(-0.006, 0.02, ndl);
    vec3 sun = SUN_COLOR * SUN_E * Ts * lit;

    // nacre fixed to the turning body (2 noise evaluations, low frequency: depth, not dirt)
    vec3 m = bodyFrame(n, uTime);
    float f = gnoise(m * vec3(1.3, 3.2, 1.3)) + 0.35 * gnoise(m * 3.6 + 11.0);
    float graze = 1.0 - ndv;
    // orient: the nacre's interference colour drifts with view angle and the flowing film
    float rings = sin(2.0 * PI * NACRE_RINGS * f);
    vec3 film = pearlPalette(FILM_PHASE + FILM_VIEW * graze + FILM_FLOW * f + NACRE_RING_AMT * rings);

    // body: warm where the sun is strong, cool lilac-grey in the half-tones (never khaki)
    float diff = pow(max(ndl, 0.0), MINNAERT) * pow(ndv, MINNAERT - 1.0);   // Minnaert: the limb darkens, so the body has depth
    vec3 body = ALBEDO * mix(SHADE_TINT, vec3(1.0), smoothstep(0.0, 0.75, diff));
    body *= mix(vec3(1.0), film, IRID_AMT) * (1.0 + NACRE_LUMA * f);
    float sss = exp(-max(-ndl, 0.0) / 0.05) * smoothstep(-0.12, 0.0, ndl) * (1.0 - smoothstep(0.0, 0.35, ndl)) * SSS;
    vec3 col = sun * body * diff + SUN_COLOR * SUN_E * Ts * vec3(0.95, 0.62, 0.86) * sss;

    // orient glow on the lit limb, and the crisp bright edge of the nacre where the sun reaches it
    col += sun * film * pow(graze, 3.0) * diff * ORIENT;
    col += sun * mix(vec3(0.86, 0.92, 1.0), film, 0.4) * pow(graze, 9.0) * smoothstep(-0.05, 0.45, ndl) * LIT_RIM * (1.0 - 0.7 * uHot);

    // lustre: nacre is a stack of thin layers, so it reflects far more than 4%
    vec3 H = L + V;
    float hl = length(H);
    if (hl > 1e-4 && ndl > 0.0) {
        H /= hl;
        float ndh = max(dot(n, H), 0.0);
        float F = NACRE_F0 + (1.0 - NACRE_F0) * pow(1.0 - max(dot(H, V), 0.0), 5.0);
        float spec = 0.0;
        for (int j = 0; j < 2; j++) {
            float a = j == 0 ? SPEC_ROUGH : SHEEN_ROUGH;
            float a2 = a * a;
            float dd = ndh * ndh * (a2 - 1.0) + 1.0;
            float k = a * 0.5;
            float G = ndl / (ndl * (1.0 - k) + k) * ndv / (ndv * (1.0 - k) + k);
            spec += (j == 0 ? SPEC_W : SHEEN_W) * a2 / (PI * dd * dd) * G / (4.0 * ndv);
        }
        col += sun * mix(vec3(1.0), film, 0.6) * spec * F * smoothstep(0.0, 0.25, ndv);   // no glints on the grazing limb
    }

    // night limb: the faintest cool rim so the whole disc reads against black
    col += NIGHT_RIM * vec3(0.72, 0.78, 1.0) * pow(graze, 4.0) * (1.0 - lit);

    // earthshine: faint cool fill from the viewer's side
    col += EARTHSHINE * vec3(0.80, 0.84, 0.95) * ALBEDO * (0.35 + 0.65 * ndv);
    return col * viewT;
}

void main() {
    vec2 frag = gl_FragCoord.xy;
    float R = uSphere.z;
    vec2 q = (frag - uSphere.xy) / R;
    float r = length(q);
    float px = 1.0 / R;                      // one buffer pixel in radii
    vec3 L = normalize(uSun);

    // angle to the sun through the virtual lens
    vec3 dir = normalize(vec3(q * uTanA, -1.0));
    float cosT = dot(dir, L);

    vec2 hs = max(vec2(ATM_HS_R, ATM_HS_M), ATM_MIN_PX * uPx * px);
    gOpt = sqrt(ATM_HS_R / hs.x);
    vec3 viewT;
    vec3 col = atmosphere(q, r, L, cosT, hs, viewT) * SUN_COLOR;

    // pearl body, edge anti-aliased analytically
    float cover = clamp((1.0 - r) / px + 0.5, 0.0, 1.0);
    if (cover > 0.0) {
        vec2 qs = r > 1.0 - px ? q * (1.0 - px) / r : q;   // keep shading inside the disc on the edge pixel
        col += pearlSurface(qs, length(qs), L, hs, sqrt(viewT)) * cover;   // half the grazing extinction: no dark seam at the limb
    }

    // hot point: the limb right above the hidden sun (the sun itself never enters the frame)
    vec2 hotQ = normalize(L.xy + vec2(0.0, 1e-5)) * (1.0 + 4.0 * hs.y);
    vec2 dpx = (q - hotQ) * R / uPx;           // CSS px from the hot point
    float dh = length(dpx);
    float veil = 0.9 * exp(-dh / 5.0) + 0.06 * exp(-dh / 30.0);
    col += uHot * GLARE * veil * vec3(1.0, 0.985, 0.97);
    float streak = exp(-abs(dpx.y) / 1.1) * (0.8 * exp(-abs(dpx.x) / 40.0) + 0.2 * exp(-abs(dpx.x) / 160.0));
    col += uHot * STREAK * streak * vec3(0.86, 0.92, 1.0);

    // light spilling past the lit limb (lens + thin haze), tight and neutral
    if (r > 1.0) {
        float limbLit = max(dot(vec3(q / r, 0.0), L), 0.0);
        float out_ = (r - 1.0) * R / uPx;
        col += HALO * limbLit * (0.7 * exp(-out_ / 2.5) + 0.3 * exp(-out_ / 14.0)) * vec3(0.92, 0.95, 1.0);
    }

    // filmic tone map (ACES fit): deep toe, highlights roll to white; then encode and dither
    col *= EXPOSURE * uLevel;
    col = clamp((col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14), 0.0, 1.0);
    col = mix(col * 12.92, 1.055 * pow(col, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, col));   // sRGB encode (linear toe keeps black black)
    float dn = hash12(frag + fract(uTime) * 61.0) + hash12(frag.yx + 17.0) - 1.0;
    col += dn / 255.0;
    gl_FragColor = vec4(max(col, 0.0), 1.0);
}
`;
