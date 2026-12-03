import {
  forwardRef,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
} from "react";
import archive from "./linen-signals.json" with { type: "json" };
import { createDrumPainter, type DrumPose } from "./archive-drum-painter";

export interface ArchiveDrumHandle {
  setPose: (
    position: number,
    parallaxX?: number,
    parallaxY?: number,
    zoom?: number,
  ) => void;
}

export const ArchiveDrum = forwardRef<
  ArchiveDrumHandle,
  { initialPosition?: number }
>(function ArchiveDrum({ initialPosition = 0 }, ref) {
  const element = useRef<HTMLCanvasElement>(null);
  const pose = useRef<DrumPose>({
    position: initialPosition,
    x: 0,
    y: 0,
    zoom: 0,
  });
  const invalidate = useRef<(() => void) | null>(null);

  useImperativeHandle(
    ref,
    () => ({
      setPose(position, x = 0, y = 0, zoom = 0) {
        const last = pose.current;
        if (
          last.position === position &&
          last.x === x &&
          last.y === y &&
          last.zoom === zoom
        )
          return;
        pose.current = { position, x, y, zoom };
        invalidate.current?.();
      },
    }),
    [],
  );

  useLayoutEffect(() => {
    const canvas = element.current;
    if (!canvas) return;
    let painter = createDrumPainter(canvas, Object.values(archive));
    let frame = 0;
    function render() {
      frame = 0;
      painter?.(pose.current);
    }
    function requestPaint() {
      if (!frame) frame = requestAnimationFrame(render);
    }
    function restore() {
      if (!canvas) return;
      painter = createDrumPainter(canvas, Object.values(archive));
      requestPaint();
    }
    invalidate.current = requestPaint;
    const observer = new ResizeObserver(requestPaint);
    observer.observe(canvas);
    window.addEventListener("resize", requestPaint);
    canvas.addEventListener("contextrestored", restore);
    render();
    return () => {
      invalidate.current = null;
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", requestPaint);
      canvas.removeEventListener("contextrestored", restore);
    };
  }, []);

  return (
    <canvas
      ref={element}
      className="archive-drum"
      aria-hidden="true"
      style={{
        display: "block",
        width: "100%",
        height: "100%",
        pointerEvents: "none",
      }}
    />
  );
});
