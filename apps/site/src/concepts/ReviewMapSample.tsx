import { useEffect, useRef, useState } from "react";
import signals from "./linen-signals.json" with { type: "json" };

export type LinenSignal = keyof typeof signals;

interface MapSampleProps {
  selected?: LinenSignal | null;
  onSelect: (signal: LinenSignal) => void;
  onClose?: () => void;
}

function ProductFrame({
  panel,
  selected,
  onSelect,
  onClose,
}: Partial<MapSampleProps> & { panel: "map" | "crm"; onClose?: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(panel === "map" ? 390 : 66);

  useEffect(() => {
    const target = frame.current?.contentWindow;
    if (!target) return;
    const syncSelection = () => {
      if (selected)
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
  }, [selected, onSelect, onClose]);

  return (
    <iframe
      ref={frame}
      title={
        panel === "map"
          ? "Pavy 스마트 CRM 리뷰 지도 샘플"
          : "Pavy 스마트 CRM 개선 기록 샘플"
      }
      src={`/samples/reviews/${panel}.html`}
      loading={panel === "map" ? "eager" : "lazy"}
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
