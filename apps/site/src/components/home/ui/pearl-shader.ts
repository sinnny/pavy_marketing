// GLSL for the pearl (spec §4). WebGL 1 / GLSL ES 1.00 so it runs everywhere WebGL does.
// One fullscreen triangle; the fragment shader draws the disc, its rim and a tight edge light.
// Also the program helper the pearl canvases share (PearlCanvas, DawnCanvas).

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    gl.deleteShader(shader);
    return null;
}

/** Compiles and links a program; null on any failure (the caller shows its CSS fallback). */
export function linkProgram(gl: WebGLRenderingContext, vertexSource: string, fragmentSource: string): WebGLProgram | null {
    const vertex = compileShader(gl, gl.VERTEX_SHADER, vertexSource);
    const fragment = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
    const program = gl.createProgram();
    if (!vertex || !fragment || !program) return null;
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
    gl.deleteProgram(program);
    return null;
}

export const PEARL_VERTEX = `
attribute vec2 aPosition;
void main() {
    gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

const SIMPLEX = `
// 3D simplex noise: Ashima Arts / Stefan Gustavson, MIT licence.
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute(permute(permute(
        i.z + vec4(0.0, i1.z, i2.z, 1.0))
        + i.y + vec4(0.0, i1.y, i2.y, 1.0))
        + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x;
    p1 *= norm.y;
    p2 *= norm.z;
    p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

`;

export const PEARL_FRAGMENT = `
precision highp float;

uniform vec2 uResolution;  // drawing buffer, px
uniform float uScale;      // buffer px per CSS px
uniform vec3 uDisc;        // cx, cy (CSS px, y down), r
uniform vec2 uLight;       // pointer light, -1..1, y down
uniform float uRot;        // spin about the vertical axis, rad
uniform float uTime;       // seconds

const float TAU = 6.2831853;
const float TILT = 0.2792527; // 16 deg, north pole toward the viewer

const vec3 CREAM = vec3(0.957, 0.937, 0.902);
const vec3 BLUSH = vec3(0.953, 0.788, 0.847);
const vec3 LILAC = vec3(0.804, 0.745, 0.961);
const vec3 SKY = vec3(0.749, 0.878, 0.969);
const vec3 MINT = vec3(0.749, 0.922, 0.867);
const vec3 MAUVE = vec3(0.557, 0.498, 0.659);
const float EDGE_PX = 0.8;    // falloff of the edge light outside the limb, CSS px
const float EDGE_GAIN = 0.22; // its strength on the lit side

${SIMPLEX.slice(1)}// Three octaves, low frequency, weak high octaves: soft pearl clouds, never visible cells.
float pearlField(vec3 s) {
    vec3 q = s * 0.95 +vec3(0.0, uTime * 0.02, uTime * 0.013);
    return 0.62 * snoise(q) + 0.27 * snoise(q * 2.03 + 7.31) + 0.11 * snoise(q * 4.07 - 3.17);
}

vec3 paletteStop(float i) {
    if (i < 0.5) return CREAM;
    if (i < 1.5) return BLUSH;
    if (i < 2.5) return LILAC;
    if (i < 3.5) return SKY;
    return MINT;
}

// Cyclic cream > blush > lilac > sky > mint, C1-smooth between stops so no hard bands.
vec3 palette(float h) {
    float x = fract(h) * 5.0;
    float i = floor(x);
    float t = fract(x);
    t = t * t * (3.0 - 2.0 * t);
    return mix(paletteStop(i), paletteStop(mod(i + 1.0, 5.0)), t);
}

// Screen-space sphere normal -> object space: undo the tilt about X, then the spin about Y.
vec3 toObject(vec3 n) {
    float ct = cos(TILT);
    float st = sin(TILT);
    vec3 t = vec3(n.x, n.y * ct + n.z * st, -n.y * st + n.z * ct);
    float cr = cos(uRot);
    float sr = sin(uRot);
    return vec3(t.x * cr - t.z * sr, t.y, t.z * cr + t.x * sr);
}

vec3 shadePearl(vec2 v, vec3 L) {
    vec2 vv = v / max(length(v), 1.0);
    vec3 n = vec3(vv, sqrt(max(1.0 - dot(vv, vv), 0.0)));
    vec3 s = toObject(n);
    float f = pearlField(s);
    float grazing = 1.0 - n.z;

    // Nacre: near-white face-on, the pastel colour gathers toward the limb.
    // Hue spans the sphere through its object coordinates, so every pastel shows as it turns.
    vec3 tint = palette(0.55 + 0.28 * s.x + 0.2 * s.y + 0.42 * f);
    vec3 base = mix(CREAM, tint, 0.62 + 0.30 * grazing);

    // Soft wrapped diffuse; the dark side floors at 0.72 and leans mauve so it stays luminous.
    float lit = smoothstep(-0.6, 1.0, dot(n, L));
    vec3 shadow = mix(vec3(0.72), MAUVE * 1.32, 0.5);
    vec3 c = base * mix(shadow, vec3(1.0), lit);
    c *= 1.0 - 0.12 * grazing * grazing; // limb darkening gives the volume

    // Thin-film iridescence, coloured through the pastel palette rather than RGB phases.
    vec3 film = palette(n.z * 1.5 + 0.35 * f + 0.03 * uTime) - vec3(0.86);
    c += 0.3 * film;

    // Fresnel rim, hue drifting along the limb, brighter where the light grazes it.
    float fr = pow(grazing, 3.0);
    float rimHue = atan(vv.y, vv.x) / TAU + 0.2 * f + 0.02 * uTime;
    vec3 rimColor = mix(palette(rimHue), vec3(1.0), 0.3);
    float graze = 0.45 + 0.55 * max(dot(normalize(vv + 1e-4), normalize(L.xy + 1e-4)), 0.0);
    c = mix(c, rimColor, fr * 0.7 * graze);

    // A thin luminous limb, a few px wide at any size: the horizon line in the hero.
    float limbPx = clamp(0.012 * uDisc.z, 3.0, 12.0);
    float limb = exp(-max(1.0 - length(v), 0.0) * uDisc.z / limbPx);
    c = mix(c, vec3(0.97, 0.96, 1.0), 0.55 * limb * graze);

    // One broad soft sheen and one small, still soft, highlight.
    vec3 h = normalize(L + vec3(0.0, 0.0, 1.0));
    float nh = max(dot(n, h), 0.0);
    c += 0.07 * pow(nh, 10.0) + 0.10 * smoothstep(0.0, 1.0, pow(nh, 36.0));

    return clamp(c, 0.0, 1.0);
}

// No halo: only a neutral edge light a pixel or two outside the limb, brighter on the lit side.
vec4 edgeLight(vec2 d, float dist, float r, vec3 L) {
    vec2 dir = vec2(d.x, -d.y) / max(dist, 1e-4);
    float side = 0.5 + 0.5 * dot(dir, normalize(L.xy + 1e-4));
    float a = EDGE_GAIN * exp(-max(dist - r, 0.0) / EDGE_PX) * mix(0.5, 1.0, side);
    return vec4(vec3(a), a);
}

void main() {
    vec2 px = vec2(gl_FragCoord.x, uResolution.y - gl_FragCoord.y) / uScale;
    vec2 d = px - uDisc.xy;
    float dist = length(d);
    float r = max(uDisc.z, 1.0);
    if (dist > r + 6.0 * EDGE_PX) {
        gl_FragColor = vec4(0.0);
        return;
    }
    // Light leans a little upward so the hero cap stays lit while the pointer works the capsule below it.
    vec3 L = normalize(vec3(uLight.x, 0.2 - 0.75 * uLight.y, 0.85));
    float edge = 0.75 / uScale; // ~1.5 buffer px of anti-aliasing across the limb
    float discA = 1.0 - smoothstep(r - edge, r + edge, dist);
    vec4 color = edgeLight(d, dist, r, L) * (1.0 - discA);
    if (discA > 0.0) {
        color += vec4(shadePearl(vec2(d.x, -d.y) / r, L) * discA, discA);
    }
    // Interleaved gradient noise, +-1/255, against banding in the glow.
    float dither = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
    color.rgb = clamp(color.rgb + dither / 255.0, 0.0, color.a);
    gl_FragColor = color;
}
`;
