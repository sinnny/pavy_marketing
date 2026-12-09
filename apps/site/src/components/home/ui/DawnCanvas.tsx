import { useEffect, useRef, type CSSProperties, type RefObject } from 'react';
import { DAWN_FRAGMENT, DAWN_VERTEX, DEG, SUN_E0, SUN_E1, type DawnDisc } from './dawn-shader';
import { linkProgram } from './pearl-shader';

/**
 * Per-frame Dawn state, written by the scene and read by the canvas's own loop. Camera and sun are independent:
 * the disc is where the camera frames the pearl (CSS px of the canvas, y down); the sun is an elevation above
 * the limb plane and an azimuth around the view axis (radians, 90 deg = straight up, larger = further left).
 */
export interface DawnState extends DawnDisc {
    sunE: number;
    sunAz: number;
    /** Pointer light, eased by the caller: -1..1, y down. */
    pointerX: number;
    pointerY: number;
    /** Exposure: 0 black (the intro) .. 1 as approved. Default 1. */
    level?: number;
}

interface DawnCanvasProps {
    stateRef: RefObject<DawnState>;
    className?: string;
}

interface DawnRenderer {
    draw: (state: DawnState, time: number, scale: number, isReduced: boolean) => void;
    dispose: () => void;
}

// The sketch's lens and light constants.
const MAX_DPR = 2;
const MAX_BUFFER_PX = 2.5e6;
const TAN_A0 = 0.0612; // lens at p = 0: one radius subtends 3.5 deg
const SUN_HIDE = 0.971; // the sun sits this far (in radii) from the centre on screen, just behind the limb
const LENS_MAX_E = 30 * DEG; // past this the lens stops widening
const HOT_FADE: readonly [number, number] = [8 * DEG, 35 * DEG];
const DRIFT_AZ = 0.5 * DEG; // slow breathing of the light
const POINTER_AZ = 3 * DEG;
const POINTER_E = 4 * DEG; // applied in proportion to how far the sun has risen
const STILL_TIME = 14;

const CANVAS_STYLE: CSSProperties = { position: 'absolute', inset: 0, display: 'block', width: '100%', height: '100%' };
// Without WebGL: a still black disc with a thin light on the limb that faces the sun.
const FALLBACK_STYLE: CSSProperties = {
    position: 'absolute',
    left: 0,
    top: 0,
    display: 'none',
    borderRadius: '50%',
    background: '#030304',
};
const UNIFORMS = ['uSphere', 'uSun', 'uTime', 'uPx', 'uTanA', 'uHot', 'uLevel'] as const;
type UniformName = (typeof UNIFORMS)[number];

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => x * x * (3 - 2 * x);

function createRenderer(canvas: HTMLCanvasElement): DawnRenderer | null {
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    if (!gl || gl.isContextLost()) return null;
    const program = linkProgram(gl, DAWN_VERTEX, DAWN_FRAGMENT);
    if (!program) return null;

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    gl.useProgram(program);
    const u = Object.fromEntries(UNIFORMS.map((n) => [n, gl.getUniformLocation(program, n)])) as Record<UniformName, WebGLUniformLocation | null>;

    return {
        draw: (s, time, scale, isReduced) => {
            const rise = clamp01((s.sunE - SUN_E0) / (SUN_E1 - SUN_E0));
            const e = s.sunE - s.pointerY * POINTER_E * rise;
            const az = s.sunAz + (isReduced ? 0 : DRIFT_AZ * Math.sin(time * 0.05)) - s.pointerX * POINTER_AZ;
            gl.viewport(0, 0, canvas.width, canvas.height);
            gl.uniform3f(u.uSphere, s.cx * scale, canvas.height - s.cy * scale, s.r * scale);
            gl.uniform3f(u.uSun, Math.sin(e) * Math.cos(az), Math.sin(e) * Math.sin(az), -Math.cos(e));
            gl.uniform1f(u.uTanA, Math.max(TAN_A0, Math.tan(Math.min(e, LENS_MAX_E)) / SUN_HIDE));
            gl.uniform1f(u.uHot, 1 - smooth(clamp01((e - HOT_FADE[0]) / (HOT_FADE[1] - HOT_FADE[0]))));
            gl.uniform1f(u.uTime, time);
            gl.uniform1f(u.uPx, scale);
            gl.uniform1f(u.uLevel, s.level ?? 1);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        },
        dispose: () => {
            gl.deleteBuffer(buffer);
            gl.deleteProgram(program);
        },
    };
}

function sameState(a: DawnState | null, b: DawnState): boolean {
    return (
        a !== null &&
        a.cx === b.cx && a.cy === b.cy && a.r === b.r &&
        a.sunE === b.sunE && a.sunAz === b.sunAz &&
        a.pointerX === b.pointerX && a.pointerY === b.pointerY &&
        a.level === b.level
    );
}

function placeFallback(el: HTMLDivElement, s: DawnState) {
    const dx = Math.cos(s.sunAz);
    const dy = -Math.sin(s.sunAz);
    el.style.width = `${2 * s.r}px`;
    el.style.height = `${2 * s.r}px`;
    el.style.transform = `translate3d(${s.cx - s.r}px, ${s.cy - s.r}px, 0)`;
    el.style.opacity = String(s.level ?? 1);
    el.style.boxShadow =
        `inset ${(1.5 * dx).toFixed(2)}px ${(1.5 * dy).toFixed(2)}px 0 rgba(255, 238, 244, 0.85), ` +
        `${(2 * dx).toFixed(2)}px ${(2 * dy).toFixed(2)}px 8px rgba(255, 236, 242, 0.16)`;
}

/** The approved "Dawn" pearl seen from orbit: fills its host; its loop pauses off-screen and in hidden tabs. */
export default function DawnCanvas({ stateRef, className }: DawnCanvasProps) {
    const hostRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const fallbackRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const host = hostRef.current;
        const canvas = canvasRef.current;
        const fallback = fallbackRef.current;
        if (!host || !canvas || !fallback) return;

        const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
        const start = performance.now();
        let renderer = createRenderer(canvas);
        let scale = 1;
        let lastDrawn: DawnState | null = null;
        let isOnScreen = true;
        let frame = 0;

        const showFallback = (isFallback: boolean) => {
            canvas.style.display = isFallback ? 'none' : 'block';
            fallback.style.display = isFallback ? 'block' : 'none';
            lastDrawn = null;
        };

        const tick = (now: number) => {
            frame = requestAnimationFrame(tick);
            const state = stateRef.current;
            if (!state) return;
            const isReduced = motion.matches;
            // Reduced motion: time stands still and we redraw only when the camera, sun or pointer moves.
            if (isReduced && sameState(lastDrawn, state)) return;
            lastDrawn = isReduced ? { ...state } : null;
            if (!renderer) {
                placeFallback(fallback, state);
                return;
            }
            renderer.draw(state, isReduced ? STILL_TIME : (now - start) / 1000, scale, isReduced);
        };

        const run = () => {
            cancelAnimationFrame(frame);
            frame = isOnScreen && !document.hidden ? requestAnimationFrame(tick) : 0;
        };

        const resize = new ResizeObserver(([entry]) => {
            const { width, height } = entry.contentRect;
            const s = Math.min(window.devicePixelRatio || 1, MAX_DPR, Math.sqrt(MAX_BUFFER_PX / Math.max(width * height, 1)));
            canvas.width = Math.max(1, Math.round(width * s));
            canvas.height = Math.max(1, Math.round(height * s));
            scale = canvas.width / Math.max(width, 1);
            lastDrawn = null;
        });
        const visibility = new IntersectionObserver(([entry]) => {
            isOnScreen = entry.isIntersecting;
            run();
        });
        const onContextLost = (event: Event) => {
            event.preventDefault();
            renderer = null;
            showFallback(true);
        };
        const onContextRestored = () => {
            renderer = createRenderer(canvas);
            showFallback(!renderer);
        };

        showFallback(!renderer);
        resize.observe(host);
        visibility.observe(host);
        canvas.addEventListener('webglcontextlost', onContextLost);
        canvas.addEventListener('webglcontextrestored', onContextRestored);
        document.addEventListener('visibilitychange', run);
        run();

        return () => {
            cancelAnimationFrame(frame);
            resize.disconnect();
            visibility.disconnect();
            canvas.removeEventListener('webglcontextlost', onContextLost);
            canvas.removeEventListener('webglcontextrestored', onContextRestored);
            document.removeEventListener('visibilitychange', run);
            renderer?.dispose();
        };
    }, [stateRef]);

    return (
        <div ref={hostRef} className={className} aria-hidden="true">
            <canvas ref={canvasRef} style={CANVAS_STYLE} />
            <div ref={fallbackRef} style={FALLBACK_STYLE} />
        </div>
    );
}
