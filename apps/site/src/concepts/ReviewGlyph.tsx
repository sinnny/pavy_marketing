import { ArrowDownRight } from "lucide-react";
import signals from "./linen-signals.json" with { type: "json" };
import type { SampleTopic } from "../components/concepts/sample-topics";

const records = Object.entries(signals);

// Each review occupies two lines of type across the same curved printing surface.
const strands = Array.from({ length: records.length * 2 }, (_, index) => {
  const t = index / (records.length * 2 - 1);
  const [topic, review] = records[Math.floor(index / 2)];
  const path = [
    `M${126 + 80 * t} ${164 + 6 * t}`,
    `C${132 + 85 * t} ${62 + 65 * t}, ${206 + 29 * t} ${33 + 77 * t}, 286 ${33 + 77 * t}`,
    `C${374 - 50 * t} ${33 + 77 * t}, ${432 - 73 * t} ${82 + 44 * t}, ${429 - 68 * t} 157`,
    `C${427 - 68 * t} ${217 - 30 * t}, ${385 - 61 * t} ${242 - 34 * t}, ${341 - 48 * t} ${271 - 41 * t}`,
    `C${306 - 41 * t} ${294 - 45 * t}, ${295 - 73 * t} ${305 - 33 * t}, ${290 - 70 * t} ${337 - 8 * t}`,
  ].join(" ");
  return { topic, review, path, id: `review-strand-${index}` };
});

export function ReviewGlyph({ topic }: { topic: SampleTopic }) {
  const record = signals[topic];
  return (
    <a
      href="#source"
      className="review-glyph"
      aria-label={`샘플 리뷰 ${record.reviewId} 원문 열기`}
    >
      <svg viewBox="0 0 600 490" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="strand-ink" x1="0" x2=".82" y1=".05" y2="1">
            <stop stopColor="#16192b" />
            <stop offset=".38" stopColor="#444581" />
            <stop offset=".76" stopColor="#6665bb" />
            <stop offset="1" stopColor="#333c7a" />
          </linearGradient>
          <radialGradient id="core-light" cx=".28" cy=".13" r=".98">
            <stop stopColor="#c6c4ff" />
            <stop offset=".42" stopColor="#9188e8" />
            <stop offset="1" stopColor="#5147a1" />
          </radialGradient>
          {strands.map((strand) => (
            <path key={strand.id} id={strand.id} d={strand.path} />
          ))}
        </defs>
        <g
          className="glyph-datum"
          fill="none"
          stroke="currentColor"
          strokeWidth=".7"
        >
          <path d="M30 45h15m-7.5-7.5v15M550 45h15m-7.5-7.5v15M30 445h15m-7.5-7.5v15M550 445h15m-7.5-7.5v15" />
          <path
            d="M54 245h39m417 0h35M300 15v19m0 394v14"
            strokeDasharray="2 4"
          />
        </g>
        <g transform="translate(25 7) skewX(-5)">
          <g className="glyph-volume">
            {strands.map((strand, index) => {
              const active = strand.topic === topic;
              return (
                <g
                  key={strand.id}
                  className={active ? "source-strand" : "other-strand"}
                >
                  <use
                    href={`#${strand.id}`}
                    fill="none"
                    stroke={active ? "#7879d6" : "#a5abc9"}
                    strokeWidth={active ? 1 : 0.45}
                  />
                  <text
                    dy="-1"
                    fontSize="5.1"
                    fontWeight={active ? 760 : 560}
                    letterSpacing=".5"
                    fill={active ? "#39349e" : "url(#strand-ink)"}
                  >
                    <textPath
                      href={`#${strand.id}`}
                      startOffset={`${index % 3}px`}
                    >
                      {`${strand.review.quote}  ·  ${strand.review.reviewId}  /  `.repeat(
                        8,
                      )}
                    </textPath>
                  </text>
                </g>
              );
            })}
          </g>
          <circle
            cx="251"
            cy="392"
            r="25"
            stroke="#716bbb"
            strokeWidth=".8"
            fill="none"
          />
          <circle cx="251" cy="392" r="19" fill="url(#core-light)" />
          <path
            d="M281 392h43l20 18h114"
            fill="none"
            stroke="#777392"
            strokeWidth="1"
          />
          <circle cx="458" cy="410" r="2.6" fill="#6254c1" />
        </g>
      </svg>
      <span className="glyph-line" aria-hidden="true">
        “{record.quote}”
      </span>
      <span className="glyph-record">
        <span className="record-key">#{record.reviewId}</span> 리뷰 원문 열기{" "}
        <ArrowDownRight size={15} aria-hidden="true" />
      </span>
    </a>
  );
}
