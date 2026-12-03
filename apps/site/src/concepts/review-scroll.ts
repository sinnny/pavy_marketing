import { useEffect, useRef } from "react";
import type { LinenSignal } from "./ReviewMapSample";
import records from "./linen-signals.json" with { type: "json" };

function phase(progress: number, from: number, to: number) {
  const t = Math.min(1, Math.max(0, (progress - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

// Keep the original review in the document as it moves into the SDK's quoted reply.
export function useReviewScroll(topic: LinenSignal) {
  const travel = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLElement>(null);
  useEffect(() => {
    const region = travel.current!;
    const sheet = scene.current!;
    const hero = sheet.querySelector<HTMLElement>(".evidence-composition")!;
    const origin = sheet.querySelector<HTMLElement>(".review-origin")!;
    const text = origin.querySelector<HTMLElement>(".travel-quote")!;
    const chat = region.querySelector<HTMLElement>(".inline-consultation")!;
    const panel = chat.querySelector<HTMLDialogElement>("dialog")!;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let citation: HTMLElement | null = null;

    function sync() {
      frame = 0;
      const top = region.getBoundingClientRect().top;
      const available =
        document.documentElement.scrollHeight - innerHeight - (top + scrollY);
      const distance = Math.max(1, Math.min(sheet.offsetHeight, available));
      const animated =
        !motion.matches && getComputedStyle(sheet).position === "sticky";
      const p = animated ? Math.max(0, Math.min(1, -top / distance)) : 0;
      const dock = phase(p, 0.09, 0.89);
      const handoff = phase(p, 0.884, 0.93);
      const popup = panel.matches(":modal");
      hero.inert = animated && p >= 0.29;
      chat.inert = !popup && animated && p < 0.73;
      sheet.style.setProperty(
        "--controls-ink",
        String(1 - phase(p, 0.08, 0.29)),
      );
      region.style.setProperty(
        "--room-ink",
        animated ? String(phase(p, 0.38, 0.77)) : "1",
      );
      region.style.setProperty(
        "--chat-ink",
        animated ? String(phase(p, 0.59, 0.925)) : "1",
      );
      text.style.opacity = String(1 - phase(p, 0.832, 0.89));
      const iframe = panel.querySelector("iframe");
      const paragraphs =
        iframe?.contentDocument?.querySelectorAll<HTMLElement>("blockquote p");
      const target =
        Array.from(paragraphs ?? [])
          .reverse()
          .find((el) => el.textContent?.trim() === records[topic].quote) ??
        null;
      if (citation && target !== citation)
        citation.style.removeProperty("opacity");
      citation = target;
      if (target)
        target.style.opacity = animated && !popup ? String(handoff) : "1";
      if (popup || !panel.open || !animated || !dock || !target || !iframe) {
        text.style.transform = "";
        return;
      }
      const rect = origin.getBoundingClientRect();
      const range = target.ownerDocument.createRange();
      range.selectNodeContents(target);
      const end = range.getBoundingClientRect();
      const viewport = iframe.getBoundingClientRect();
      const dx =
        viewport.left +
        end.left +
        end.width / 2 -
        (rect.left + text.offsetWidth / 2);
      const dy =
        viewport.top +
        end.top +
        end.height / 2 -
        (rect.top + text.offsetHeight / 2);
      const scale =
        parseFloat(getComputedStyle(target).fontSize) /
        parseFloat(getComputedStyle(text).fontSize);
      text.style.transform = `translate3d(${dx * dock}px,${dy * dock}px,0) scale(${1 + (scale - 1) * dock})`;
    }
    function requestSync() {
      if (!frame) frame = requestAnimationFrame(sync);
    }
    sync();
    const resize = new ResizeObserver(requestSync);
    resize.observe(region);
    resize.observe(origin);
    const dialog = new MutationObserver(requestSync);
    dialog.observe(panel, { attributes: true, attributeFilter: ["open"] });
    region.addEventListener("load", requestSync, true);
    window.addEventListener("scroll", requestSync, { passive: true });
    window.addEventListener("resize", requestSync);
    motion.addEventListener("change", requestSync);
    return () => {
      if (citation) citation.style.removeProperty("opacity");
      cancelAnimationFrame(frame);
      resize.disconnect();
      dialog.disconnect();
      region.removeEventListener("load", requestSync, true);
      window.removeEventListener("scroll", requestSync);
      window.removeEventListener("resize", requestSync);
      motion.removeEventListener("change", requestSync);
    };
  }, [topic]);
  return { travel, scene };
}
