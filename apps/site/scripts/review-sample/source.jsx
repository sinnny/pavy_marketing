import {
  SourceReview,
  EVIDENCE_ROWS,
} from "@/pages/review-insights/source-review.js";
import { mockReviewMembers } from "@/mocks/data/review-intelligence/catalog.js";
import signals from "../../src/concepts/linen-signals.json";

function findMember(signal) {
  let cursor = null;
  do {
    const result = mockReviewMembers("kb-101", signal.groupId, cursor);
    if (result.status !== "ok") return null;
    const member = result.page.reviews.find(
      (review) =>
        review.sourceUrl?.endsWith("#review-" + signal.reviewId) &&
        review.evidence.some((item) => item.evidenceId === signal.evidenceId),
    );
    if (member) return member;
    cursor = result.page.nextCursor;
  } while (cursor);
  return null;
}

const selected = new URLSearchParams(location.search).get("signal");
const signal =
  selected && Object.hasOwn(signals, selected) ? signals[selected] : null;
const member = signal && findMember(signal);

export function SourceSample() {
  if (!member)
    return (
      <p className="p-5 text-sm text-foreground">
        선택한 샘플 후기를 찾을 수 없습니다.
      </p>
    );
  // The fixture points to shop.example.com. The native row's context disclosure
  // still exposes the full source locally without offering a fictitious store link.
  const review = { ...member, sourceUrl: null };
  return (
    <section
      className="ri-console bg-[var(--ri-bg)] px-5 py-4"
      aria-label="구매 후기 원문"
    >
      <header className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold text-[var(--ri-fg)]">
          {signal.label}
        </h2>
        <span className="text-xs tabular-nums text-[var(--ri-fg-2)]">
          샘플 후기 #{signal.reviewId}
        </span>
      </header>
      <div className={EVIDENCE_ROWS}>
        <SourceReview review={review} />
      </div>
    </section>
  );
}
