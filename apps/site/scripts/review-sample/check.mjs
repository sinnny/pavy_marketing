// Run against the local concept server, with the product checkout providing Playwright.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import signals from "../../src/concepts/linen-signals.json" with { type: "json" };

const [frontend, baseUrl] = process.argv.slice(2);
const require = createRequire(
  path.resolve(frontend, "apps/admin/package.json"),
);
const { chromium, expect } = require("@playwright/test");
const browser = await chromium.launch();

async function verifyOpening(page) {
  const hero = page.locator(".archive-scene");
  const heading = hero.getByRole("heading", { level: 1 });
  await expect(heading).toContainText("후기");
  const quote = hero.locator(".travel-quote q");
  const question = hero.getByRole("button", {
    name: signals.fit.question,
    exact: true,
  });
  await expect(quote).toHaveText(signals.fit.quote);
  await expect(heading).toBeInViewport({ ratio: 1 });
  await expect(question).toBeInViewport({ ratio: 1 });
  await expect(quote).toBeInViewport({ ratio: 1 });
  const promisePrecedesProof = await heading.evaluate((el) =>
    [".travel-quote q", ".question-launch"].every((selector) => {
      const example = document.querySelector(selector);
      return el.compareDocumentPosition(example) & Node.DOCUMENT_POSITION_FOLLOWING;
    }),
  );
  assert.ok(promisePrecedesProof, "The product promise precedes the example");
  const widget = page.locator(".archive-travel iframe[src*='sample-widget']");
  await expect(widget).toHaveCount(1);
  if (page.viewportSize().width >= 900) {
    await expect(widget).toBeInViewport({ ratio: 1 });
    await expect(widget.contentFrame().getByText(signals.fit.question, { exact: true })).toBeVisible();
  }
}

try {
  for (const width of [680, 320]) {
    const touch = width === 320;
    const page = await browser.newPage({
      viewport: { width, height: touch ? 568 : 700 },
      hasTouch: touch,
      reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(new URL("/samples/reviews/map.html", baseUrl).href);
    await page.getByRole("img", { name: /리뷰 지도/ }).waitFor();
    await page.evaluate(() => {
      window.addEventListener("message", (event) => {
        if (event.data?.type === "pavy-sample-pick")
          document.body.dataset.picked = event.data.signal;
      });
    });
    const legend = page.getByRole("button", { name: /주제 목록 보기/ });
    if (touch) await legend.tap();
    else {
      await legend.focus();
      await page.keyboard.press("Enter");
    }
    const color = page
      .getByRole("button", { name: /색감이 화면과 달라요/ })
      .last();
    if (touch) await color.tap();
    else {
      await color.focus();
      await page.keyboard.press("Enter");
    }
    await page.waitForFunction(() => document.body.dataset.picked === "color");
    assert.equal(
      await page
        .getByRole("button", { name: /회전 정지|자동 회전 일시정지/ })
        .count(),
      0,
    );
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );

    await page.goto(new URL("/samples/reviews/crm.html", baseUrl).href);
    await page.getByRole("button", { name: "개선 기록 열기" }).click();
    await page.getByText("아직 기록한 개선이 없어요").waitFor();
    await page.getByRole("button", { name: "사용 현황" }).click();
    await page.getByText("인사이트 열람", { exact: true }).waitFor();
    assert.equal(await page.getByRole("alert").count(), 0);
    await page.goto(new URL("/concepts/?view=archive-operator", baseUrl).href);
    await verifyOpening(page);
    const topics = page.locator("details.topic-figure");
    const toggle = topics.locator("summary");
    await toggle.focus();
    await page.keyboard.press("Enter");
    const index = topics.getByRole("group", { name: "리뷰 주제 선택" });
    await expect(index.getByRole("button")).toHaveCount(Object.keys(signals).length);
    await index.getByRole("button").first().focus();
    await page.keyboard.press("End");
    assert.equal(
      await index
        .locator('[data-topic="packaging"]')
        .getAttribute("aria-pressed"),
      "true",
    );
    await page.keyboard.press("Home");
    assert.equal(
      await index.locator('[data-topic="fit"]').getAttribute("aria-pressed"),
      "true",
    );
    await toggle.click();
    const mapOpener = page.getByRole("button", { name: "제품 리뷰 지도" });
    await mapOpener.click();
    const mapLegend = page
      .frameLocator('iframe[title*="리뷰 지도"]')
      .getByRole("button", { name: /주제 목록 보기/ });
    await mapLegend.focus();
    await page.keyboard.press("Escape");
    await page.locator("dialog:modal").waitFor({ state: "hidden" });
    assert.equal(
      await mapOpener.evaluate((el) => el === document.activeElement),
      true,
    );

    const entry = signals.color;
    if (touch) await toggle.tap();
    else await toggle.click();
    const colourTopic = topics.locator('[data-topic="color"]');
    if (touch) await colourTopic.tap();
    else await colourTopic.click();
    await expect(topics).not.toHaveAttribute("open", "");
    await expect(colourTopic).toHaveAttribute("aria-pressed", "true");
    await expect(toggle).toBeFocused();
    assert.equal(
      await page.locator(".travel-quote q").textContent(),
      entry.quote,
    );
    if (touch) {
      const question = page.locator(".question-row").getByRole("button", {
        name: entry.question,
        exact: true,
      });
      await question.tap();
      const popup = page.locator(".operator-chat-window:modal");
      await expect(popup).toBeVisible();
      const conversation = popup.frameLocator("iframe");
      await expect(conversation.locator("blockquote p")).toHaveText(entry.quote);
      await conversation.getByRole("button", { name: /닫기/ }).first().tap();
      await expect(popup).toHaveCount(0);
    }
    const sourceOpener = page.getByRole("button", {
      name: new RegExp(entry.reviewId),
    });
    await sourceOpener.click();
    const official = page.frameLocator('iframe[title*="구매 후기 원문"]');
    await official.getByText(entry.quote, { exact: false }).first().waitFor();
    await official
      .getByRole("button", { name: /전체 리뷰와 문맥 보기/ })
      .click();
    await page.keyboard.press("Escape");
    await page.locator("dialog:modal").waitFor({ state: "hidden" });
    assert.equal(
      await sourceOpener.evaluate((el) => el === document.activeElement),
      true,
    );
    const answerFrame = page.frameLocator(".inline-consultation iframe");
    await answerFrame.getByText(entry.question, { exact: true }).waitFor();
    assert.equal(
      (await answerFrame.locator("blockquote").innerText()).trim(),
      entry.quote,
    );
    const opener = page.getByRole("button", {
      name: "스마트 CRM 개선 기록 보기",
    });
    await opener.click();
    const crm = page.frameLocator('iframe[title*="개선 기록"]');
    await crm.getByRole("button", { name: "개선 기록 열기" }).click();
    await page.keyboard.press("Escape");
    await page.locator("dialog:modal").waitFor({ state: "hidden" });
    assert.equal(
      await opener.evaluate((button) => button === document.activeElement),
      true,
    );
    await page.goto(
      new URL("/concepts/?view=buyer&signal=color", baseUrl).href,
    );
    await page
      .getByRole("button", { name: entry.question, exact: true })
      .click();
    const buyerBounds = await page.locator(".widget-slot iframe").boundingBox();
    assert.ok(Math.abs(buyerBounds.height / buyerBounds.width - 5 / 3) < 0.02);
    await page
      .frameLocator(".widget-slot iframe")
      .getByRole("button", { name: /닫기/ })
      .first()
      .click();
    const source = page.getByRole("link", { name: new RegExp(entry.reviewId) });
    await source.focus();
    await page.keyboard.press("Enter");
    assert.equal(new URL(page.url()).hash, "#source");
    assert.ok(
      (await page.locator("#source blockquote").innerText()).includes(
        entry.quote,
      ),
    );
    await page.getByText("구매 옵션 확인", { exact: true }).click();
    await page
      .locator("#source")
      .getByText(entry.options, { exact: true })
      .waitFor();
    assert.deepEqual(errors, []);
    await page.close();
  }
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  await page.goto(new URL("/concepts/?view=archive-operator", baseUrl).href);
  await verifyOpening(page);
  const topics = page.locator("details.topic-figure");
  const chart = topics.locator(".evidence-index");
  const launcher = page.locator(".question-row").getByRole("button", {
    name: signals.fit.question,
    exact: true,
  });
  await launcher.click();
  const popup = page.locator(".operator-chat-window:modal");
  await popup.waitFor();
  const chat = page.frameLocator(".operator-chat-window iframe");
  await chat.getByRole("button", { name: signals.color.question }).click();
  await chat.getByText(signals.color.quote, { exact: true }).waitFor();
  const bounds = await popup.boundingBox();
  assert.ok(Math.abs(bounds.height / bounds.width - 5 / 3) < 0.02);
  await page.keyboard.press("Escape");
  await popup.waitFor({ state: "hidden" });
  const colorLauncher = page.locator(".question-row").getByRole("button", {
    name: signals.color.question,
    exact: true,
  });
  assert.equal(
    await colorLauncher.evaluate((el) => el === document.activeElement),
    true,
  );
  assert.equal(
    await chat.locator("blockquote p").count(),
    2,
    "Closing keeps the conversation",
  );
  await colorLauncher.click();
  assert.equal(
    await chat.locator("blockquote p").count(),
    2,
    "Reopening keeps both answers",
  );
  const input = chat.getByRole("textbox");
  await input.fill(signals.delivery.question);
  await input.press("Enter");
  await chat.getByText(signals.delivery.quote, { exact: true }).waitFor();
  await page.mouse.click(2, 2);
  await popup.waitFor({ state: "hidden" });
  await expect(chart.locator('[data-topic="delivery"]')).toHaveAttribute("aria-pressed", "true");
  const docked = await page
    .locator(".inline-consultation iframe")
    .boundingBox();
  assert.ok(Math.abs(docked.height / docked.width - 5 / 3) < 0.02);
  await page.reload();
  await topics.locator("summary").click();
  await chart.locator('[data-topic="color"]').click();
  assert.equal(
    await page.locator(".travel-quote q").textContent(),
    signals.color.quote,
  );
  await page.evaluate(() => {
    const region = document.querySelector(".archive-travel");
    const sheet = document.querySelector(".archive-scene");
    window.scrollBy({
      top: region.getBoundingClientRect().top + sheet.offsetHeight * 0.46,
      behavior: "instant",
    });
  });
  await page.waitForFunction(
    () =>
      Number(
        getComputedStyle(document.querySelector(".travel-quote")).opacity,
      ) > 0.9 && document.querySelector(".evidence-composition").inert,
  );
  assert.equal(
    (await page.locator(".travel-quote q").textContent()).trim(),
    signals.color.quote,
  );
  assert.ok(
    await page.locator(".evidence-composition").evaluate((el) => el.inert),
  );
  await page.evaluate(() =>
    window.scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: "instant",
    }),
  );
  const native = page
    .frameLocator("#consultation iframe")
    .locator("blockquote p")
    .first();
  await page.waitForFunction(
    () =>
      Number(
        getComputedStyle(document.querySelector(".travel-quote")).opacity,
      ) === 0,
  );
  assert.equal((await native.innerText()).trim(), signals.color.quote);
  assert.equal(
    await native.evaluate((el) => getComputedStyle(el).opacity),
    "1",
  );
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForFunction(
    () => !document.querySelector(".evidence-composition").inert,
  );
  assert.equal(
    await chart.locator('[data-topic="color"]').getAttribute("aria-pressed"),
    "true",
  );

  for (const [width, height] of [
    [430, 932],
    [810, 1080],
  ]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() =>
      window.scrollTo({
        top: document.documentElement.scrollHeight,
        behavior: "instant",
      }),
    );
    await page.waitForFunction(
      () =>
        document.querySelector(".evidence-composition").inert &&
        getComputedStyle(document.querySelector(".travel-quote")).opacity ===
          "0",
    );
    assert.equal(
      await native.evaluate((el) => getComputedStyle(el).opacity),
      "1",
    );
  }
  await page.goto(new URL("/concepts/review/", baseUrl).href);
  await page.getByRole("link", { name: /전체 7장 콘텐츠 구성안/ }).click();
  assert.equal(new URL(page.url()).pathname, "/concepts/content/");
  assert.equal(
    await page.locator('section[aria-labelledby="now"] li').count(),
    2,
  );
  assert.equal(
    await page.locator('section[aria-labelledby="next"] li').count(),
    5,
  );
  for (const retiredUrl of ["/concepts/", "/concepts/?view=operator"]) {
    await page.goto(new URL(retiredUrl, baseUrl).href);
    await page.waitForURL("**/concepts/content/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("전체 페이지 구성안");
    assert.equal(await page.locator('a[href*="view=operator"]').count(), 0);
  }

  console.log("Value-first hero, topic selection, portrait chat, review scroll, map and CRM passed.");
} finally {
  await browser.close();
}
