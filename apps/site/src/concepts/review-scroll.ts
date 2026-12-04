import { useLayoutEffect, useRef } from "react";
import type { LinenSignal } from "./ReviewMapSample";
import records from "./linen-signals.json" with { type: "json" };
import "./hero-dock.css";

function phase(progress: number, from: number, to: number) {
  const t = Math.min(1, Math.max(0, (progress - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

// Keep the original review in the document as it moves into the SDK's quoted reply.
export function useReviewScroll(topic: LinenSignal) {
  const travel = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const region = travel.current!;
    const sheet = scene.current!;
    const hero = sheet.querySelector<HTMLElement>(".evidence-composition")!;
    const heroDock = sheet.querySelector<HTMLElement>(".hero-dock");
    const consult = region.querySelector<HTMLElement>("#consultation")!;
    const origin = sheet.querySelector<HTMLElement>(".review-origin")!;
    const text = origin.querySelector<HTMLElement>(".travel-quote")!;
    const chat = region.querySelector<HTMLElement>(".inline-consultation")!;
    const panel = chat.querySelector<HTMLDialogElement>("dialog")!;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    chat.inert = false;
    region.style.removeProperty("--chat-ink");
    let frame = 0;
    let citation: HTMLElement | null = null;
    let conversation: Document | null = null;
    const messages = new MutationObserver(requestSync);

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
      const first = heroDock?.getBoundingClientRect();
      const wide = !!first?.width && window.innerWidth >= 900;
      const heroShare =
        wide && first
          ? animated
            ? 1 - phase(p, 0.08, 1)
            : Number(first.bottom > 0)
          : 0;
      if (heroShare && first) {
        const last = chat.getBoundingClientRect();
        // Move the frame, keeping its normal grid slot as a stable measurement.
        chat.style.setProperty(
          "--dock-x",
          (first.left - last.left) * heroShare + "px",
        );
        const scrollToArrival = animated ? distance * (1 - p) : 0;
        chat.style.setProperty(
          "--dock-y",
          (first.top - last.top) * heroShare -
            scrollToArrival * (1 - heroShare) +
            "px",
        );
        chat.style.setProperty(
          "--dock-width",
          last.width + (first.width - last.width) * heroShare + "px",
        );
        chat.style.setProperty(
          "--dock-height",
          last.height + (first.height - last.height) * heroShare + "px",
        );
      }
      chat.toggleAttribute("data-present-in-hero", !!heroShare);
      consult.tabIndex = heroShare && (!animated || p < 0.29) ? -1 : 0;
      hero.inert = animated && p >= 0.29;
      region.style.setProperty("--paper-edge", sheet.offsetHeight + "px");
      const paper = animated ? 1 - phase(p, 0.15, 0.74) : 1;
      region.style.setProperty("--hero-paper", String(paper));
      const canvasInk = wide && paper < 0.46 ? "#fffdf8" : "#191820";
      region.style.setProperty("--citation-ink", canvasInk);
      sheet.style.setProperty(
        "--controls-ink",
        String(1 - phase(p, 0.08, 0.29)),
      );
      region.style.setProperty(
        "--room-ink",
        animated && wide ? String(phase(p, 0.38, 0.77)) : "1",
      );
      text.style.opacity = String(1 - phase(p, 0.832, 0.89));
      const iframe = panel.querySelector("iframe");
      const documentInFrame = iframe?.contentDocument ?? null;
      if (documentInFrame !== conversation) {
        messages.disconnect();
        conversation?.removeEventListener("scroll", requestSync, true);
        conversation = documentInFrame;
        if (conversation) {
          // ChatWindow replaces its rendered message nodes when the viewport is resized.
          messages.observe(conversation, { childList: true, subtree: true });
          conversation.addEventListener("scroll", requestSync, true);
        }
      }
      const paragraphs =
        conversation?.querySelectorAll<HTMLElement>("blockquote p");
      const target =
        Array.from(paragraphs ?? [])
          .reverse()
          .find((el) => el.textContent?.trim() === records[topic].quote) ??
        null;
      if (citation && target !== citation)
        citation.style.removeProperty("opacity");
      citation = target;
      if (target) {
        const outgoing = 1 - phase(p, 0.12, 0.28);
        target.style.opacity =
          animated && !popup ? String(Math.max(outgoing, handoff)) : "1";
      }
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
      if (!wide) {
        const x = rect.left + text.offsetWidth / 2 + dx * dock;
        const y = rect.top + text.offsetHeight / 2 + dy * dock;
        if (
          x >= viewport.left &&
          x <= viewport.right &&
          y >= viewport.top &&
          y <= viewport.bottom
        )
          region.style.setProperty("--citation-ink", "#fffdf8");
      }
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
    resize.observe(chat);
    if (heroDock) resize.observe(heroDock);
    const dialog = new MutationObserver(requestSync);
    dialog.observe(panel, { attributes: true, attributeFilter: ["open"] });
    region.addEventListener("load", requestSync, true);
    window.addEventListener("scroll", requestSync, { passive: true });
    window.addEventListener("resize", requestSync);
    motion.addEventListener("change", requestSync);
    return () => {
      if (citation) citation.style.removeProperty("opacity");
      chat.removeAttribute("data-present-in-hero");
      consult.tabIndex = 0;
      cancelAnimationFrame(frame);
      resize.disconnect();
      dialog.disconnect();
      messages.disconnect();
      conversation?.removeEventListener("scroll", requestSync, true);
      region.removeEventListener("load", requestSync, true);
      window.removeEventListener("scroll", requestSync);
      window.removeEventListener("resize", requestSync);
      motion.removeEventListener("change", requestSync);
    };
  }, [topic]);
  return { travel, scene };
}
