import { useEffect, useRef, type CSSProperties, type RefObject } from 'react';
import { linkProgram, PEARL_FRAGMENT, PEARL_VERTEX } from './pearl-shader';

/** Per-frame pearl state. Geometry in CSS px, light is the lerped pointer in -1..1, rot in radians. */
export interface PearlState {
    cx: number;
    cy: number;
    r: number;
    lightX: number;
    lightY: number;
    rot: number;
}

interface PearlCanvasProps {
    stateRef: RefObject<PearlState>;
    className?: string;
}

interface PearlRenderer {
    draw: (state: PearlState, time: number, scale: number) => void;
    dispose: () => void;
}

interface BufferSize {
    width: number;
    height: number;
    scale: number;
}

const MAX_DPR = 2;
const MAX_BUFFER_PIXELS = 2_200_000;
const FALLBACK_SIZE = 200;
// Inline styles so the component does not depend on the page's Tailwind build.
const CANVAS_STYLE: CSSProperties = { position: 'absolute', inset: 0, display: 'block', width: '100%', height: '100%' };
const FALLBACK_STYLE: CSSProperties = {
    position: 'absolute',
    left: 0,
    top: 0,
    display: 'none',
    width: FALLBACK_SIZE,
    height: FALLBACK_SIZE,
    borderRadius: '50%',
    transformOrigin: '50% 50%',
    background:
        'radial-gradient(circle at 62% 26%, #FFFFFF 0%, #F4EFE6 14%, #BFE0F7 34%, #CDBEF5 56%, #F3C9D8 76%, #BFEBDD 90%, #8E7FA8 100%)',
    // A tight neutral edge, no halo (it scales with the disc, so it stays under 2 px only up to r = 200).
    boxShadow: '0 0 1px rgba(255, 255, 255, 0.3)',
};
const UNIFORMS = ['uResolution', 'uScale', 'uDisc', 'uLight', 'uRot', 'uTime'] as const;
type UniformName = (typeof UNIFORMS)[number];

function createRenderer(canvas: HTMLCanvasElement): PearlRenderer | null {
    const gl = canvas.getContext('webgl', {
        alpha: true,
        premultipliedAlpha: true,
        antialias: false,
        depth: false,
        stencil: false,
    });
    if (!gl || gl.isContextLost()) return null;
    const program = linkProgram(gl, PEARL_VERTEX, PEARL_FRAGMENT);
    if (!program) return null;

    // One triangle that covers the whole viewport.
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'aPosition');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    gl.useProgram(program);
    gl.clearColor(0, 0, 0, 0);

    const uniforms = Object.fromEntries(
        UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)]),
    ) as Record<UniformName, WebGLUniformLocation | null>;

    return {
        draw: (state, time, scale) => {
            gl.viewport(0, 0, canvas.width, canvas.height);
            gl.uniform2f(uniforms.uResolution, canvas.width, canvas.height);
            gl.uniform1f(uniforms.uScale, scale);
            gl.uniform3f(uniforms.uDisc, state.cx, state.cy, state.r);
            gl.uniform2f(uniforms.uLight, state.lightX, state.lightY);
            gl.uniform1f(uniforms.uRot, state.rot);
            gl.uniform1f(uniforms.uTime, time);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        },
        dispose: () => {
            gl.deleteBuffer(buffer);
            gl.deleteProgram(program);
        },
    };
}

// Device pixels capped at 2x, and the whole buffer capped near 2.2 M pixels.
function bufferSize(cssWidth: number, cssHeight: number): BufferSize {
    const area = Math.max(cssWidth * cssHeight, 1);
    const scale = Math.min(window.devicePixelRatio || 1, MAX_DPR, Math.sqrt(MAX_BUFFER_PIXELS / area));
    const width = Math.max(1, Math.round(cssWidth * scale));
    const height = Math.max(1, Math.round(cssHeight * scale));
    return { width, height, scale: width / Math.max(cssWidth, 1) };
}

function sameState(a: PearlState | null, b: PearlState): boolean {
    return (
        a !== null &&
        a.cx === b.cx &&
        a.cy === b.cy &&
        a.r === b.r &&
        a.lightX === b.lightX &&
        a.lightY === b.lightY &&
        a.rot === b.rot
    );
}

function placeFallback(element: HTMLDivElement, state: PearlState) {
    const half = FALLBACK_SIZE / 2;
    element.style.transform =
        `translate3d(${state.cx - half}px, ${state.cy - half}px, 0) scale(${state.r / half})`;
}

export default function PearlCanvas({ stateRef, className }: PearlCanvasProps) {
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
        let lastDrawn: PearlState | null = null;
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
            if (!renderer) {
                placeFallback(fallback, state);
                return;
            }
            // Reduced motion: time stands still and we only redraw when geometry or light moves.
            if (motion.matches && sameState(lastDrawn, state)) return;
            const time = motion.matches ? 0 : (now - start) / 1000;
            renderer.draw(state, time, scale);
            lastDrawn = { ...state };
        };

        const run = () => {
            cancelAnimationFrame(frame);
            frame = isOnScreen && !document.hidden ? requestAnimationFrame(tick) : 0;
        };

        const resize = new ResizeObserver(([entry]) => {
            const size = bufferSize(entry.contentRect.width, entry.contentRect.height);
            canvas.width = size.width;
            canvas.height = size.height;
            scale = size.scale;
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
