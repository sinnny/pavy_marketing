import { useRef, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ChevronDown,
  CornerDownLeft,
} from "lucide-react";
import { SampleWidget } from "../components/concepts/SampleWidget";
import { SampleLabel, ViewLink } from "./ConceptParts";
import { initialSignal } from "../components/concepts/sample-topics";
import type { SampleTopic } from "../components/concepts/sample-topics";
import "./buyer.css";
import { ReviewGlyph } from "./ReviewGlyph";
import signals from "./linen-signals.json" with { type: "json" };

export function BuyerConcept() {
  const [opening] = useState<SampleTopic>(() => initialSignal() ?? "fit");
  const [topic, setTopic] = useState<SampleTopic>(opening);
  const [consulting, setConsulting] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDialogElement>(null);
  const sourceHeading = useRef<HTMLHeadingElement>(null);
  const evidence = signals[topic];

  function openConsultation() {
    setConsulting(true);
    requestAnimationFrame(() => {
      panel.current?.focus({ preventScroll: true });
      const compact = window.matchMedia("(max-width: 800px)").matches;
      panel.current?.scrollIntoView({ block: compact ? "center" : "nearest" });
    });
  }

  function closeConsultation() {
    setConsulting(false);
    opener.current?.focus();
  }

  function showSource() {
    setConsulting(false);
    requestAnimationFrame(() => {
      sourceHeading.current?.focus({ preventScroll: true });
      document.getElementById("source")?.scrollIntoView();
    });
  }

  return (
    <main id="story" className="buyer-story">
      <section className="query-lab" aria-labelledby="buyer-title">
        <div className="query-layout">
          <div className="buyer-type">
            <SampleLabel>오후 스튜디오 · 샘플 체험</SampleLabel>
            <h1 id="buyer-title">
              질문을 열면,
              <br />
              <em>근거가 보입니다.</em>
            </h1>
            <p>
              구매자는 Pavy 챗봇에 묻고, 운영자는 스마트 CRM에서 고객이 자주
              궁금해하는 점을 찾습니다.
            </p>
            <div className="ask-line">
              <span className="query-label">챗봇에 질문 보내기</span>
              <button
                type="button"
                ref={opener}
                className="question-button"
                onClick={openConsultation}
                aria-haspopup="dialog"
                aria-expanded={consulting}
              >
                {signals[opening].question}
                <CornerDownLeft size={19} aria-hidden="true" />
              </button>
            </div>
          </div>
          <div className="query-stage">
            {consulting ? (
              <dialog
                open
                ref={panel}
                aria-label="오후 스튜디오 샘플 상담"
                className="buyer-consult"
                tabIndex={-1}
                onKeyDown={(event) => {
                  if (event.key === "Escape") closeConsultation();
                }}
              >
                <div className="widget-slot">
                  <SampleWidget
                    topic={opening}
                    onClose={closeConsultation}
                    onTopicChange={setTopic}
                  />
                </div>
                <button
                  type="button"
                  className="read-source"
                  onClick={showSource}
                >
                  샘플 리뷰 원문 보기 <ArrowDown size={16} aria-hidden="true" />
                </button>
              </dialog>
            ) : (
              <ReviewGlyph topic={topic} />
            )}
          </div>
        </div>
        <div className="query-footer">
          <span>
            Pavy 챗봇 <ArrowRight size={13} aria-hidden="true" /> 스마트 CRM
          </span>
          <a href="#source">
            답변의 근거 <ArrowDown size={15} aria-hidden="true" />
          </a>
        </div>
      </section>
      <section
        id="source"
        className="source-scene"
        aria-labelledby="source-title"
      >
        <div className="source-text">
          <div className="source-intro">
            <SampleLabel>스마트 CRM · 샘플 리뷰</SampleLabel>
            <h2 id="source-title" tabIndex={-1} ref={sourceHeading}>
              한 문장의 출처.
            </h2>
            <p>챗봇이 참고한 리뷰를 구매자가 고른 옵션과 함께 읽어 보세요.</p>
          </div>
          <div className="evidence-page">
            <div className="evidence-index">
              <span>구매자 원문</span>
              <span className="record-key">#{evidence.reviewId}</span>
            </div>
            <blockquote key={topic}>“{evidence.quote}”</blockquote>
            <details className="source-options" key={evidence.reviewId}>
              <summary>
                구매 옵션 확인 <ChevronDown size={17} aria-hidden="true" />
              </summary>
              <dl>
                <div>
                  <dt>상품</dt>
                  <dd>린넨 오버핏 셔츠</dd>
                </div>
                <div>
                  <dt>구매 옵션</dt>
                  <dd>{evidence.options}</dd>
                </div>
                {evidence.profile && (
                  <div>
                    <dt>구매자 정보</dt>
                    <dd>{evidence.profile}</dd>
                  </div>
                )}
                <div>
                  <dt>샘플 리뷰 번호</dt>
                  <dd>{evidence.reviewId}</dd>
                </div>
              </dl>
            </details>
            <ViewLink operator signal={topic} />
          </div>
        </div>
      </section>
    </main>
  );
}
