import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import type { SampleTopic } from "../components/concepts/sample-topics";

export function SampleLabel({ children }: { children: ReactNode }) {
  return (
    <span className="sample-label">
      <i aria-hidden="true" />
      {children}
    </span>
  );
}

export function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    const opener = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.showModal();
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
      if (opener instanceof HTMLElement && opener.isConnected)
        opener.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="product-modal"
      aria-label={title}
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
    >
      <div className="modal-content">{children}</div>
    </dialog>
  );
}

export function ViewLink({
  operator,
  signal,
}: {
  operator?: boolean;
  signal?: SampleTopic;
}) {
  const query = new URLSearchParams({ view: "buyer" });
  if (signal) query.set("signal", signal);
  return (
    <a
      className="view-link"
      href={operator ? "/concepts/content/" : `?${query}`}
    >
      {operator ? "전체 콘텐츠 구성안 보기" : "구매자 시점에서 보기"}
      <ArrowUpRight size={17} aria-hidden="true" />
    </a>
  );
}
