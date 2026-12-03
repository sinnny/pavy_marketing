import { useCallback, useRef, useState } from "react";
import { ArrowUpRight, MessageCircle, X } from "lucide-react";
import { SampleWidget } from "../components/concepts/SampleWidget";
import { initialSignal } from "../components/concepts/sample-topics";
import { Modal, SampleLabel, ViewLink } from "./ConceptParts";
import { ArchiveReader } from "./ArchiveReader";
import { ReviewCrmSample, type LinenSignal } from "./ReviewMapSample";
import linenSignals from "./linen-signals.json" with { type: "json" };
import "./operator-observatory.css";

export function OperatorConcept() {
  const [signal, setSignal] = useState<LinenSignal>(
    () => initialSignal() ?? "fit",
  );
  const committed = useRef(signal);
  const [chatTopic, setChatTopic] = useState(signal);
  const [chatOpen, setChatOpen] = useState(true);
  const [session, setSession] = useState(0);
  const [crmOpen, setCrmOpen] = useState(false);
  const reopen = useRef<HTMLButtonElement>(null);
  const chatEvidence = linenSignals[chatTopic];
  const choose = useCallback((next: LinenSignal) => {
    if (committed.current === next) return;
    committed.current = next;
    setSignal(next);
    setChatTopic(next);
    setChatOpen(true);
  }, []);
  return (
    <main id="story" className="observatory">
      <ArchiveReader
        topic={signal}
        onCommit={choose}
        onConsult={(next) => {
          setChatOpen(true);
          if (chatTopic !== next) {
            setChatTopic(next);
            setSession((value) => value + 1);
          }
        }}
      />
      <section
        id="consultation"
        className="obs-consult"
        aria-labelledby="consultation-title"
      >
        <div className="obs-consult-inner">
          <div className="obs-consult-copy">
            <SampleLabel>Pavy 챗봇 · 샘플 상담</SampleLabel>
            <h2 id="consultation-title">
              리뷰 한 줄이
              <br /> <em>답변이 되는 순간.</em>
            </h2>
            <p>
              방금 읽은 구매자의 말이 다음 고객의 질문에 어떻게 쓰이는지 Pavy
              챗봇에서 확인하세요.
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
                key={signal + session}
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
