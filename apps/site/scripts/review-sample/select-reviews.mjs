import assert from "node:assert/strict";
import { aggregateIntelligence } from "@/mocks/data/review-intelligence/aggregate.js";
import { buildProduct } from "@/mocks/data/review-intelligence/catalog.js";
import { linenShirtSpec } from "@/mocks/data/review-intelligence/spec-linen-shirt.js";

const questions = {
  fit: "평소 사이즈로 사도 될까요?",
  color: "베이지 색감은 화면과 비슷한가요?",
  fabric: "한여름에도 시원할까요?",
  shrink: "세탁하면 기장이 줄어드나요?",
  wrinkle: "입었을 때 구김이 많이 가나요?",
  delivery: "배송은 얼마나 걸리나요?",
  packaging: "선물할 때 포장은 어떤가요?",
  value: "가격 대비 마감은 어떤가요?",
};
const preferredQuote = {
  fit: "평소 사이즈로 샀는데 박시하게 떠요.",
  fabric: "린넨이라 한여름에도 시원해요.",
  color: "화면보다 색이 노랗게 와요.",
};
const product = buildProduct(linenShirtSpec);
// Show the last six complete months of the sample, including months with no matching reviews.
const completeMonths = linenShirtSpec.months
  .map(([month]) => month)
  .filter((month) => month < linenShirtSpec.analyzedAt.slice(0, 7))
  .slice(-6);
const intelligence = aggregateIntelligence(product.analysis);
export const monthly = Object.fromEntries(
  linenShirtSpec.themes.map(({ key }, index) => {
    const group = intelligence.groups.find(
      (item) => item.groupId === product.analysis.groups[index].groupId,
    );
    assert(group);
    const counts = new Map(
      group.monthly.map(({ month, reviews }) => [month, reviews]),
    );
    return [
      key,
      completeMonths.map((month) => ({ month, count: counts.get(month) ?? 0 })),
    ];
  }),
);
export default Object.fromEntries(
  linenShirtSpec.themes.map(({ key, title }, index) => {
    const group = product.analysis.groups[index];
    const rows = product.members.get(group.groupId);
    const withOptions = rows.filter(({ review }) => {
      const options = review.facts?.productOptions;
      return (
        options?.length &&
        (key !== "color" || options.some((option) => option.value === "베이지"))
      );
    });
    const chosen =
      withOptions.find(({ review }) => review.text === preferredQuote[key]) ??
      withOptions.find(
        ({ review }) => review.units.length === 1 && review.text.length < 45,
      );
    assert(chosen, "Expected a complete eligible review for " + key);
    const { review } = chosen;
    const options = review.facts.productOptions
      .map((option) => option.value)
      .join(" · ");
    const profile = review.facts.customerProperties
      .map((item) => item.value)
      .join(" · ");
    return [
      key,
      {
        groupId: group.groupId,
        label: title,
        question: questions[key],
        quote: review.text,
        options,
        profile,
        count: rows.length,
        reviewId: review.externalId,
        evidenceId: review.units[0].evidenceId,
      },
    ];
  }),
);
