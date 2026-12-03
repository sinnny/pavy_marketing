import { useRef, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ChevronDown,
  MessageCircle,
  Quote,
} from "lucide-react";
import { SampleWidget } from "../components/concepts/SampleWidget";
import { SampleLabel, ViewLink } from "./ConceptParts";
import { initialSignal } from "../components/concepts/sample-topics";
import type { SampleTopic } from "../components/concepts/sample-topics";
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
      if (window.matchMedia("(max-width: 850px)").matches) {
        panel.current?.scrollIntoView({ block: "center" });
      }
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
      <div className="buyer-opening">
        <section className="buyer-hero" aria-labelledby="buyer-title">
          <picture className="campaign-shot">
            <source
              media="(max-width: 650px)"
              srcSet="/concepts/linen-campaign-mobile.webp"
            />
            <img
              src="/concepts/linen-campaign.webp"
              alt="라벤더색 배경에서 아이보리 린넨 오버핏 셔츠를 입은 모델"
              fetchPriority="high"
            />
          </picture>
          <div className="buyer-type">
            <SampleLabel>샘플 스토어 · 오후 스튜디오</SampleLabel>
            <h1 id="buyer-title">
              {opening === "fit" ? (
                <>
                  평소 사이즈로
                  <br />
                  <em>사도 될까요?</em>
                </>
              ) : (
                signals[opening].question
              )}
            </h1>
            <p>
              구매자는 Pavy 챗봇에 묻고,
              <br className="desktop-break" /> 운영자는 스마트 CRM에서 고객의
              궁금증을 확인합니다.
            </p>
            <button
              ref={opener}
              type="button"
              className="question-button"
              onClick={openConsultation}
              aria-haspopup="dialog"
              aria-expanded={consulting}
            >
              <MessageCircle size={18} aria-hidden="true" />
              <span>Pavy 챗봇에 물어보기</span>
              <ArrowRight size={17} aria-hidden="true" />
            </button>
          </div>
          <div className="product-caption">
            <span className="caption-line" aria-hidden="true" />
            <span>
              <b lang="en">OFU STUDIO</b>
              <span>린넨 오버핏 셔츠</span>
            </span>
          </div>
          <a className="scene-scroll" href="#source">
            답변의 근거 <ArrowDown size={16} aria-hidden="true" />
          </a>
        </section>
        {consulting && (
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
            <button type="button" className="read-source" onClick={showSource}>
              샘플 리뷰 원문 보기 <ArrowDown size={16} aria-hidden="true" />
            </button>
          </dialog>
        )}
      </div>
      <section
        id="source"
        className="source-scene"
        aria-labelledby="source-title"
      >
        <figure className="fabric-plate">
          <img
            src="/concepts/linen-detail.webp"
            alt="린넨 셔츠 칼라와 단추의 직조 디테일"
            loading="lazy"
          />
          <figcaption>
            <span lang="en">OFU STUDIO</span>린넨 오버핏 셔츠
          </figcaption>
        </figure>
        <div className="source-text">
          <SampleLabel>구매자 리뷰 · 샘플</SampleLabel>
          <h2 id="source-title" tabIndex={-1} ref={sourceHeading}>
            답변의 출처는
            <br />
            먼저 입어 본 사람.
          </h2>
          <p>
            챗봇 답변의 근거가 된 구매자의 표현과 선택한 옵션을 대조해 보세요.
          </p>
          <blockquote>
            <Quote size={24} aria-hidden="true" />
            <span>{evidence.quote}</span>
          </blockquote>
          <details className="source-options" key={topic}>
            <summary>
              구매 옵션 확인 <ChevronDown size={17} aria-hidden="true" />
            </summary>
            <dl>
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
      </section>
    </main>
  );
}
