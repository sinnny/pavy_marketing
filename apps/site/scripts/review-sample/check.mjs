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
// Exercise the shader in headless Chromium, including on hosts without a hardware GPU.
const browser = await chromium.launch({
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
try {
  for (const width of [680, 320]) {
    const touch = width === 320;
    const page = await browser.newPage({
      viewport: { width, height: 700 },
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
    await page.goto(new URL("/concepts/?view=operator", baseUrl).href);
    await page.locator(".signal-stage canvas").waitFor({ state: "visible" });
    const index = page.getByRole("group", { name: "리뷰 주제 선택" });
    const widths = await index
      .locator("button")
      .evaluateAll((buttons) =>
        buttons.map((button) => [
          button.dataset.topic,
          button.querySelector(".topic-meter i").getBoundingClientRect().width,
        ]),
      );
    const maximum = Math.max(...widths.map(([, width]) => width));
    const maxReviews = Math.max(
      ...Object.values(signals).map((signal) => signal.count),
    );
    for (const [topic, width] of widths)
      assert.ok(
        Math.abs(width / maximum - signals[topic].count / maxReviews) < 0.006,
      );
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
    const colourTopic = index.locator('[data-topic="color"]');
    if (touch) await colourTopic.tap();
    else await colourTopic.click();
    assert.equal(await colourTopic.getAttribute("aria-pressed"), "true");
    assert.equal(
      await page.locator(".travel-quote q").textContent(),
      entry.quote,
    );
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
  await page.goto(new URL("/concepts/?view=operator", baseUrl).href);
  const chart = page.getByRole("group", { name: "리뷰 주제 선택" });
  const canvas = page.locator(".signal-stage canvas");
  await page.waitForFunction(() => document.querySelector(".signal-stage img")?.hidden);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const field = await canvas.boundingBox();
  // Select a strand through the artwork itself, with no interaction on the topic controls.
  for (const [u, v] of [[0.46, 0.424], [0.6, 0.4], [0.65, 0.32]]) {
    await canvas.click({ position: { x: field.width * u, y: field.height * v } });
    if ((await chart.locator('[aria-pressed="true"]').getAttribute("data-topic")) !== "fit") break;
  }
  const picked = await chart.locator('[aria-pressed="true"]').getAttribute("data-topic");
  assert.notEqual(picked, "fit", "The artwork selects the topic under the pointer");
  assert.equal(await page.locator(".travel-quote q").textContent(), signals[picked].quote);
  await chart.locator('[data-topic="fit"]').click();
  await page.emulateMedia({ reducedMotion: "no-preference" });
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
  const sceneLinks = page.getByRole("link", { name: "이 장면 체험하기" });
  assert.equal(await sceneLinks.count(), 7);
  await sceneLinks.nth(3).click();
  await page.locator("#review-map").waitFor();
  await page.waitForFunction(() => Math.abs(document.getElementById("review-map").getBoundingClientRect().top) < 100);

  const fallback = await browser.newPage({ hasTouch: true, viewport: { width: 320, height: 568 } });
  await fallback.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return kind === "webgl2" ? null : original.call(this, kind, ...args);
    };
  });
  await fallback.goto(new URL("/concepts/", baseUrl).href);
  const still = fallback.locator(".signal-stage img");
  await still.waitFor({ state: "visible" });
  assert.ok(await still.evaluate(async (img) => { await img.decode(); return img.naturalWidth > 0; }));
  await fallback.locator('.evidence-index [data-topic="color"]').tap();
  assert.equal(await fallback.locator(".travel-quote q").textContent(), signals.color.quote);
  console.log("Motion, static fallback, source-to-answer scroll, map and CRM passed.");
} finally {
  await browser.close();
}
