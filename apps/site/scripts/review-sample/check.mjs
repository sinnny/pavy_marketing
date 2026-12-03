// Run against the local concept server, with the product checkout providing Playwright.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import signals from "../../src/concepts/linen-signals.json" with { type: "json" };

const [frontend, baseUrl] = process.argv.slice(2);
const require = createRequire(
  path.resolve(frontend, "apps/admin/package.json"),
);
const { chromium } = require("@playwright/test");
const browser = await chromium.launch();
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
    const drum = page.getByRole("slider", { name: "리뷰 주제 탐색" });
    await drum.focus();
    await page.keyboard.press("End");
    assert.equal(
      await drum.getAttribute("aria-valuetext"),
      signals.packaging.label,
    );
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "원문 고정 해제" }).waitFor();
    await page.keyboard.press("Escape");
    await page
      .getByRole("button", { name: "원문 고정 해제" })
      .waitFor({ state: "detached" });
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
    const picker = page.getByLabel("리뷰 주제 선택", { exact: true });
    await picker.click();
    const colourTopic = page.getByRole("button", {
      name: new RegExp(entry.label),
    });
    if (touch) await colourTopic.tap();
    else await colourTopic.click();
    assert.equal(await drum.getAttribute("aria-valuetext"), entry.label);
    assert.ok((await picker.innerText()).includes("121건"));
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
  const drum = page.getByRole("slider", { name: "리뷰 주제 탐색" });
  const launcher = page.getByRole("button", {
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
  const colorLauncher = page.getByRole("button", {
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
  assert.equal(
    await drum.getAttribute("aria-valuetext"),
    signals.delivery.label,
  );
  const docked = await page
    .locator(".inline-consultation iframe")
    .boundingBox();
  assert.ok(Math.abs(docked.height / docked.width - 5 / 3) < 0.02);
  await page.reload();
  await drum.waitFor();
  const area = await drum.boundingBox();
  const x = area.x + area.width * 0.31;
  const y = area.y + area.height / 2;
  await page.mouse.move(x, y);
  assert.equal(await drum.getAttribute("aria-valuetext"), signals.color.label);
  await page.mouse.click(x, y);
  await page.mouse.move(area.x + area.width * 0.84, y);
  assert.equal(await drum.getAttribute("aria-valuetext"), signals.color.label);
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
      ) > 0.9,
  );
  assert.equal(
    (await page.locator(".travel-quote q").innerText()).trim(),
    signals.color.quote,
  );
  assert.ok(await page.locator(".archive-hero").evaluate((el) => el.inert));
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
    () => !document.querySelector(".archive-hero").inert,
  );
  assert.equal(await drum.getAttribute("aria-valuetext"), signals.color.label);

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
        document.querySelector(".archive-hero").inert &&
        getComputedStyle(document.querySelector(".travel-quote")).opacity ===
          "0",
    );
    assert.equal(
      await native.evaluate((el) => getComputedStyle(el).opacity),
      "1",
    );
  }
  console.log(
    "Review-to-answer scroll, map and CRM passed at five viewport sizes.",
  );
} finally {
  await browser.close();
}
