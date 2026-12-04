import { useEffect, useRef, useState } from "react";
import records from "./linen-signals.json" with { type: "json" };
import type { LinenSignal } from "./ReviewMapSample";
import { prepareField } from "./signal-field";

const groups = Object.keys(records) as LinenSignal[];
const total = groups.reduce((sum, key) => sum + records[key].count, 0);
let accumulated = 0;
const edges = groups.map((key) => (accumulated += records[key].count / total));
function selectedBand(key: LinenSignal) {
  const index = groups.indexOf(key);
  const start = edges[index - 1] ?? 0;
  return { band: (edges[index] + start) / 2, half: (edges[index] - start) / 2 };
}

interface SignalFieldProps {
  topic: LinenSignal;
  onPick?: (topic: LinenSignal) => void;
}
export function SignalField({ topic, onPick }: SignalFieldProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const fallback = useRef<HTMLImageElement>(null);
  const [contextVersion, setContextVersion] = useState(0);
  const state = useRef({ ...selectedBand(topic), redraw: () => {}, onPick });
  useEffect(() => {
    state.current.onPick = onPick;
  }, [onPick]);

  useEffect(() => {
    Object.assign(state.current, selectedBand(topic));
    state.current.redraw();
  }, [topic]);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const field = prepareField(el, edges.slice(0, -1));
    if (!field) return;
    const stage = el.closest("section") ?? el;
    const target = state.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const clamp = (n: number, low: number, high: number) =>
      Math.max(low, Math.min(high, n));
    const pose = {
      band: target.band,
      half: target.half,
      x: 0,
      y: 0,
      scroll: 0,
      opening: 0.35,
      sweep: -0.24,
    };
    let x = 0,
      y = 0,
      scroll = 0;
    let visible = true,
      hasContext = true,
      painted = false,
      frame = 0,
      lastTime = 0,
      sweepTime = performance.now();
    const start = sweepTime;
    function paint(now: number) {
      frame = 0;
      if (document.hidden || !visible || !hasContext) return;
      const dt = clamp(now - lastTime, 1, 80);
      lastTime = now;
      const ease = reduced.matches ? 1 : 1 - Math.exp(-dt / 126);
      const dest = {
        x: reduced.matches ? 0 : x,
        y: reduced.matches ? 0 : y,
        band: target.band,
        half: target.half,
        scroll: reduced.matches ? 0 : scroll,
        opening: reduced.matches
          ? 1
          : 1 - 0.65 * Math.pow(1 - clamp((now - start) / 1400, 0, 1), 3),
        sweep: reduced.matches
          ? 1.3
          : -0.24 + 1.54 * clamp((now - sweepTime) / 1400, 0, 1),
      };
      let unsettled = false;
      for (const key of Object.keys(dest) as (keyof typeof dest)[]) {
        const delta = dest[key] - pose[key];
        pose[key] += delta * ease;
        if (Math.abs(delta) > 0.0006) unsettled = true;
      }
      field!.draw(pose);
      if (!painted) {
        el!.style.opacity = "1";
        el!.style.pointerEvents = "auto";
        if (fallback.current) fallback.current.hidden = true;
        painted = true;
      }
      if (!reduced.matches && (unsettled || now - sweepTime < 1400))
        requestPaint();
    }
    function requestPaint() {
      if (!frame && visible && !document.hidden)
        frame = requestAnimationFrame(paint);
    }
    function pointer(event: PointerEvent) {
      if (event.pointerType === "touch" || reduced.matches) return;
      const rect = stage.getBoundingClientRect();
      x = clamp((2 * (event.clientX - rect.left)) / rect.width - 1, -1, 1);
      y = clamp(1 - (2 * (event.clientY - rect.top)) / rect.height, -1, 1);
      requestPaint();
    }
    function leave() {
      x = 0;
      y = 0;
      requestPaint();
    }
    function pageScroll() {
      scroll = clamp(window.scrollY / window.innerHeight, 0, 1);
      requestPaint();
    }
    function resize() {
      const { width, height } = el!.getBoundingClientRect();
      if (width <= 0 || height <= 0) return;
      field!.resize(width, height, Math.min(window.devicePixelRatio || 1, 2));
      requestPaint();
    }
    function lost(event: Event) {
      event.preventDefault();
      cancelAnimationFrame(frame);
      frame = 0;
      hasContext = false;
      el!.style.opacity = "0";
      el!.style.pointerEvents = "none";
      if (fallback.current) fallback.current.hidden = false;
    }
    function pick(event: MouseEvent) {
      if (!painted || !hasContext || !target.onPick) return;
      const rect = el!.getBoundingClientRect();
      const group = field!.pick(
        (event.clientX - rect.left) / rect.width,
        (event.clientY - rect.top) / rect.height,
      );
      // The ID pass only touched one pixel. Restore the visible image before compositing.
      field!.draw(pose);
      if (groups[group]) target.onPick(groups[group]);
    }
    const restored = () => setContextVersion((version) => version + 1);
    const sizeObserver = new ResizeObserver(resize);
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      requestPaint();
    });
    sizeObserver.observe(el);
    visibility.observe(el);
    target.redraw = () => {
      sweepTime = performance.now();
      requestPaint();
    };
    reduced.addEventListener("change", requestPaint);
    document.addEventListener("visibilitychange", requestPaint);
    stage.addEventListener("pointermove", pointer, { passive: true });
    stage.addEventListener("pointerleave", leave);
    window.addEventListener("scroll", pageScroll, { passive: true });
    el.addEventListener("click", pick);
    el.addEventListener("webglcontextlost", lost);
    el.addEventListener("webglcontextrestored", restored);
    resize();
    pageScroll();
    return () => {
      cancelAnimationFrame(frame);
      sizeObserver.disconnect();
      visibility.disconnect();
      reduced.removeEventListener("change", requestPaint);
      document.removeEventListener("visibilitychange", requestPaint);
      stage.removeEventListener("pointermove", pointer);
      stage.removeEventListener("pointerleave", leave);
      window.removeEventListener("scroll", pageScroll);
      el.removeEventListener("click", pick);
      el.removeEventListener("webglcontextlost", lost);
      el.removeEventListener("webglcontextrestored", restored);
      target.redraw = () => {};
      field.dispose();
    };
  }, [contextVersion]);

  return (
    <div
      aria-hidden="true"
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        pointerEvents: "none",
      }}
    >
      <img
        ref={fallback}
        src="/concepts/review/signal-field.webp"
        alt=""
        style={{
          position: "absolute",
          width: "100%",
          height: "100%",
          objectFit: "fill",
        }}
      />
      <canvas
        ref={canvas}
        style={{
          position: "absolute",
          display: "block",
          width: "100%",
          height: "100%",
          opacity: 0,
          cursor: "crosshair",
        }}
      />
    </div>
  );
}
