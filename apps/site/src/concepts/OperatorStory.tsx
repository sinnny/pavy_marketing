import { useRef, useState, type CSSProperties } from "react";
import { ArrowDownRight, ArrowUpRight, Check, Plus } from "lucide-react";
import { SampleWidget } from "../components/concepts/SampleWidget";
import {
  ReviewMapSample,
  ReviewSourceSample,
  type LinenSignal,
} from "./ReviewMapSample";
import signals from "./linen-signals.json" with { type: "json" };
import monthly from "./linen-monthly.json" with { type: "json" };
import "./operator-story.css";

const improvements = {
  color: {
    label: "색감",
    field: "상세페이지 사진",
    edit: "베이지를 자연광에서도 촬영하고, 두 사진 옆에 조명 조건을 적어주세요.",
  },
  fit: {
    label: "핏",
    field: "사이즈 안내",
    edit: "가슴 단면과 어깨너비를 사이즈별로 싣고, 모델의 착용 사이즈를 사진 아래에 적어주세요.",
  },
  shrink: {
    label: "세탁",
    field: "구매 전 상담",
    edit: "세탁 후 기장을 묻는 구매자에게 제품의 세탁 표시와 수축을 언급한 후기를 함께 안내하세요.",
  },
} as const;
const themes = [
  { label: "인디고", color: "#4F46E5" },
  { label: "청록", color: "#0F766E" },
  { label: "자두", color: "#9D3769" },
];
const largestMonth = Math.max(
  ...Object.values(monthly)
    .flat()
    .map((point) => point.count),
);

function SourceScene({ topic }: { topic: LinenSignal }) {
  const [expanded, setExpanded] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const source = signals[topic];
  return (
    <section
      id="review-source"
      className="story-source"
      aria-labelledby="story-source-title"
    >
      <div className="story-wrap story-source-grid">
        <header className="story-heading">
          <span className="story-label">구매 후기 원문</span>
          <h2 id="story-source-title">
            그 말을 남긴 분은
            <br />
            어떤 옵션을 샀을까요?
          </h2>
          <p>방금 상담에 인용된 후기에서 구매 옵션과 원문을 함께 확인하세요.</p>
        </header>
        <div className="story-transcript">
          <p className="story-source-id">
            오후 스튜디오 <span>#{source.reviewId}</span>
          </p>
          <blockquote>{source.quote}</blockquote>
          <button
            ref={toggle}
            type="button"
            className="story-rule-button"
            aria-expanded={expanded}
            aria-controls="story-original"
            onClick={() => setExpanded(!expanded)}
          >
            <span>
              {expanded ? "구매 옵션과 원문 접기" : "구매 옵션과 원문 펼치기"}
            </span>
            <Plus aria-hidden="true" size={18} />
          </button>
          {expanded && (
            <div id="story-original" className="story-embedded">
              <ReviewSourceSample
                selected={topic}
                onClose={() => {
                  setExpanded(false);
                  toggle.current?.focus({ preventScroll: true });
                }}
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function MapScene({
  topic,
  onSelect,
}: {
  topic: LinenSignal;
  onSelect: (topic: LinenSignal) => void;
}) {
  const commonTopics = { color: "색감", fabric: "소재", fit: "핏" };
  const topics = Object.hasOwn(commonTopics, topic)
    ? commonTopics
    : { ...commonTopics, [topic]: signals[topic].label };
  const trend = monthly[topic];
  const source = signals[topic];
  return (
    <section
      id="review-map"
      className="story-map"
      aria-labelledby="story-map-title"
    >
      <div className="story-wrap">
        <header className="story-heading">
          <span className="story-label">스마트 CRM · 리뷰 지도</span>
          <h2 id="story-map-title">
            다른 구매자들도
            <br />
            같은 이야기를 할까요?
          </h2>
          <p>
            주제를 바꾸면 그 말을 남긴 구매자의 후기와 월별 언급 수가 함께
            바뀝니다.
          </p>
        </header>
        <div className="story-map-instrument">
          <div>
            <div
              role="group"
              aria-label="언급 추이를 볼 주제"
              className="story-topics"
            >
              {Object.entries(topics).map(([key, label]) => (
                <button
                  type="button"
                  key={key}
                  aria-pressed={topic === key}
                  onClick={() => onSelect(key as LinenSignal)}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="story-count" aria-live="polite">
              <small>전체 분석 기간</small>
              <strong>{source.count}</strong>
              <span>건</span>
              <p>{source.label}</p>
            </div>
            <blockquote className="map-quote">“{source.quote}”</blockquote>
            <figure className="story-months">
              <figcaption>
                최근 6개월 언급 수{" "}
                <span>
                  {trend[0].month.replace("-", ".")} —{" "}
                  {trend[trend.length - 1].month.replace("-", ".")}
                </span>
              </figcaption>
              <ol>
                {trend.map(({ month, count }) => (
                  <li key={month}>
                    <div className="story-month-scale">
                      <i style={{ height: (100 * count) / largestMonth + "%" }}>
                        <span>{count}건</span>
                      </i>
                    </div>
                    <time dateTime={month}>{Number(month.slice(-2))}월</time>
                  </li>
                ))}
              </ol>
            </figure>
          </div>
          <div className="story-map-product">
            <ReviewMapSample inline selected={topic} onSelect={onSelect} />
          </div>
        </div>
        <small className="story-note">
          오후 스튜디오 · 전체 샘플 후기 1,284건 · 한 후기에서 여러 주제를
          언급할 수 있습니다.
        </small>
      </div>
    </section>
  );
}

function ImprovementScene({
  initialTopic,
  onOpenCrm,
}: {
  initialTopic: LinenSignal;
  onOpenCrm: () => void;
}) {
  const [topic, setTopic] = useState<keyof typeof improvements>(
    initialTopic === "fit" || initialTopic === "shrink"
      ? initialTopic
      : "color",
  );
  const example = improvements[topic];
  return (
    <section
      id="improvements"
      className="story-improve"
      aria-labelledby="story-improve-title"
    >
      <div className="story-wrap">
        <header className="story-heading">
          <span className="story-label">스마트 CRM · 개선안 미리보기</span>
          <h2 id="story-improve-title">
            다음 고객에게는
            <br />
            무엇을 먼저 알려줄까요?
          </h2>
          <p>
            반복해서 언급된 주제에서 구매 전 질문을 골라, 상품 설명이나 상담
            안내를 어떻게 보완할지 살펴보세요.
          </p>
        </header>
        <div className="story-editor">
          <div
            role="group"
            aria-label="개선안을 볼 예시 질문"
            className="story-prompts"
          >
            {(Object.keys(improvements) as (keyof typeof improvements)[]).map(
              (key) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={topic === key}
                  onClick={() => setTopic(key)}
                >
                  <span>{signals[key].question}</span>
                  <ArrowDownRight aria-hidden="true" size={18} />
                </button>
              ),
            )}
          </div>
          <div className="story-edit" aria-live="polite">
            <span className="story-label">{example.field} · 편집 예시</span>
            <p>{example.edit}</p>
            <small>
              관련 근거 · {example.label}를 언급한 샘플 후기{" "}
              {signals[topic].count}건
            </small>
          </div>
        </div>
        <button
          type="button"
          className="story-inline-link"
          aria-haspopup="dialog"
          onClick={(event) => {
            event.currentTarget.focus({ preventScroll: true });
            onOpenCrm();
          }}
        >
          스마트 CRM에서 개선 기록 열기{" "}
          <ArrowUpRight aria-hidden="true" size={17} />
        </button>
      </div>
    </section>
  );
}

function AppearanceScene({ topic }: { topic: LinenSignal }) {
  const [name, setName] = useState("오후 스튜디오");
  const [theme, setTheme] = useState(themes[0]);
  const [open, setOpen] = useState(true);
  const reopen = useRef<HTMLButtonElement>(null);
  return (
    <section
      id="appearance"
      className="story-appearance"
      aria-labelledby="story-appearance-title"
      style={{ "--preview-color": theme.color } as CSSProperties}
    >
      <div className="story-wrap story-appearance-grid">
        <div>
          <header className="story-heading">
            <span className="story-label">Pavy 챗봇 · 브랜드 설정</span>
            <h2 id="story-appearance-title">
              우리 스토어의
              <br />
              색을 입혀보세요.
            </h2>
            <p>
              이름과 테마 색을 바꾸면 구매자가 만날 상담창에 바로 적용됩니다.
            </p>
          </header>
          <div className="story-brand-controls">
            <label htmlFor="preview-shop">상담창 이름</label>
            <input
              id="preview-shop"
              type="text"
              maxLength={32}
              value={name}
              placeholder="오후 스튜디오"
              onChange={(event) => setName(event.target.value)}
            />
            <fieldset>
              <legend>테마 색</legend>
              <div>
                {themes.map((item) => (
                  <button
                    key={item.color}
                    type="button"
                    aria-pressed={item.color === theme.color}
                    onClick={() => setTheme(item)}
                  >
                    <i style={{ background: item.color }}>
                      {item.color === theme.color && (
                        <Check aria-hidden="true" size={15} />
                      )}
                    </i>
                    {item.label}
                  </button>
                ))}
              </div>
            </fieldset>
          </div>
        </div>
        <div className="story-phone">
          {open ? (
            <SampleWidget
              topic={topic}
              appearance={{ name, color: theme.color }}
              onClose={() => {
                setOpen(false);
                requestAnimationFrame(() =>
                  reopen.current?.focus({ preventScroll: true }),
                );
              }}
            />
          ) : (
            <button
              type="button"
              ref={reopen}
              className="story-reopen"
              onClick={() => setOpen(true)}
            >
              샘플 상담창 다시 열기{" "}
              <ArrowUpRight aria-hidden="true" size={17} />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

function AnalysisScenes({
  citation,
  onOpenCrm,
}: {
  citation: LinenSignal;
  onOpenCrm: () => void;
}) {
  const [mapTopic, setMapTopic] = useState(citation);
  return (
    <>
      <MapScene topic={mapTopic} onSelect={setMapTopic} />
      <ImprovementScene
        key={mapTopic}
        initialTopic={mapTopic}
        onOpenCrm={onOpenCrm}
      />
    </>
  );
}

export function OperatorStory({
  topic,
  onOpenCrm,
}: {
  topic: LinenSignal;
  onOpenCrm: () => void;
}) {
  return (
    <div className="operator-story">
      <SourceScene topic={topic} />
      <AnalysisScenes key={topic} citation={topic} onOpenCrm={onOpenCrm} />
      <AppearanceScene topic={topic} />
      <section
        id="install"
        className="story-install"
        aria-labelledby="story-install-title"
      >
        <div className="story-wrap">
          <header className="story-heading">
            <span className="story-label">스토어 연결</span>
            <h2 id="story-install-title">
              우리 스토어에서
              <br />첫 질문을 받아보세요.
            </h2>
            <p>
              관리자에서 스토어 전용 설치 코드를 발급받아 상담을 시작하세요.
            </p>
          </header>
          <details className="story-guide">
            <summary>
              설치 가이드 <span className="guide-closed">열기</span>
              <span className="guide-open">접기</span>
              <Plus aria-hidden="true" size={18} />
            </summary>
            <ol>
              <li>
                <strong>도메인 확인</strong>
                <span>
                  Pavy 관리자에서 위젯을 표시할 스토어의 도메인을 등록하고 인증
                  상태를 확인하세요.
                </span>
              </li>
              <li>
                <strong>설치 코드 복사</strong>
                <span>
                  해당 스토어의 설치 가이드에서 공개 키를 선택하고, SDK 주소와
                  이 키가 포함된 코드를 복사하세요.
                </span>
              </li>
              <li>
                <strong>상담창 확인</strong>
                <span>
                  스토어의 공통 HTML에 코드를 추가한 뒤 상품 페이지에서 상담창을
                  열고 질문을 보내세요.
                </span>
              </li>
            </ol>
            {import.meta.env.VITE_ADMIN_SIGNUP_URL && (
              <a href={import.meta.env.VITE_ADMIN_SIGNUP_URL}>
                Pavy 관리자 시작하기{" "}
                <ArrowUpRight aria-hidden="true" size={17} />
              </a>
            )}
          </details>
          <small className="story-note">
            오후 스튜디오는 가상의 스토어입니다. 후기와 상담은 제품 샘플로
            구성했습니다.
          </small>
        </div>
      </section>
    </div>
  );
}
