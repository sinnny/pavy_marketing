import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUpRight,
  LockKeyhole,
  ScanLine,
  X,
} from "lucide-react";
import { ArchiveDrum, type ArchiveDrumHandle } from "./ArchiveDrum";
import { ReviewMapSample, type LinenSignal } from "./ReviewMapSample";
import { Modal, SampleLabel } from "./ConceptParts";
import records from "./linen-signals.json" with { type: "json" };

const topics = Object.keys(records) as LinenSignal[];
const names: Record<LinenSignal, string> = {
  fit: "핏",
  fabric: "소재",
  color: "색감",
  delivery: "배송",
  wrinkle: "구김",
  value: "가격",
  shrink: "세탁",
  packaging: "포장",
};
const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

interface ReaderProps {
  topic: LinenSignal;
  onCommit: (topic: LinenSignal) => void;
  onConsult: (topic: LinenSignal) => void;
}

export function ArchiveReader({ topic, onCommit, onConsult }: ReaderProps) {
  const [preview, setPreview] = useState(topic);
  const [pinned, setPinned] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const active = useRef(topic);
  const drum = useRef<ArchiveDrumHandle>(null);
  const travel = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLElement>(null);
  const touchStart = useRef<{ x: number; y: number; index: number } | null>(
    null,
  );
  const pose = useRef({ position: topics.indexOf(topic), x: 0, y: 0, zoom: 0 });
  const repaint = useRef<() => void>(() => {});
  const evidence = records[preview];

  function select(index: number) {
    const next = topics[clamp(Math.round(index), 0, topics.length - 1)];
    active.current = next;
    setPreview(next);
    pose.current.position = index;
    repaint.current();
  }

  function pin(next = active.current) {
    select(topics.indexOf(next));
    setPinned(true);
    onCommit(next);
  }

  useEffect(() => {
    const region = travel.current!;
    const sheet = scene.current!;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const current = { ...pose.current };
    let frame = 0;
    let scrollFrame = 0;
    let previous = 0;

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
          Math.abs(gap) < 0.002 ? target : current[key] + gap * mix;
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
    function scroll() {
      scrollFrame = 0;
      const range = region.offsetHeight - sheet.offsetHeight;
      const top = region.getBoundingClientRect().top;
      const progress =
        range > 1 && !motion.matches ? clamp(-top / range, 0, 1) : 0;
      // The stationary read head uncovers the source as the camera moves into the drum.
      const reveal = clamp((progress - 0.16) / 0.73, 0, 1);
      sheet.style.setProperty(
        "--unread",
        (100 - reveal * 100).toFixed(2) + "%",
      );
      sheet.style.setProperty(
        "--scan-visible",
        reveal > 0 && reveal < 1 ? "1" : "0",
      );
      pose.current.zoom = progress;
      schedule();
      if (top < -12) onCommit(active.current);
    }
    function queueScroll() {
      if (!scrollFrame) scrollFrame = requestAnimationFrame(scroll);
    }
    scroll();
    window.addEventListener("scroll", queueScroll, { passive: true });
    window.addEventListener("resize", queueScroll);
    motion.addEventListener("change", queueScroll);
    return () => {
      repaint.current = () => {};
      cancelAnimationFrame(frame);
      cancelAnimationFrame(scrollFrame);
      window.removeEventListener("scroll", queueScroll);
      window.removeEventListener("resize", queueScroll);
      motion.removeEventListener("change", queueScroll);
    };
  }, [onCommit]);

  function move(event: PointerEvent<HTMLDivElement>) {
    if (pinned) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = clamp((event.clientX - rect.left) / rect.width, 0, 1);
    const y = clamp((event.clientY - rect.top) / rect.height, 0, 1);
    let index = clamp(x * topics.length - 0.5, 0, topics.length - 1);
    if (event.pointerType !== "mouse") {
      const start = touchStart.current;
      if (!start) return;
      const dx = event.clientX - start.x;
      if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(event.clientY - start.y))
        return;
      index = clamp(
        start.index + dx / (rect.width / 5.2),
        0,
        topics.length - 1,
      );
    }
    pose.current.x = x * 2 - 1;
    pose.current.y = y * 2 - 1;
    const detent = Math.round(index);
    select(detent + (index - detent) * 0.55);
  }

  function release(event: PointerEvent<HTMLDivElement>) {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 8) {
      if (!pinned) select(topics.indexOf(active.current));
      return;
    }
    if (pinned) setPinned(false);
    else pin();
  }

  function keySelect(event: KeyboardEvent<HTMLDivElement>) {
    const index = topics.indexOf(active.current);
    const positions: Record<string, number> = {
      ArrowRight: index + 1,
      ArrowUp: index + 1,
      ArrowLeft: index - 1,
      ArrowDown: index - 1,
      Home: 0,
      End: topics.length - 1,
    };
    if (Object.hasOwn(positions, event.key)) {
      event.preventDefault();
      setPinned(false);
      select(clamp(positions[event.key], 0, topics.length - 1));
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (pinned) setPinned(false);
      else pin();
    } else if (event.key === "Escape") setPinned(false);
  }

  return (
    <div ref={travel} className="archive-travel">
      <section
        ref={scene}
        className="archive-scene"
        aria-labelledby="operator-title"
      >
        <div className="archive-interior">
          <header className="archive-head">
            <div>
              <span className="archive-store">
                오후 스튜디오 <i /> 샘플 리뷰 1,284건
              </span>
              <h1 id="operator-title">
                고객은 왜 망설일까<span>?</span>
              </h1>
            </div>
            <p>
              구매자는 Pavy 챗봇에 묻고,
              <br className="wide-break" /> 운영자는 스마트 CRM에서 반복되는
              주제와 구매 후기를 봅니다.
            </p>
          </header>

          <div className="archive-stage">
            <div
              className="drum-control"
              role="slider"
              tabIndex={0}
              aria-label="리뷰 주제 탐색"
              aria-valuemin={1}
              aria-valuemax={topics.length}
              aria-valuenow={topics.indexOf(preview) + 1}
              aria-valuetext={evidence.label}
              aria-describedby="archive-help"
              onKeyDown={keySelect}
              onPointerMove={move}
              onPointerDown={(event) => {
                if (event.button !== 0) return;
                touchStart.current = {
                  x: event.clientX,
                  y: event.clientY,
                  index: topics.indexOf(active.current),
                };
                if (event.pointerType === "mouse") move(event);
              }}
              onPointerUp={release}
              onPointerCancel={() => {
                touchStart.current = null;
              }}
              onPointerLeave={() => {
                pose.current.x = 0;
                pose.current.y = 0;
                select(topics.indexOf(active.current));
              }}
            >
              <ArchiveDrum ref={drum} initialPosition={topics.indexOf(topic)} />
              <div className="archive-exposure" aria-hidden="true">
                <span>
                  오후 스튜디오 <i /> 구매자 원문
                </span>
                <q>{evidence.quote}</q>
                <small>
                  № {evidence.reviewId} <i /> {evidence.options}
                </small>
              </div>
              <div className="archive-scan" aria-hidden="true" />
            </div>
            <div className="archive-guide">
              {pinned ? (
                <button
                  className="archive-unlock"
                  type="button"
                  onClick={() => setPinned(false)}
                >
                  <LockKeyhole size={13} aria-hidden="true" /> 원문 고정 해제
                </button>
              ) : (
                <span>
                  <ArrowLeftRight size={14} aria-hidden="true" />
                  <span className="mouse-hint">좌우로 탐색 · 클릭해 고정</span>
                  <span className="touch-hint">밀어서 탐색 · 탭해 고정</span>
                </span>
              )}
              <button
                type="button"
                onClick={() => setMapOpen(true)}
                aria-haspopup="dialog"
              >
                제품 리뷰 지도 <ArrowUpRight size={14} aria-hidden="true" />
              </button>
            </div>
            <span className="archive-sr" id="archive-help">
              좌우 방향키로 주제를 고르고 Enter로 원문을 고정하거나 해제하세요.
            </span>
          </div>
          <div className="obs-topics" role="group" aria-label="리뷰 주제 선택">
            {topics.map((key) => (
              <button
                type="button"
                key={key}
                aria-label={
                  records[key].label + ", 리뷰 " + records[key].count + "건"
                }
                aria-pressed={preview === key}
                onClick={() => pin(key)}
              >
                <i aria-hidden="true" />
                {names[key]}
              </button>
            ))}
          </div>
          <div className="archive-record">
            <div className="archive-id">
              <span>구매자 원문</span>
              <small>
                № {evidence.reviewId} · {evidence.options}
              </small>
            </div>
            <div className="obs-quote">
              <blockquote>“{evidence.quote}”</blockquote>
              <span>
                {evidence.label} <i /> 샘플 리뷰 {evidence.count}건
              </span>
            </div>
            <a
              href="#consultation"
              onClick={() => {
                pin();
                onConsult(active.current);
              }}
            >
              <ScanLine size={15} aria-hidden="true" />이 리뷰로 상담하기{" "}
              <ArrowDown size={15} aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>
      {mapOpen && (
        <Modal title="제품 리뷰 지도" onClose={() => setMapOpen(false)}>
          <div className="crm-bar">
            <SampleLabel>스마트 CRM · 샘플 리뷰 지도</SampleLabel>
            <button
              type="button"
              onClick={() => setMapOpen(false)}
              aria-label="리뷰 지도 닫기"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>
          <ReviewMapSample
            selected={preview}
            onClose={() => setMapOpen(false)}
            onSelect={(next) => {
              pin(next);
              setMapOpen(false);
            }}
          />
        </Modal>
      )}
    </div>
  );
}
