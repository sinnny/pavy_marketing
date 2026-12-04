import { useEffect, useRef, useState } from "react";
import signals from "./linen-signals.json" with { type: "json" };

export type LinenSignal = keyof typeof signals;

interface MapSampleProps {
  inline?: boolean;
  selected?: LinenSignal | null;
  onSelect: (signal: LinenSignal) => void;
  onClose?: () => void;
}

function ProductFrame({
  panel,
  inline,
  selected,
  onSelect,
  onClose,
}: Partial<MapSampleProps> & { panel: "map" | "crm" | "source" }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(panel === "map" ? 390 : 66);

  useEffect(() => {
    const target = frame.current?.contentWindow;
    if (!target) return;
    const syncSelection = () => {
      if (panel === "map" && selected)
        target.postMessage(
          { type: "pavy-sample-select", signal: selected },
          location.origin,
        );
    };
    syncSelection();
    function receive(event: MessageEvent) {
      if (event.origin !== location.origin || event.source !== target) return;
      const message = event.data;
      if (message?.type === "pavy-sample/close") onClose?.();
      if (message?.type === "pavy-sample-ready") syncSelection();
      if (
        message?.type === "pavy-sample-height" &&
        Number.isFinite(message.height) &&
        message.height > 0
      ) {
        setHeight(Math.min(message.height, 4000));
      }
      if (
        message?.type === "pavy-sample-pick" &&
        typeof message.signal === "string" &&
        Object.hasOwn(signals, message.signal)
      ) {
        onSelect?.(message.signal as LinenSignal);
      }
    }
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [panel, selected, onSelect, onClose]);

  const titles = {
    map: "Pavy 스마트 CRM 리뷰 지도 샘플",
    crm: "Pavy 스마트 CRM 개선 기록 샘플",
    source: "Pavy 스마트 CRM 구매 후기 원문 샘플",
  };
  const query = panel === "source" && selected ? "?signal=" + selected : "";
  return (
    <iframe
      ref={frame}
      title={inline ? "스마트 CRM · 주제별 구매 후기 분포" : titles[panel]}
      src={`/samples/reviews/${panel}.html${query}`}
      loading={inline || panel === "crm" ? "lazy" : "eager"}
      style={{ display: "block", width: "100%", height, border: 0 }}
    />
  );
}

export function ReviewMapSample(props: MapSampleProps) {
  return <ProductFrame panel="map" {...props} />;
}

export function ReviewCrmSample({ onClose }: { onClose: () => void }) {
  return <ProductFrame panel="crm" onClose={onClose} />;
}

export function ReviewSourceSample({
  selected,
  onClose,
}: {
  selected: LinenSignal;
  onClose: () => void;
}) {
  return <ProductFrame panel="source" selected={selected} onClose={onClose} />;
}
