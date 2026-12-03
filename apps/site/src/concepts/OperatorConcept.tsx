import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  MessageCircle,
  X,
} from "lucide-react";
import { SampleWidget } from "../components/concepts/SampleWidget";
import { initialSignal } from "../components/concepts/sample-topics";
import { Modal, SampleLabel, ViewLink } from "./ConceptParts";
import { ReviewCrmSample, ReviewMapSample } from "./ReviewMapSample";
import type { LinenSignal } from "./ReviewMapSample";
import linenSignals from "./linen-signals.json" with { type: "json" };
import "./operator-observatory.css";

const topics = Object.keys(linenSignals) as LinenSignal[];
const largestTopic = Math.max(...topics.map((topic) => linenSignals[topic].count));
const largestTopicCount = Math.max(...topics.map(topic => linenSignals[topic].count));
const shortTitles: Record<LinenSignal, string> = {
  fit: "핏",
  fabric: "소재",
  color: "색감",
  delivery: "배송",
  wrinkle: "구김",
  value: "가성비",
  shrink: "세탁",
  packaging: "포장",
};

// Each fine line is one sample review mentioning a topic. Reviews may mention several topics.
function ReviewFibres({ selected }: { selected?: LinenSignal }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const pulse = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    function draw() {
      if (!canvas || !context) return;
      const { width, height } = canvas.getBoundingClientRect();
      if (!width || !height) return;
      const scale = Math.min(devicePixelRatio, 2);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      context.setTransform(scale, 0, 0, scale, 0, 0);
      const rowHeight = height / topics.length;
      const colours = [
        "197,192,255",
        "161,145,255",
        "137,148,255",
        "121,164,251",
        "121,187,240",
        "153,205,231",
        "164,204,223",
        "183,206,228",
      ];
      topics.forEach((topic, i) => {
        const count = linenSignals[topic].count;
        const focus = selected === topic;
        const endY = (i + 0.5) * rowHeight;
        const y = height * (0.46 + i * 0.013);
        const widthOfBand = (count / largestTopic) * rowHeight * 0.55;
        context.strokeStyle =
          "rgba(" +
          (focus ? "220,212,255" : colours[i]) +
          "," +
          (focus ? 0.2 : selected ? 0.045 : 0.13) +
          ")";
        context.lineWidth = focus ? 0.87 : 0.63;
        const knotY = height * 0.47 + (i - 3.5) * rowHeight * 0.24;
        const approachY = height * 0.32;
        if (focus && pulse.current) {
          const path = `M 0 ${y} C ${width * 0.14} ${y - height * 0.13}, ${width * 0.3} ${approachY}, ${width * 0.47} ${knotY} S ${width * 0.76} ${endY}, ${width} ${endY}`;
          pulse.current.style.offsetPath = `path("${path}")`;
        }
        for (let n = 0; n < count; n++) {
          const spread = n / Math.max(1, count - 1) - 0.5;
          const twist = Math.sin(n * 2.399963 + i) * 0.5;
          const middle = knotY + spread * widthOfBand;
          const approach = approachY - spread * height * 0.33 + twist * 9;
          context.beginPath();
          context.moveTo(0, y + spread * height * 0.2);
          context.bezierCurveTo(
            width * 0.14,
            y - height * 0.13 + spread * height * 0.46,
            width * 0.3,
            approach,
            width * 0.47,
            middle,
          );
          context.bezierCurveTo(
            width * 0.64,
            2 * middle - approach,
            width * 0.76,
            endY + spread * widthOfBand - twist * 8,
            width,
            endY + spread * 0.8,
          );
          context.stroke();
        }
      });
    }
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    draw();
    return () => observer.disconnect();
  }, [selected]);
  return (
    <>
      <canvas ref={ref} className="fibre-drawing" aria-hidden="true" />
      {selected && (
        <span
          key={selected}
          ref={pulse}
          className="obs-pulse"
          aria-hidden="true"
        />
      )}
    </>
  );
}

export function OperatorConcept() {
  const [selected, setSelected] = useState<LinenSignal | undefined>(
    initialSignal,
  );
  const [mapOpen, setMapOpen] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);
  const reopen = useRef<HTMLButtonElement>(null);
  const [chatTopic, setChatTopic] = useState<LinenSignal>(selected ?? "fit");
  const [chatOpen, setChatOpen] = useState(true);
  const [crmOpen, setCrmOpen] = useState(false);
  const signal = selected ?? "fit";
  const evidence = linenSignals[signal];
  const chatEvidence = linenSignals[chatTopic];

  function choose(topic: LinenSignal) {
    setSelected(topic);
    setChatTopic(topic);
    setChatOpen(true);
    if (window.matchMedia("(max-width: 760px)").matches) {
      requestAnimationFrame(() => resultRef.current?.focus());
    }
  }

  return (
    <main id="story" className="observatory">
      <section className="obs-hero" aria-labelledby="operator-title">
        <div className="obs-intro">
          <div>
            <SampleLabel>Pavy 스마트 CRM</SampleLabel>
            <h1 id="operator-title">
              고객의 말에는
              <br />
              <em>패턴이 있습니다.</em>
            </h1>
          </div>
          <p>
            구매자는 Pavy 챗봇에 묻고, 운영자는 스마트 CRM에서 반복되는 리뷰와
            그 원문을 확인합니다.
          </p>
        </div>
        <div className="obs-instrument">
          <div className="obs-toolbar">
            <span>
              오후 스튜디오 <i aria-hidden="true">/</i> 샘플 리뷰
            </span>
            <button
              type="button"
              aria-pressed={mapOpen}
              onClick={() => setMapOpen(!mapOpen)}
            >
              {mapOpen ? "주제 분포 보기" : "제품 리뷰 지도 열기"}{" "}
              <ArrowUpRight size={15} aria-hidden="true" />
            </button>
          </div>
          {mapOpen ? (
            <div className="obs-native-map">
              <ReviewMapSample
                selected={selected}
                onSelect={(topic) => {
                  choose(topic);
                  requestAnimationFrame(() => resultRef.current?.focus());
                }}
              />
            </div>
          ) : (
            <div className="obs-field">
              <div className="obs-input">
                <span>분석 대상 리뷰</span>
                <strong>1,284</strong>
                <small>한 가닥 = 주제별 리뷰 1건</small>
              </div>
              <div className="obs-lens">
                <ReviewFibres selected={selected} />
              </div>
              <div
                className="obs-topics"
                role="group"
                aria-label="주제 선택 · 해당 주제를 언급한 샘플 리뷰 수"
              >
                {topics.map((topic) => (
                  <button
                    type="button"
                    key={topic}
                    aria-pressed={selected === topic}
                    aria-label={
                      linenSignals[topic].label +
                      ", 리뷰 " +
                      linenSignals[topic].count +
                      "건"
                    }
                    onClick={() => choose(topic)}
                  >
                    <i aria-hidden="true" />
                    <span className="topic-name">
                      {linenSignals[topic].label}
                    </span>
                    <span className="topic-short" aria-hidden="true">
                      {shortTitles[topic]}
                    </span>
                    <b>
                      {linenSignals[topic].count}
                      <small>건</small>
                    </b>
                    <ChevronRight size={13} aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        <div
          ref={resultRef}
          tabIndex={-1}
          aria-live="polite"
          aria-atomic="true"
          className="obs-evidence"
        >
          <div className="obs-evidence-label">
            <span>구매자 원문</span>
            {selected && (
              <small>
                #{evidence.reviewId} · {evidence.options}
              </small>
            )}
          </div>
          {selected ? (
            <div key={selected} className="obs-quote">
              <blockquote>“{evidence.quote}”</blockquote>
              <a className="trace-link" href="#consultation">
                이 리뷰로 상담하기 <ArrowRight size={15} aria-hidden="true" />
              </a>
            </div>
          ) : (
            <p>주제를 선택해 구매자가 남긴 문장을 열어 보세요.</p>
          )}
        </div>
      </section>

      <section
        id="consultation"
        className="obs-consult"
        aria-labelledby="consultation-title"
      >
        <div className="obs-consult-inner">
          <div className="obs-consult-copy">
            <SampleLabel>Pavy 챗봇 · 샘플 상담</SampleLabel>
            <h2 id="consultation-title">
              관찰에서
              <br />
              <em>답변으로.</em>
            </h2>
            <p>
              같은 리뷰가 구매 전 질문에 어떤 답을 주는지 실제 상담창에서
              확인하세요.
            </p>
            <div
              className="obs-source"
              aria-label="상담에 사용한 샘플 리뷰"
              aria-live="polite"
            >
              <span>
                인용된 리뷰 <i aria-hidden="true">/</i> {chatEvidence.options}
              </span>
              <q>{chatEvidence.quote}</q>
              <small>원문 #{chatEvidence.reviewId}</small>
            </div>
            <button
              type="button"
              className="view-link"
              onClick={() => setCrmOpen(true)}
              aria-haspopup="dialog"
            >
              스마트 CRM 개선 기록 보기{" "}
              <ArrowUpRight size={16} aria-hidden="true" />
            </button>
          </div>
          <div className="inline-consultation">
            {chatOpen ? (
              <SampleWidget
                key={signal}
                topic={signal}
                onTopicChange={setChatTopic}
                onClose={() => {
                  setChatOpen(false);
                  requestAnimationFrame(() =>
                    reopen.current?.focus({ preventScroll: true }),
                  );
                }}
              />
            ) : (
              <button
                ref={reopen}
                type="button"
                className="question-button"
                onClick={() => setChatOpen(true)}
              >
                <MessageCircle size={18} aria-hidden="true" />
                샘플 상담 다시 열기
              </button>
            )}
          </div>
        </div>
      </section>
      <footer className="obs-footer">
        <ViewLink signal={signal} />
      </footer>
      {crmOpen && (
        <Modal
          title="스마트 CRM 개선 기록 샘플"
          onClose={() => setCrmOpen(false)}
        >
          <div className="crm-bar">
            <SampleLabel>스마트 CRM · 샘플</SampleLabel>
            <button
              type="button"
              onClick={() => setCrmOpen(false)}
              aria-label="개선 기록 닫기"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>
          <ReviewCrmSample onClose={() => setCrmOpen(false)} />
        </Modal>
      )}
    </main>
  );
}
