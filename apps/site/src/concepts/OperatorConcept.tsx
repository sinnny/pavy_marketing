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
      >
        {(openMap) => (
          <section
            id="consultation"
            tabIndex={0}
            onFocus={(event) => {
              const section = event.currentTarget;
              if (
                event.target === section &&
                section.matches(":focus-visible") &&
                section.getBoundingClientRect().top > 10
              ) {
                section.scrollIntoView({ behavior: "instant", block: "start" });
              }
            }}
            className="obs-consult"
            onKeyDown={(event) => {
              if (
                event.target !== event.currentTarget ||
                event.key !== "Tab" ||
                !event.shiftKey
              )
                return;
              const link = document.getElementById("review-to-answer");
              if (!link?.closest("[inert]")) return;
              event.preventDefault();
              window.scrollTo({ top: 0, behavior: "instant" });
              requestAnimationFrame(() =>
                requestAnimationFrame(() =>
                  link.focus({ preventScroll: true }),
                ),
              );
            }}
            aria-labelledby="consultation-title"
          >
            <div className="obs-consult-inner">
              <div className="obs-consult-copy">
                <span className="obs-caption">운영자 · 스마트 CRM</span>
                <h2 id="consultation-title">{chatEvidence.label}</h2>
                <p className="obs-tally">
                  <strong>{chatEvidence.count.toLocaleString("ko-KR")}</strong>
                  건의 후기
                </p>
                <p className="obs-source">
                  오후 스튜디오 · 샘플 리뷰 1,284건 중
                </p>
                <small className="obs-reference">
                  원문 #{chatEvidence.reviewId} <i /> {chatEvidence.options}
                </small>
              </div>
              <div className="inline-consultation">
                {chatOpen ? (
                  <SampleWidget
                    key={signal + session}
                    topic={signal}
                    quoteReview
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
              <nav className="obs-actions" aria-label="스마트 CRM 샘플">
                <button
                  type="button"
                  onClick={() => openMap(chatTopic)}
                  aria-haspopup="dialog"
                >
                  제품 리뷰 지도 <ArrowUpRight size={15} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setCrmOpen(true)}
                  aria-haspopup="dialog"
                >
                  스마트 CRM 개선 기록 보기{" "}
                  <ArrowUpRight size={15} aria-hidden="true" />
                </button>
              </nav>
            </div>
          </section>
        )}
      </ArchiveReader>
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
