import { useRef, useState } from "react";
import {
  ArrowDownRight,
  ArrowRight,
  ChevronRight,
  MessageCircle,
  X,
} from "lucide-react";
import { SampleWidget } from "../components/concepts/SampleWidget";
import { initialSignal } from "../components/concepts/sample-topics";
import { Modal, SampleLabel, ViewLink } from "./ConceptParts";
import { ReviewCrmSample, ReviewMapSample } from "./ReviewMapSample";
import linenSignals from "./linen-signals.json" with { type: "json" };
import type { LinenSignal } from "./ReviewMapSample";

const suggested: LinenSignal[] = ["fit", "color", "fabric"];

export function OperatorConcept() {
  const [selected, setSelected] = useState<LinenSignal | undefined>(
    initialSignal,
  );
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
  }

  return (
    <main id="story" className="operator-story">
      <section className="signal-scene" aria-labelledby="operator-title">
        <div className="signal-intro">
          <SampleLabel>Pavy 스마트 CRM · 샘플 데이터</SampleLabel>
          <h1 id="operator-title">
            리뷰 속에 모인 <em>같은 목소리.</em>
          </h1>
          <p>
            운영자는 스마트 CRM에서 반복되는 리뷰를 찾고, 구매자는 Pavy 챗봇에
            궁금한 점을 묻습니다.
          </p>
        </div>
        <div className="signal-workbench">
          <div className="map-plate">
            <div className="plate-caption">
              <span>오후 스튜디오</span>
              <span>린넨 오버핏 셔츠</span>
            </div>
            <ReviewMapSample
              selected={selected}
              onSelect={(topic) => {
                choose(topic);
                if (window.matchMedia("(max-width: 650px)").matches) {
                  requestAnimationFrame(() => resultRef.current?.focus());
                }
              }}
            />
          </div>
          <div className="signal-index">
            <div className="signal-index-heading">
              <span>리뷰 신호 선택</span>
              <ArrowDownRight aria-hidden="true" size={19} />
            </div>
            <div className="signal-buttons" aria-label="리뷰 신호">
              {suggested.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  aria-pressed={selected === topic}
                  onClick={() => choose(topic)}
                >
                  <span className="signal-dot" aria-hidden="true" />
                  <span>{linenSignals[topic].label}</span>
                  <span className="signal-count">
                    {linenSignals[topic].count}건
                  </span>
                  <ChevronRight size={16} aria-hidden="true" />
                </button>
              ))}
            </div>
            <div
              ref={resultRef}
              tabIndex={-1}
              aria-label="선택한 리뷰"
              aria-live="polite"
              aria-atomic="true"
              className="signal-result"
            >
              {selected ? (
                <div key={selected} className="quote-reveal">
                  <span className="small-label">
                    샘플 리뷰 원문 · {evidence.options}
                  </span>
                  <blockquote>“{evidence.quote}”</blockquote>
                  <a href="#consultation" className="trace-link">
                    이 리뷰로 상담하기{" "}
                    <ArrowRight size={16} aria-hidden="true" />
                  </a>
                </div>
              ) : (
                <p className="signal-hint">
                  신호를 고르면 그 주제를 말한 구매자의 원문이 열립니다.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>
      <section
        id="consultation"
        className="consultation-scene"
        aria-labelledby="consultation-title"
      >
        <div className="consultation-intro">
          <SampleLabel>Pavy 챗봇 · 샘플 상담</SampleLabel>
          <h2 id="consultation-title">
            리뷰 한 줄이
            <br />
            다음 고객의 답으로.
          </h2>
          <p>
            선택한 리뷰를 바탕으로 오후 스튜디오의 챗봇이 구매 전 질문에 답하는
            모습을 살펴보세요.
          </p>
          <div
            className="consult-source"
            aria-label="상담에 사용한 샘플 리뷰"
            aria-live="polite"
          >
            <img src="/concepts/linen-detail.webp" alt="" loading="lazy" />
            <div>
              <span className="small-label">
                {chatEvidence.label} · {chatEvidence.options}
              </span>
              <q>{chatEvidence.quote}</q>
            </div>
          </div>
          <button
            type="button"
            className="view-link"
            onClick={() => setCrmOpen(true)}
            aria-haspopup="dialog"
          >
            스마트 CRM 개선 기록 보기{" "}
            <ArrowRight size={16} aria-hidden="true" />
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
      </section>
      <footer className="operator-footer">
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
