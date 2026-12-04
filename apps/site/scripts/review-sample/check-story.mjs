// node apps/site/scripts/review-sample/check-story.mjs <product checkout> <concept URL>
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import signals from "../../src/concepts/linen-signals.json" with { type: "json" };
import monthly from "../../src/concepts/linen-monthly.json" with { type: "json" };

const [product, baseUrl] = process.argv.slice(2);
const require = createRequire(
  path.resolve(product, "apps/widget/package.json"),
);
const { chromium, webkit, expect } = require("@playwright/test");
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch();
  try {
    for (const width of [320, 1440]) {
      console.log(engine.name(), width);
      const page = await browser.newPage({
        viewport: { width, height: width === 320 ? 568 : 900 },
        hasTouch: width === 320,
        reducedMotion: width === 320 ? "reduce" : "no-preference",
      });
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto(
        new URL("/concepts/?view=archive-operator&signal=color", baseUrl).href,
      );
      page.setDefaultTimeout(9000);
      const guide = page.locator("#install details");
      assert.equal(await guide.locator("ol").isVisible(), false);
      const source = page.locator("#review-source");
      await source
        .getByRole("button", { name: "구매 옵션과 원문 펼치기" })
        .click();
      const row = source.frameLocator("iframe");
      await row
        .getByText(signals.color.quote, { exact: true })
        .first()
        .waitFor();
      await row.getByText("베이지", { exact: true }).first().waitFor();
      await row.getByRole("button", { name: /전체 리뷰와 문맥 보기/ }).click();
      await page.keyboard.press("Escape");
      await source.locator("iframe").waitFor({ state: "detached" });
      const map = page.locator("#review-map");
      const globe = map.frameLocator("iframe");
      await map.locator("iframe").scrollIntoViewIfNeeded();
      await globe.getByRole("button", { name: /주제 목록 보기/ }).click();
      await globe
        .getByRole("button", { name: /소재가 시원해요/ })
        .last()
        .click();
      await map
        .getByText(signals.fabric.count.toString(), { exact: true })
        .waitFor();
      assert.deepEqual(
        await map.locator(".story-month-scale span").allTextContents(),
        monthly.fabric.map(({ count }) => count + "건"),
      );
      await map.getByRole("button", { name: "색감", exact: true }).click();
      await map
        .getByText(signals.color.count.toString(), { exact: true })
        .waitFor();
      const editor = page.locator("#improvements");
      await editor
        .getByRole("button", { name: signals.shrink.question })
        .focus();
      await page.keyboard.press("Enter");
      await editor.getByText("구매 전 상담 · 편집 예시").waitFor();
      await editor
        .getByRole("button", { name: "스마트 CRM에서 개선 기록 열기" })
        .click();
      const modal = page.locator("dialog:modal");
      await modal
        .frameLocator("iframe")
        .getByRole("button", { name: "개선 기록 열기" })
        .waitFor();
      await page.keyboard.press("Escape");
      await modal.waitFor({ state: "hidden" });
      const style = page.locator("#appearance");
      const widget = style.frameLocator("iframe");
      await style.scrollIntoViewIfNeeded();
      await widget
        .getByRole("button", { name: signals.fabric.question })
        .click();
      await widget
        .getByText(signals.fabric.question, { exact: true })
        .first()
        .waitFor();
      await style.getByLabel("상담창 이름").fill("달빛 상점");
      await style.getByRole("button", { name: "청록", exact: true }).click();
      await widget.getByText("달빛 상점 · 샘플 상담").waitFor();
      const sent = widget
        .getByText(signals.fabric.question, { exact: true })
        .first();
      await expect(sent).toHaveCSS("background-color", "rgb(15, 118, 110)");
      // Choosing a new hero topic should carry its citation through both scenes without clearing branding.
      await page.evaluate(() =>
        window.scrollTo({ top: 0, behavior: "instant" }),
      );
      await page.locator("details.topic-figure summary").click();
      const hero = page.getByRole("group", { name: "리뷰 주제 선택" });
      await hero.locator('[data-topic="shrink"]').click();
      await map.getByRole("button", { name: signals.shrink.label }).waitFor();
      assert.equal(
        await map
          .getByRole("button", { name: signals.shrink.label })
          .getAttribute("aria-pressed"),
        "true",
      );
      await editor.getByText("구매 전 상담 · 편집 예시").waitFor();
      await map.getByRole("button", { name: "핏", exact: true }).click();
      assert.equal(
        await editor
          .getByRole("button", { name: signals.fit.question })
          .getAttribute("aria-pressed"),
        "true",
      );
      await widget.getByText("달빛 상점 · 샘플 상담").waitFor();
      const rect = await style.locator("iframe").boundingBox();
      assert.ok(Math.abs(rect.width / rect.height - 3 / 5) < 0.012);
      await guide.locator("summary").focus();
      await page.keyboard.press("Enter");
      await guide.getByText("설치 코드 복사", { exact: true }).waitFor();
      assert.equal(await guide.locator("li").count(), 3);
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      assert.deepEqual(errors, []);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
console.log(
  "Source, native review map, monthly counts, CRM preview, widget branding and opt-in setup passed.",
);
