import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent, ReactNode } from "react";
import {
  ArrowDown,
  ArrowUpRight,
  ArrowLeftRight,
  LockKeyhole,
  ChevronDown,
  MessageCircle,
  X,
} from "lucide-react";
import { ArchiveDrum } from "./ArchiveDrum";
import { clamp, useArchiveMotion } from "./archive-motion";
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

interface ReaderProps {
  topic: LinenSignal;
  onCommit: (topic: LinenSignal) => void;
  onConsult: (topic: LinenSignal, launcher?: HTMLButtonElement) => void;
  children: (
    openMap: (topic: LinenSignal) => void,
    followReview: (topic: LinenSignal) => void,
  ) => ReactNode;
}

export function ArchiveReader({
  topic,
  onCommit,
  onConsult,
  children,
}: ReaderProps) {
  const [preview, setPreview] = useState(topic);
  const [pinned, setPinned] = useState(false);
  const [mapTopic, setMapTopic] = useState<LinenSignal | null>(null);
  const active = useRef(topic);
  const { travel, scene, drum, pose, repaint } = useArchiveMotion(
    topics.indexOf(topic),
    active,
    onCommit,
  );
  const picker = useRef<HTMLDetailsElement>(null);
  const touchStart = useRef<{ x: number; y: number; index: number } | null>(
    null,
  );
  const evidence = records[preview];

  function select(index: number) {
    const next = topics[clamp(Math.round(index), 0, topics.length - 1)];
    active.current = next;
    setPreview(next);
    pose.current.position = index;
    repaint.current();
  }

  function followReview(next: LinenSignal) {
    select(topics.indexOf(next));
    setPinned(true);
  }

  function pin(next = active.current) {
    followReview(next);
    onCommit(next);
  }

  useEffect(() => {
    function dismiss(event: globalThis.PointerEvent) {
      if (
        picker.current?.open &&
        !picker.current.contains(event.target as Node)
      )
        picker.current.open = false;
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, []);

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
        <div className="archive-hero">
          <header className="archive-head">
            <span>
              <MessageCircle size={15} aria-hidden="true" /> 구매자 · Pavy 챗봇
            </span>
            <h1 id="operator-title">
              <button
                type="button"
                className="question-launch"
                aria-haspopup="dialog"
                aria-controls="operator-chat"
                onClick={(event) => {
                  pin();
                  onConsult(active.current, event.currentTarget);
                }}
              >
                {evidence.question}
                <ArrowUpRight size={22} aria-hidden="true" />
              </button>
            </h1>
          </header>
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
          </div>
          <div className="archive-guide">
            <div className="archive-index">
              <span className="archive-owner">운영자 · 스마트 CRM</span>
              <details
                ref={picker}
                className="archive-picker"
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    event.currentTarget.open = false;
                    event.currentTarget.querySelector("summary")?.focus();
                  }
                }}
                onBlur={(event) => {
                  if (
                    event.relatedTarget &&
                    !event.currentTarget.contains(event.relatedTarget)
                  )
                    event.currentTarget.open = false;
                }}
              >
                <summary aria-label="리뷰 주제 선택">
                  {names[preview]} <span>샘플 후기 {evidence.count}건</span>
                  <ChevronDown size={13} aria-hidden="true" />
                </summary>
                <div className="archive-menu">
                  <span>오후 스튜디오 · 샘플 리뷰 1,284건</span>
                  <div
                    className="obs-topics"
                    role="group"
                    aria-label="리뷰 주제"
                  >
                    {topics.map((key) => (
                      <button
                        type="button"
                        key={key}
                        aria-label={
                          records[key].label +
                          ", 리뷰 " +
                          records[key].count +
                          "건"
                        }
                        aria-pressed={preview === key}
                        onClick={() => {
                          pin(key);
                          if (picker.current) {
                            picker.current.open = false;
                            picker.current.querySelector("summary")?.focus();
                          }
                        }}
                      >
                        {names[key]}
                      </button>
                    ))}
                  </div>
                </div>
              </details>
            </div>
            <div className="archive-gesture">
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
                  <ArrowLeftRight size={15} aria-hidden="true" />
                  <span className="mouse-hint">움직여 탐색</span>
                  <span className="touch-hint">밀어서 탐색</span>
                </span>
              )}
              <a
                id="review-to-answer"
                href="#consultation"
                aria-label="이 리뷰로 상담하기"
                onClick={() => {
                  pin();
                  onConsult(active.current);
                  document
                    .getElementById("consultation")
                    ?.focus({ preventScroll: true });
                }}
              >
                답변 보기 <ArrowDown size={14} aria-hidden="true" />
              </a>
            </div>
          </div>
          <span className="archive-sr" id="archive-help">
            방향키로 주제를 선택하고 Enter로 원문을 고정합니다. 선택한 샘플
            리뷰는 “{evidence.quote}”입니다.
          </span>
        </div>
        <div className="travel-quote obs-quote" aria-hidden="true">
          <q>{evidence.quote}</q>
          <span>
            구매자 원문 <i /> {evidence.options} <i /> 샘플
          </span>
        </div>
      </section>
      {children(setMapTopic, followReview)}
      {mapTopic && (
        <Modal title="제품 리뷰 지도" onClose={() => setMapTopic(null)}>
          <div className="crm-bar">
            <SampleLabel>스마트 CRM · 샘플 리뷰 지도</SampleLabel>
            <button
              type="button"
              onClick={() => setMapTopic(null)}
              aria-label="리뷰 지도 닫기"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>
          <ReviewMapSample
            selected={mapTopic}
            onClose={() => setMapTopic(null)}
            onSelect={(next) => {
              pin(next);
              setMapTopic(null);
            }}
          />
        </Modal>
      )}
    </div>
  );
}
