import { useEffect, useState } from "react";
import { ReviewMap } from "@/pages/review-insights/intelligence/globe/review-map.js";
import { mapThemesOf } from "@/pages/review-insights/intelligence/console-model.js";
import { buildLedger } from "@/pages/review-insights/intelligence/ledger.js";
import {
  mockReviewDetail,
  mockReviewEvidence,
  mockReviewIntelligence,
} from "@/mocks/data/review-intelligence/catalog.js";
import signals from "../../src/concepts/linen-signals.json";

const productId = "kb-101";
const intelligence = mockReviewIntelligence(productId);
const themes = mapThemesOf(
  buildLedger(intelligence, mockReviewDetail(productId)),
);
const signalByGroup = new Map(
  Object.entries(signals).map(([key, signal]) => [signal.groupId, key]),
);

export function MapSample() {
  const [selected, setSelected] = useState(null);
  const [legend, setLegend] = useState(false);

  useEffect(() => {
    function select(event) {
      if (event.origin !== location.origin || event.source !== parent) return;
      if (
        event.data?.type === "pavy-sample-select" &&
        Object.hasOwn(signals, event.data.signal)
      ) {
        setSelected(event.data.signal);
      }
    }
    window.addEventListener("message", select);
    parent.postMessage({ type: "pavy-sample-ready" }, location.origin);
    return () => window.removeEventListener("message", select);
  }, []);

  function reveal(groupId) {
    const signal = signalByGroup.get(groupId);
    if (!signal) return;
    setSelected(signal);
    parent.postMessage({ type: "pavy-sample-pick", signal }, location.origin);
  }

  return (
    <div className="ri-console map-sample" data-legend={legend}>
      <ReviewMap
        intelligence={intelligence}
        themes={themes}
        selectedGroupId={signals[selected]?.groupId}
        previewGroupId={null}
        onRevealGroup={reveal}
        loadEvidence={async (id) => mockReviewEvidence(productId, id)}
      />
      <button
        className="legend-toggle"
        aria-expanded={legend}
        onClick={() => setLegend(!legend)}
      >
        주제 목록 {legend ? "접기" : "보기"}{" "}
        <span aria-hidden="true">{legend ? "−" : "+"}</span>
      </button>
    </div>
  );
}
