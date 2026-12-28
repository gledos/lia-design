import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import postcss from "postcss";
import { installMotion } from "@gledos/lia-design/motion";

const entry = import.meta.resolve("@gledos/lia-design");
const read = url => readFile(new URL(url, entry), "utf8");

test("组件不依赖宿主主题，局部变量、图标和样式入口完整", async () => {
  const parts = [...(await read("index.css")).matchAll(/@import "(.+?)";/g)].map(m => m[1]);
  assert.deepEqual(parts, ["./tokens.css", "./components.css", "./prose.css", "./page.css", "./listing.css", "./finder.css", "./motion.css", "./controls.css"]);
  const css = (await Promise.all(parts.map(read))).join("\n");
  assert.doesNotMatch(css, /--(?:gg|md)-|\.md-typeset|data-md-color/);
  const root = postcss.parse(css);
  root.walkRules(rule => {
    if (rule.parent.name === "keyframes") return;
    for (const selector of rule.selectors) assert.ok(selector.startsWith(".lia-design"), selector);
  });
  const declared = new Set(["--lia-diameter", "--lia-x", "--lia-y"]);
  root.walkDecls(/^--/, d => declared.add(d.prop));
  for (const [, prop] of css.matchAll(/var\((--[\w-]+)/g)) assert.ok(declared.has(prop), prop);
  for (const [, path] of css.matchAll(/url\("(\.\/.+?\.svg)"\)/g)) await access(new URL(path, entry));
  assert.equal(typeof installMotion, "function");
});

test("配色、字阶、状态层和动效与提取基准一致", async () => {
  const values = new Map();
  postcss.parse(await read("tokens.css")).walkDecls(/^--lia-/, decl => values.set(decl.prop, decl.value));
  assert.equal(values.get("--lia-primary"), "light-dark(#3d5f90, #a8c8ff)");
  assert.equal(values.get("--lia-unit"), "1.25rem");
  assert.equal(values.get("--lia-font-body-l"), "calc(.8 * var(--lia-unit))");
  assert.equal(values.get("--lia-state-hover"), "color-mix(in srgb, currentcolor 8%, transparent)");
  assert.equal(values.get("--lia-motion-shape"), ".35s var(--lia-ease-spatial)");
});

test("静态导出内嵌图形，脚本没有框架依赖", async () => {
  const { assets } = await import("./design-assets.mjs");
  const css = assets["lia-design.css"];
  assert.doesNotMatch(css, /@import|url\("\.\//);
  assert.equal(css.match(/data:image\/svg\+xml/g).length, 17);
  assert.doesNotMatch(assets["motion.js"], /^import /m);
  assert.match(assets["loading-Apache-2.0.txt"], /Apache License/);
});

test("加载提示可延后、展开和主动隐藏，旧请求不会清除下一次加载", async t => {
  const { beginLoading } = await import("@gledos/lia-design/motion");
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const node = () => {
    const attrs = new Map();
    return { attrs, setAttribute: (k,v) => attrs.set(k,v), removeAttribute: k => attrs.delete(k) };
  };
  const indicator = node(), region = node();
  const first = beginLoading(indicator, { region });
  t.mock.timers.tick(179);
  assert.equal(indicator.hidden, true);
  first.finish();
  t.mock.timers.tick(850);
  assert.equal(indicator.hidden, true);
  const old = beginLoading(indicator, { region });
  const controller = new AbortController();
  const current = beginLoading(indicator, { region, signal: controller.signal });
  t.mock.timers.tick(180);
  old.finish();
  assert.equal(indicator.hidden, false);
  assert.equal(indicator.attrs.has("data-expanded"), false);
  t.mock.timers.tick(620);
  assert.equal(indicator.attrs.has("data-expanded"), true);
  current.dismiss();
  assert.equal(indicator.hidden, true);
  assert.equal(region.attrs.get("aria-busy"), "true");
  controller.abort();
  assert.equal(region.attrs.has("aria-busy"), false);
});

test("搜索复用 Wiki 的短语、标签和排除词语法", async () => {
  const { createFinderIndex } = await import("@gledos/lia-design/finder");
  const find = createFinderIndex([
    { title: "记录", category: "工具", summary: "Game Boy", tags: ["软件"] },
    { title: "Game Boy", category: "游戏", summary: "历史", tags: ["历史"] }
  ]);
  assert.equal(find("“game boy”").items[0].title, "Game Boy");
  assert.deepEqual(find("＃软件 -历史").items.map(row => row.title), ["记录"]);
  assert.equal(find('game -#软件').items.length, 1);
  assert.equal(find('game -"Game Boy"').items.length, 0);
});
