import { test } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";

test("按钮组、卡片与波纹使用同一套按压状态", async t => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  t.after(() => browser.close());
  const page = await browser.newPage();
  page.setDefaultTimeout(3000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(new URL("../dist/index.html", import.meta.url).href);
  const middle = page.locator("#size button").nth(1);
  const card = page.locator(".lia-card");
  const width = async el => (await el.boundingBox()).width;
  const group = page.locator("#size");
  const initial = await width(middle);
  const total = await width(group);
  await middle.hover();
  await page.mouse.down();
  await page.waitForFunction(() => getComputedStyle(document.querySelector("#size button:nth-child(2)")).flexGrow === "1.4");
  assert(await width(middle) > initial);
  assert.equal(await width(group), total);
  await page.mouse.up();
  await page.waitForSelector("[data-lia-pressed]", { state: "detached" });
  assert.equal(await middle.getAttribute("aria-pressed"), "true");

  const theme = page.locator("#theme button").nth(1);
  await theme.focus();
  await page.keyboard.down("Space");
  await page.waitForFunction(() => getComputedStyle(document.querySelector("#theme button:last-child")).borderTopLeftRadius === "16px");
  await page.keyboard.up("Space");
  await page.waitForSelector("[data-lia-pressed]", { state: "detached" });
  assert.equal(await theme.getAttribute("aria-pressed"), "true");
  await theme.evaluate(el => el.setAttribute("aria-disabled", "true"));
  await page.waitForSelector(".lia-ripple", { state: "detached" });
  await page.keyboard.down("Space");
  assert.equal(await page.locator("[data-lia-pressed],.lia-ripple").count(), 0);
  await page.keyboard.up("Space");

  await card.focus();
  await page.keyboard.down("Space");
  assert.equal(await card.locator(".lia-ripple").count(), 0);
  await page.keyboard.up("Space");
  await card.evaluate(el => el.addEventListener("click", e => e.preventDefault()));
  await page.keyboard.down("Enter");
  await page.keyboard.down("Enter");
  assert.equal(await card.locator(".lia-ripple").count(), 1);
  assert(await card.evaluate(el => {
    const x = parseFloat(el.querySelector(".lia-ripple").style.getPropertyValue("--lia-x"));
    return Math.abs(x - el.getBoundingClientRect().width / 2) < 1;
  }));
  await page.keyboard.up("Enter");
  await page.waitForSelector(".lia-ripple", { state: "detached" });

  await page.evaluate(() => {
    const el = document.querySelector(".lia-card");
    const init = { pointerType: "touch", pointerId: 7, bubbles: true, isPrimary: true };
    el.dispatchEvent(new PointerEvent("pointerdown", init));
    el.dispatchEvent(new PointerEvent("pointercancel", init));
  });
  await page.waitForTimeout(180);
  assert.equal(await page.locator("[data-lia-pending],[data-lia-pressed],.lia-ripple").count(), 0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await middle.focus();
  await page.keyboard.down("Space");
  assert.equal(await middle.getAttribute("data-lia-pressed"), "");
  assert.equal(await page.locator(".lia-ripple").count(), 0);
  assert.equal(await middle.evaluate(el => getComputedStyle(el, "::before").opacity), "0.14");
  assert.equal(await width(middle), initial);
  await page.keyboard.up("Space");
  await page.waitForSelector("[data-lia-pressed]", { state: "detached" });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await card.hover();
  await page.mouse.down();
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  assert.equal(await page.locator("[data-lia-pressed],.lia-ripple").count(), 0);
  await page.mouse.up();
  assert.deepEqual(errors, []);
});

test("标签可多选，中文组词不提前过滤，清空搜索后保留选择", async t => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 320, height: 800 } });
  page.setDefaultTimeout(3000);
  await page.goto(new URL("../dist/index.html", import.meta.url).href);
  const input = page.getByRole("searchbox");
  await page.locator("#tags button").first().click();
  assert.equal(await page.locator("#tags [aria-pressed=true]").count(), 2);
  await input.dispatchEvent("compositionstart");
  await input.fill("you");
  assert.equal(await page.locator("#tags button:visible").count(), 3);
  await input.fill("游戏");
  await input.dispatchEvent("compositionend");
  assert.equal(await page.locator("#tags button:visible").count(), 1);
  await page.click("[data-search-clear]");
  assert(await input.evaluate(el => el === document.activeElement));
  assert.equal(await page.locator("#tags [aria-pressed=true]:visible").count(), 2);
  await page.click("#reset");
  assert.equal(await page.locator("#tags [aria-pressed=true]").count(), 0);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
});

test("后来加入的加载器与已有形状同步，减少动效时全部静止", async t => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  t.after(() => browser.close());
  const page = await browser.newPage();
  page.setDefaultTimeout(3000);
  await page.goto(new URL("../dist/index.html", import.meta.url).href);
  await page.waitForFunction(() => document.getAnimations().some(a => a.animationName === "lia-morph"));
  await page.evaluate(() => {
    const loader = document.querySelector(".lia-loader");
    loader.after(loader.cloneNode());
  });
  await page.waitForFunction(() => {
    const animations = document.getAnimations().filter(a => a.animationName === "lia-morph");
    return animations.length === 3 && animations.every(a => a.startTime === 0);
  });
  await page.click("#reduce");
  assert.equal(await page.evaluate(() => document.querySelector("figure").getAnimations({ subtree: true }).length), 0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.click("#reduce");
  assert.equal(await page.evaluate(() => document.querySelector("figure").getAnimations({ subtree: true }).length), 0);
});

test("菜单、排序、对话框和表单控件可用键盘操作", async t => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 320, height: 760 } });
  page.setDefaultTimeout(3000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(new URL("../dist/index.html", import.meta.url).href);
  const menu = page.locator("[data-menu]");
  await menu.focus();
  await page.keyboard.press("ArrowDown");
  await page.waitForSelector(".lia-menu button:focus");
  assert.equal(await page.locator(":focus").textContent(), "收藏");
  await page.keyboard.press("ArrowUp");
  assert.equal(await page.locator(":focus").textContent(), "取消收藏");
  await page.keyboard.press("Enter");
  assert.equal(await page.locator("#feedback").textContent(), "已取消收藏");
  assert.equal(await menu.getAttribute("aria-expanded"), "false");
  await menu.click();
  await menu.click();
  assert(await page.locator(".lia-menu").isHidden());
  const sort = page.locator(".lia-sort");
  await sort.hover();
  await page.waitForSelector(".lia-tooltip:visible");
  await page.keyboard.press("Escape");
  assert(await page.locator(".lia-tooltip").isHidden());
  await sort.click();
  assert.equal(await sort.getAttribute("value"), "asc");
  await page.click("[data-dialog]");
  const slider = page.getByRole("slider");
  await slider.press("End");
  assert.equal(await page.locator("#volume-value").textContent(), "100");
  assert.equal(await page.locator(".lia-slider").evaluate(el => el.style.getPropertyValue("--lia-progress")), "100%");
  for (const role of ["switch", "checkbox"]) {
    const input = page.getByRole(role);
    const before = await input.isChecked();
    await input.press("Space");
    assert.equal(await input.isChecked(), !before);
  }
  await page.locator("#demo-dialog").getByRole("radio").first().press("ArrowRight");
  assert(await page.locator("#demo-dialog").getByRole("radio").last().isChecked());
  await page.keyboard.press("Escape");
  assert(await page.locator("[data-dialog]").evaluate(el => el === document.activeElement));
  assert.deepEqual(errors, []);
});

test("ggame 正文在两种脚注结构和相邻式选项卡下可用", async t => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(3000);
  await page.goto(new URL("../dist/index.html", import.meta.url).href);
  await page.locator("#tabs label").last().click();
  assert.equal(await page.locator("#tabs .tabbed-content:visible").count(), 1);
  assert.match(await page.locator("#tabs .tabbed-content:visible").innerText(), /窄屏/);
  for (const button of await page.locator("#renderer button").all()) {
    await button.click();
    const item = page.locator("#rendered ol > li").first();
    assert.equal(await item.evaluate(el => getComputedStyle(el.parentNode).gap), "2px");
    const links = item.locator("a[href^='#']");
    assert.equal(await links.count(), 2);
    assert.ok(await links.last().evaluate(el => document.getElementById(el.hash.slice(1)) &&
      getComputedStyle(el, "::after").content.includes("lower-alpha")));
  }
});

test("文章导航与标签保留原生尺寸、波纹和减少动效设置", async t => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(3000);
  await page.goto(new URL("../dist/index.html", import.meta.url).href);
  const sample = page.locator("#page-example");
  const chip = sample.locator(".lia-tag-chip").first();
  assert.equal(await chip.evaluate(el => getComputedStyle(el).height), "32px");
  assert.equal(await sample.locator(".lia-footer-meta__inner").evaluate(el => getComputedStyle(el).borderRadius), "28px");
  assert.equal(await sample.locator(".lia-copyright a").evaluate(el => getComputedStyle(el).color),
    await sample.evaluate(el => getComputedStyle(el).colorScheme === "dark" ? "rgb(168, 200, 255)" : "rgb(47, 90, 150)"));
  await chip.hover();
  await page.mouse.down();
  await chip.locator(".lia-ripple").waitFor({ state: "attached" });
  await page.mouse.up();
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(await chip.evaluate(el => getComputedStyle(el).transitionDuration), "0s");
});

test("回顶使用 ggame 的滚动曲线，减少动效时立即完成", async t => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 390, height: 700 } });
  page.setDefaultTimeout(3000);
  await page.goto(new URL("../dist/index.html", import.meta.url).href);
  await page.evaluate(() => {
    const button = document.createElement("button");
    button.className = "lia-top";
    button.textContent = "回到顶部";
    document.body.append(button);
    window.scrollTo(0, 800);
  });
  await page.locator(".lia-top").click();
  await page.waitForFunction(() => scrollY === 0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(await page.evaluate(() => {
    window.scrollTo(0, 800);
    document.querySelector(".lia-top").click();
    return scrollY;
  }), 0);
});

test("首页目录和条目清单响应宽度，整行和标签各自响应点击", async t => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  t.after(() => browser.close());
  const page = await browser.newPage();
  page.setDefaultTimeout(3000);
  await page.goto(new URL("../dist/index.html", import.meta.url).href);
  const sample = page.locator("#listing-example");
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    const cols = selector => sample.locator(selector).evaluate(el => getComputedStyle(el).gridTemplateColumns.split(" ").length);
    assert.equal(await cols(".lia-groups"), width < 720 ? 2 : 4);
    assert.equal(await cols("[data-blog-page]"), width < 720 ? 1 : 2);
    assert(await sample.evaluate(el => el.scrollWidth <= el.clientWidth));
  }
  const row = sample.locator(".lia-post").first();
  await row.scrollIntoViewIfNeeded();
  const box = await row.boundingBox();
  await page.mouse.move(box.x + box.width - 18, box.y + 25);
  await page.mouse.down();
  await row.locator(":scope > .lia-ripple").waitFor({ state: "attached" });
  await page.mouse.up();
  await page.waitForURL("**#notes");
  await row.locator(".lia-tag-chip").click();
  assert.equal(new URL(page.url()).hash, "#tabs");
});

test("站内搜索支持组合输入、键盘选项、回车跳转与焦点恢复", async t => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  t.after(() => browser.close());
  const page = await browser.newPage();
  page.setDefaultTimeout(3000);
  await page.goto(new URL("../dist/index.html", import.meta.url).href);
  const opener = page.locator("[data-finder-open]");
  const input = page.locator("#demo-finder input");
  await opener.click();
  await input.dispatchEvent("compositionstart");
  await input.fill("mine");
  assert.equal(await page.locator("#demo-finder .i").count(), 0);
  await input.dispatchEvent("compositionend");
  assert.equal(await page.locator("#demo-finder .i").count(), 2);
  await input.press("Escape");
  assert(await opener.evaluate(el => el === document.activeElement));
  await page.keyboard.press("/");
  await input.pressSequentially("s/f");
  assert.equal(await input.inputValue(), "s/f");
  await input.fill("Minecraft");
  await input.press("ArrowDown");
  await input.press("ArrowDown");
  assert.equal(await input.getAttribute("aria-activedescendant"), "demo-finder-hits-1");
  await input.press("Enter");
  await page.waitForURL("**#notes");
  assert(await input.isHidden());
  await page.setViewportSize({ width: 320, height: 700 });
  await page.keyboard.press("Control+k");
  await page.locator("#demo-finder .chips button").last().click();
  assert.equal(await page.locator("#demo-finder .i").count(), 1);
  assert(await page.locator("#demo-finder .n").evaluate(el => el.clientWidth === 320 && el.scrollWidth === 320));
});

test("图片查看器保持像素图和 SVG 直角，键盘翻页、来源脚注与卸载", async t => {
  const { readFile } = await import("node:fs/promises");
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce", viewport: { width: 390, height: 800 } });
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.setContent(`<html class="lia-design"><article class="lia-prose">
    <img alt="badge" style="image-rendering:pixelated" data-footnote="ref">
    <img alt="logo" data-logo-bg="light" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='800' height='600'%3E%3Crect width='800' height='600'/%3E%3C/svg%3E">
    <a href="#source"><img alt="link" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="></a>
    <div class="footnote"><ol><li id="fn:ref">来源</li></ol></div></article></html>`);
  await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 88;
    canvas.height = 31;
    document.querySelector("img").src = canvas.toDataURL();
  });
  const { assets } = await import("./design-assets.mjs");
  await page.addStyleTag({ content: assets["lia-design.css"] });
  await page.addStyleTag({ path: "viewer.css" });
  const code = await readFile("viewer.js", "utf8");
  await page.addScriptTag({ type: "module", content: code + '\nwindow.disposeViewer = installImageViewer(document.querySelector("article"));' });
  const links = page.locator("a.glightbox");
  await links.first().click();
  assert.equal(await links.count(), 2);
  assert.equal(await page.locator("#ggv .cap a").getAttribute("href"), "#fn:ref");
  const size = await page.locator("#ggv figure img").boundingBox();
  assert.equal(size.width % 88, 0);
  await page.keyboard.press("ArrowRight");
  assert.equal(await page.locator("#ggv.plate .name small").textContent(), "2 / 2");
  assert(await page.locator("a.glightbox img, #ggv figure img").evaluateAll(images =>
    images.every(image => getComputedStyle(image).borderRadius === "0px")));
  await page.keyboard.press("Escape");
  await page.waitForSelector("#ggv", { state: "hidden" });
  await page.waitForSelector("a.glightbox:focus");
  await page.evaluate(() => window.disposeViewer());
  assert.equal(await page.locator("#ggv").count(), 0);
  assert.deepEqual(errors, []);
});
