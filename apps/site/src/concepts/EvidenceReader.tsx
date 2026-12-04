import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUpRight,
  MessageCircle,
  X,
} from "lucide-react";
import { Modal, SampleLabel } from "./ConceptParts";
import {
  ReviewMapSample,
  ReviewSourceSample,
  type LinenSignal,
} from "./ReviewMapSample";
import { SignalField } from "./SignalField";
import { useReviewScroll } from "./review-scroll";
import records from "./linen-signals.json" with { type: "json" };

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
const topics = Object.keys(names) as LinenSignal[];
const largestGroup = Math.max(...topics.map((topic) => records[topic].count));
// Each marked phrase is verbatim, and remains in its original sentence.
const phrases: Record<LinenSignal, string> = {
  fit: "박시하게 떠요.",
  fabric: "한여름에도 시원해요.",
  color: "노랗게 와요.",
  delivery: "주문 다음 날 바로 왔어요.",
  wrinkle: "구김이 금방 가요.",
  value: "이 퀄리티면 만족해요.",
  shrink: "줄었어요.",
  packaging: "구김 없이 왔어요.",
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

export function EvidenceReader({
  topic,
  onCommit,
  onConsult,
  children,
}: ReaderProps) {
  const [current, setCurrent] = useState(topic);
  const [detail, setDetail] = useState<"source" | "map" | null>(null);
  const [mapTopic, setMapTopic] = useState(topic);
  const rail = useRef<HTMLDivElement>(null);
  const { travel, scene } = useReviewScroll(current);
  const entry = records[current];
  const marked = phrases[current];
  const hasMark = entry.quote.endsWith(marked);

  function choose(next: LinenSignal) {
    setCurrent(next);
    onCommit(next);
  }

  function moveBetweenTopics(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    const last = topics.length - 1;
    const destination: Record<string, number> = {
      ArrowLeft: (index + last) % topics.length,
      ArrowRight: (index + 1) % topics.length,
      Home: 0,
      End: last,
    };
    if (!Object.hasOwn(destination, event.key)) return;
    event.preventDefault();
    const next = destination[event.key];
    rail.current?.querySelectorAll("button")[next]?.focus();
    choose(topics[next]);
  }

  return (
    <div ref={travel} className="archive-travel">
      <section
        ref={scene}
        className="archive-scene"
        aria-labelledby="operator-title"
      >
        <div className="evidence-composition">
          <header className="evidence-header">
            <span className="role-caption">
              <i aria-hidden="true" />
              운영자 · Pavy 스마트 CRM
            </span>
            <span className="store-caption">
              <span>오후 스튜디오</span>
              <i aria-hidden="true" /> <span>샘플 리뷰 1,284건</span>
            </span>
          </header>
          <div className="signal-stage" aria-hidden="true">
            <SignalField topic={current} onPick={choose} />
          </div>
          <figure className="topic-figure">
            <figcaption><span className="field-hint" aria-hidden="true">빛의 결을 누르거나 </span>후기 주제를 선택하세요</figcaption>
            <div
              className="evidence-index"
              role="group"
              aria-label="리뷰 주제 선택"
              aria-description="한 후기가 여러 주제를 언급할 수 있습니다."
              ref={rail}
            >
              {topics.map((key, index) => (
                <button
                  type="button"
                  key={key}
                  data-topic={key}
                  aria-pressed={key === current}
                  aria-label={
                    names[key] + ", 샘플 후기 " + records[key].count + "건"
                  }
                  onClick={() => choose(key)}
                  onKeyDown={(event) => moveBetweenTopics(event, index)}
                >
                  <span className="bar-title">{names[key]}</span>
                  <span className="topic-count">{records[key].count}</span>
                  <span className="topic-meter" aria-hidden="true">
                    <i
                      style={{
                        width: (100 * records[key].count) / largestGroup + "%",
                      }}
                    />
                  </span>
                </button>
              ))}
            </div>
          </figure>
          <div className="evidence-reading">
            <div className="review-origin">
              <blockquote className="travel-quote">
                <q>
                  {hasMark ? (
                    <>
                      {entry.quote.slice(0, -marked.length)}
                      <mark>{marked}</mark>
                    </>
                  ) : (
                    entry.quote
                  )}
                </q>
              </blockquote>
            </div>
            <div className="source-note">
              <span>
                {names[current]} 관련 후기 {entry.count}건 중{" "}
                <i aria-hidden="true" /> {entry.options}
              </span>
              <button
                type="button"
                className="review-source-button"
                aria-haspopup="dialog"
                aria-label={`스마트 CRM에서 원문 #${entry.reviewId} 보기`}
                onClick={(event) => {
                  event.currentTarget.focus({ preventScroll: true });
                  setDetail("source");
                }}
              >
                원문 #{entry.reviewId}{" "}
                <ArrowUpRight size={14} aria-hidden="true" />
              </button>
            </div>
          </div>
          <div className="question-row">
            <div className="question-text">
              <span className="role-caption">
                <MessageCircle size={14} aria-hidden="true" />
                구매자 · Pavy 챗봇
              </span>
              <h1 id="operator-title">
                <button
                  type="button"
                  className="question-launch"
                  aria-haspopup="dialog"
                  aria-controls="operator-chat"
                  onClick={(event) => onConsult(current, event.currentTarget)}
                >
                  {entry.question}
                  <ArrowUpRight size={23} aria-hidden="true" />
                </button>
              </h1>
            </div>
            <a
              id="review-to-answer"
              href="#consultation"
              aria-label="이 리뷰로 상담하기"
              onClick={() => {
                onConsult(current);
                document
                  .getElementById("consultation")
                  ?.focus({ preventScroll: true });
              }}
            >
              <span>답변까지 따라가기</span> <ArrowDown size={14} aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>
      {children((next) => {
        setMapTopic(next);
        setDetail("map");
      }, setCurrent)}
      {detail && (
        <Modal
          title={detail === "source" ? "구매 후기 원문" : "제품 리뷰 지도"}
          onClose={() => setDetail(null)}
        >
          <div className="crm-bar">
            <SampleLabel>
              {detail === "source"
                ? "스마트 CRM · 샘플 구매 후기"
                : "스마트 CRM · 샘플 리뷰 지도"}
            </SampleLabel>
            <button
              type="button"
              onClick={() => setDetail(null)}
              aria-label="닫기"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>
          {detail === "source" ? (
            <ReviewSourceSample
              selected={current}
              onClose={() => setDetail(null)}
            />
          ) : (
            <ReviewMapSample
              selected={mapTopic}
              onClose={() => setDetail(null)}
              onSelect={(next) => {
                choose(next);
                setDetail(null);
              }}
            />
          )}
        </Modal>
      )}
    </div>
  );
}
