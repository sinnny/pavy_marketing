import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUpRight,
  ChevronDown,
  MessageCircle,
  X,
} from "lucide-react";
import { Modal, SampleLabel } from "./ConceptParts";
import {
  ReviewMapSample,
  ReviewSourceSample,
  type LinenSignal,
} from "./ReviewMapSample";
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
  const picker = useRef<HTMLDetailsElement>(null);
  const { travel, scene } = useReviewScroll(current);
  const entry = records[current];
  const marked = phrases[current];
  const hasMark = entry.quote.endsWith(marked);

  function choose(next: LinenSignal) {
    setCurrent(next);
    onCommit(next);
  }

  function closePicker() {
    if (picker.current) {
      picker.current.open = false;
      picker.current.querySelector("summary")?.focus({ preventScroll: true });
    }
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
          <div className="hero-message">
            <header className="value-intro">
              <h1 id="operator-title">
                <span>먼저 산 고객의 후기로,</span>{" "}
                <span>다음 고객에게 답하세요.</span>
              </h1>
              <p>
                Pavy 챗봇은 구매 후기를 인용해 답하고, 운영자는 스마트 CRM에서
                반복되는 후기를 찾아 상품 설명을 다듬습니다.
              </p>
            </header>
            <div className="evidence-reading">
              <div className="source-heading">
                <span className="role-caption">스마트 CRM · 샘플 후기</span>
                <details
                  ref={picker}
                  className="topic-figure"
                  onKeyDown={(event) => {
                    if (event.key === "Escape" && picker.current?.open) {
                      event.preventDefault();
                      closePicker();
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
                  <summary
                    aria-label={`후기 주제 선택, ${names[current]} 관련 후기 ${entry.count}건`}
                  >
                    {names[current]} 관련 후기 {entry.count}건{" "}
                    <ChevronDown size={14} aria-hidden="true" />
                  </summary>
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
                          names[key] +
                          ", 샘플 후기 " +
                          records[key].count +
                          "건"
                        }
                        onClick={() => {
                          choose(key);
                          closePicker();
                        }}
                        onKeyDown={(event) => moveBetweenTopics(event, index)}
                      >
                        <span>{names[key]}</span>
                        <span>{records[key].count}건</span>
                      </button>
                    ))}
                  </div>
                </details>
              </div>
              <div className="review-origin">
                <blockquote className="travel-quote">
                  <q>
                    {hasMark ? (
                      <>
                        {entry.quote.slice(0, -marked.length)}
                        <mark key={current}>{marked}</mark>
                      </>
                    ) : (
                      entry.quote
                    )}
                  </q>
                </blockquote>
              </div>
              <div className="source-note">
                <span>{entry.options} 구매자</span>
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
                  원문 보기 <ArrowUpRight size={13} aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="question-row">
              <div className="question-text">
                <span className="role-caption">
                  <MessageCircle size={14} aria-hidden="true" />
                  챗봇에 물어보기
                </span>
                <div className="question-control">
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
                </div>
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
                <span>답변까지 따라가기</span>{" "}
                <ArrowDown size={14} aria-hidden="true" />
              </a>
            </div>
          </div>
          <div className="hero-dock" aria-hidden="true" />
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
