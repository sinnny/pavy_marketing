import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { ArrowUpRight, MessageCircle, X } from "lucide-react";
import { SampleWidget } from "../components/concepts/SampleWidget";
import { initialSignal } from "../components/concepts/sample-topics";
import { Modal, SampleLabel, ViewLink } from "./ConceptParts";
import { OperatorStory } from "./OperatorStory";
import { EvidenceReader } from "./EvidenceReader";
import { ReviewCrmSample, type LinenSignal } from "./ReviewMapSample";
import linenSignals from "./linen-signals.json" with { type: "json" };
import "./operator-observatory.css";

export function OperatorConcept() {
  const [signal, setSignal] = useState<LinenSignal>(
    () => initialSignal() ?? "fit",
  );
  const committed = useRef(signal);
  const [chatTopic, setChatTopic] = useState(signal);
  const [chatView, setChatView] = useState<"inline" | "popup" | "closed">(
    "inline",
  );
  const panel = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const returnView = useRef<"inline" | "closed">("inline");
  const [session, setSession] = useState(0);
  const [crmOpen, setCrmOpen] = useState(false);
  const reopen = useRef<HTMLButtonElement>(null);
  const chatEvidence = linenSignals[chatTopic];
  const choose = useCallback((next: LinenSignal) => {
    if (committed.current === next) return;
    committed.current = next;
    setSignal(next);
    setChatTopic(next);
    setSession((value) => value + 1);
    setChatView((view) => (view === "closed" ? "inline" : view));
  }, []);

  useLayoutEffect(() => {
    // Initial fragment navigation precedes React mounting the seven scene targets.
    const target = document.getElementById(location.hash.slice(1));
    if (target?.closest("#story")) target.scrollIntoView({ behavior: "instant" });
  }, []);

  function openPopup(button: HTMLButtonElement) {
    opener.current = button;
    returnView.current = chatView === "closed" ? "closed" : "inline";
    setChatView("popup");
  }

  function closeChat() {
    if (chatView === "popup") {
      setChatView(returnView.current);
    } else {
      opener.current = null;
      setChatView("closed");
    }
  }

  useLayoutEffect(() => {
    const dialog = panel.current!;
    if (chatView === "popup") {
      const previousOverflow = document.body.style.overflow;
      if (dialog.open) dialog.close();
      dialog.showModal();
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = previousOverflow;
        dialog.close();
      };
    }
    // Showing the same frame inline must not move focus away from the hero.
    dialog.open = chatView === "inline";
    const target = opener.current?.isConnected ? opener.current : null;
    if (target || chatView === "closed") {
      const trigger = target ?? reopen.current;
      opener.current = null;
      trigger?.focus({ preventScroll: true });
      // Firefox can clear the restored focus when the native modal leaves the top layer.
      let frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => {
          if (document.activeElement === document.body && trigger?.isConnected)
            trigger.focus({ preventScroll: true });
        });
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [chatView]);
  return (
    <main id="story" className="observatory">
      <EvidenceReader
        topic={signal}
        onCommit={choose}
        onConsult={(next, button) => {
          choose(next);
          if (button) openPopup(button);
          else setChatView("inline");
        }}
      >
        {(openMap, followReview) => (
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
                <dialog
                  ref={panel}
                  id="operator-chat"
                  className="operator-chat-window"
                  aria-label="오후 스튜디오 Pavy 챗봇 · 샘플 상담"
                  onCancel={(event) => {
                    event.preventDefault();
                    closeChat();
                  }}
                  onClick={(event) => {
                    if (
                      chatView === "popup" &&
                      event.target === event.currentTarget
                    )
                      closeChat();
                  }}
                >
                  <SampleWidget
                    key={session}
                    topic={signal}
                    quoteReview
                    onTopicChange={(next) => {
                      if (next === committed.current) return;
                      committed.current = next;
                      setChatTopic(next);
                      followReview(next);
                    }}
                    onClose={closeChat}
                  />
                </dialog>
                {chatView === "closed" && (
                  <button
                    ref={reopen}
                    type="button"
                    className="question-button chat-reopen"
                    aria-haspopup="dialog"
                    aria-controls="operator-chat"
                    onClick={(event) => openPopup(event.currentTarget)}
                  >
                    <MessageCircle size={18} aria-hidden="true" /> 샘플 상담
                    다시 열기
                  </button>
                )}
              </div>
              <nav className="obs-actions" aria-label="스마트 CRM 샘플">
                <button
                  type="button"
                  onClick={(event) => {
                    event.currentTarget.focus({ preventScroll: true });
                    openMap(chatTopic);
                  }}
                  aria-haspopup="dialog"
                >
                  제품 리뷰 지도 <ArrowUpRight size={15} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={(event) => {
                    event.currentTarget.focus({ preventScroll: true });
                    setCrmOpen(true);
                  }}
                  aria-haspopup="dialog"
                >
                  스마트 CRM 개선 기록 보기{" "}
                  <ArrowUpRight size={15} aria-hidden="true" />
                </button>
              </nav>
            </div>
          </section>
        )}
      </EvidenceReader>
      <OperatorStory topic={chatTopic} onOpenCrm={() => setCrmOpen(true)} />
      <footer className="obs-footer">
        <ViewLink signal={chatTopic} />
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
