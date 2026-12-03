import { useEffect, useRef, type RefObject } from "react";
import type { ArchiveDrumHandle } from "./ArchiveDrum";
import type { LinenSignal } from "./ReviewMapSample";
import records from "./linen-signals.json" with { type: "json" };

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

function phase(value: number, from: number, to: number) {
  const t = clamp((value - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
}

export function useArchiveMotion(
  initialIndex: number,
  active: RefObject<LinenSignal>,
  onCommit: (topic: LinenSignal) => void,
) {
  const travel = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLElement>(null);
  const drum = useRef<ArchiveDrumHandle>(null);
  const pose = useRef({ position: initialIndex, x: 0, y: 0, zoom: 0 });
  const repaint = useRef<() => void>(() => {});

  useEffect(() => {
    const region = travel.current!;
    const sheet = scene.current!;
    const hero = sheet.querySelector<HTMLElement>(".archive-hero")!;
    const chat = region.querySelector<HTMLElement>(".inline-consultation")!;
    const panel = chat.querySelector<HTMLDialogElement>("dialog")!;
    const art = sheet.querySelector<HTMLElement>(".drum-control")!;
    const flyingQuote = sheet.querySelector<HTMLElement>(".travel-quote")!;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const current = { ...pose.current };
    let frame = 0;
    let scrollFrame = 0;
    let previous = 0;
    let sourceParagraph: HTMLElement | null = null;

    function paint(now: number) {
      frame = 0;
      const mix = motion.matches
        ? 1
        : 1 - Math.exp(-clamp(now - previous, 8, 40) / 61);
      previous = now;
      let moving = false;
      for (const key of ["position", "x", "y", "zoom"] as const) {
        const target =
          motion.matches && key !== "position" ? 0 : pose.current[key];
        const gap = target - current[key];
        current[key] =
          key === "zoom" || Math.abs(gap) < 0.002
            ? target
            : current[key] + gap * mix;
        moving ||= current[key] !== target;
      }
      drum.current?.setPose(
        current.position,
        current.x,
        current.y,
        current.zoom,
      );
      if (moving) frame = requestAnimationFrame(paint);
    }
    function schedule() {
      if (frame) return;
      previous = performance.now() - 16;
      frame = requestAnimationFrame(paint);
    }
    repaint.current = schedule;

    function sync() {
      scrollFrame = 0;
      const top = region.getBoundingClientRect().top;
      const height = sheet.offsetHeight;
      const animated =
        !motion.matches && getComputedStyle(sheet).position === "sticky";
      const start = top + window.scrollY;
      const remaining =
        document.documentElement.scrollHeight - innerHeight - start;
      const distance = Math.max(1, Math.min(height, remaining));
      const p = animated ? clamp(-top / distance, 0, 1) : 0;
      const dock = phase(p, 0.38, 0.88);
      if (top < -12) onCommit(active.current);
      pose.current.zoom = phase(p, 0, 0.286);
      schedule();

      sheet.style.setProperty("--hero-ink", String(1 - phase(p, 0.055, 0.28)));
      sheet.style.setProperty("--metal", String(1 - phase(p, 0.23, 0.52)));
      const quoteOpacity = phase(p, 0.256, 0.343) * (1 - phase(p, 0.865, 0.93));
      flyingQuote.style.opacity = String(quoteOpacity);
      hero.inert = animated && p >= 0.27;
      const popup = panel.matches(":modal");
      chat.inert = !popup && animated && p < 0.75;
      region.dataset.reading = String(hero.inert);
      region.style.setProperty(
        "--source-ink",
        String(1 - phase(p, 0.45, 0.69)),
      );
      region.style.setProperty(
        "--room-ink",
        animated ? String(phase(p, 0.47, 0.77)) : "1",
      );

      region.style.setProperty(
        "--chat-ink",
        animated ? String(phase(p, 0.68, 0.935)) : "1",
      );
      const iframe = region.querySelector<HTMLIFrameElement>(
        ".inline-consultation iframe",
      );
      const quotes =
        iframe?.contentDocument?.querySelectorAll<HTMLElement>("blockquote p");
      const nativeQuote =
        Array.from(quotes ?? [])
          .reverse()
          .find(
            (el) => el.textContent?.trim() === records[active.current].quote,
          ) ?? null;
      if (sourceParagraph && sourceParagraph !== nativeQuote)
        sourceParagraph.style.removeProperty("opacity");
      sourceParagraph = nativeQuote;
      if (nativeQuote)
        nativeQuote.style.opacity =
          animated && !popup ? String(phase(p, 0.865, 0.93)) : "1";
      if (popup || !quoteOpacity) return;
      const bounds = sheet.getBoundingClientRect();
      const surface = art.getBoundingClientRect();
      const startX = surface.left + surface.width / 2;
      const startY = surface.top + surface.height / 2;
      const startSize = clamp(surface.width * 0.072, 22, 110);
      let endX = startX,
        endY = startY,
        endWidth = surface.width * 0.88,
        endSize = 15;

      // The sample markdown and frame share an origin. Measure the printed words
      // so different reviews and native line wraps land at their own coordinates.
      if (iframe && nativeQuote) {
        const frameBounds = iframe.getBoundingClientRect();
        const range = nativeQuote.ownerDocument.createRange();
        range.selectNodeContents(nativeQuote);
        const words = range.getBoundingClientRect();
        endX = frameBounds.left + words.left + words.width / 2;
        endY = frameBounds.top + words.top + words.height / 2;
        endWidth = nativeQuote.getBoundingClientRect().width;
        endSize = parseFloat(getComputedStyle(nativeQuote).fontSize);
      }
      flyingQuote.style.left =
        startX + (endX - startX) * dock - bounds.left + "px";
      flyingQuote.style.top =
        startY + (endY - startY) * dock - bounds.top + "px";
      flyingQuote.style.width =
        surface.width * 0.88 * (1 - dock) + endWidth * dock + "px";
      flyingQuote.style.fontSize =
        startSize + (endSize - startSize) * dock + "px";
    }
    function requestSync() {
      if (!scrollFrame) scrollFrame = requestAnimationFrame(sync);
    }
    sync();
    const observer = new ResizeObserver(requestSync);
    observer.observe(region);
    const dialogState = new MutationObserver(requestSync);
    dialogState.observe(panel, { attributes: true, attributeFilter: ["open"] });
    region.addEventListener("load", requestSync, true);
    window.addEventListener("scroll", requestSync, { passive: true });
    window.addEventListener("resize", requestSync);
    motion.addEventListener("change", requestSync);
    return () => {
      if (sourceParagraph) sourceParagraph.style.removeProperty("opacity");
      repaint.current = () => {};
      cancelAnimationFrame(frame);
      cancelAnimationFrame(scrollFrame);
      observer.disconnect();
      dialogState.disconnect();
      region.removeEventListener("load", requestSync, true);
      window.removeEventListener("scroll", requestSync);
      window.removeEventListener("resize", requestSync);
      motion.removeEventListener("change", requestSync);
    };
  }, [active, onCommit]);

  return { travel, scene, drum, pose, repaint };
}
