import { readFile, writeFile, readdir } from "node:fs/promises";
import postcss from "postcss";

const scope = ".lia-design .lia-prose";
const groups = ["links", "callouts", "code", "tables", "footnotes", "body", "tasks", "tabs"];
const read = file => readFile(new URL("../" + file, import.meta.url), "utf8");

const pageGroups = ["tags", "heading", "path", "dates", "top", "footer"];

const listingGroups = ["section-icons", "searchbar", "home", "category-listing"];

const finderGroups = ["header", "header-search", "finder"];

function finderSelector(selector) {
  const reduced = selector.startsWith("[data-gg-reduce]");
  const child = selector.replace(/^\[data-gg-reduce\]\s*/, "").replace(/^\.r\b/, "").trim();
  return ".lia-design" + (reduced ? "[data-reduce-motion]" : "") + " .lia-finder" + (child ? " " + child : "");
}

function listingSelector(selector) {
  if (selector === ".md-typeset") return ".lia-design .lia-category-listing";
  return pageSelector(selector)
    .replace(/^\.lia-design html(?:\:not\(\[data-gg-archive\]\))? /, ".lia-design ")
    .replaceAll(".wiki-directory", ".lia-directory")
    .replaceAll(".wiki-group-", ".lia-group-")
    .replaceAll(".category-listing", ".lia-category-listing")
    .replaceAll(".blog-post", ".lia-post")
    .replaceAll(".post-section", ".lia-post-section")
    .replaceAll(".post-tags", ".lia-post-tags")
    .replaceAll(".lia-button-group", ".lia-group")
    .replaceAll("[data-group=", "[data-lia-group=")
    .replaceAll("[data-gg-initial]", "[data-lia-initial]");
}

function pageSelector(selector) {
  return ".lia-design " + selector
    .replace(/^\.md-content /, "")
    .replace(/^\.md-typeset |\.md-typeset/g, "")
    .replace(/^h1/, ".lia-heading")
    .replaceAll(".gg-search ", ".lia-header-search ")
    .replaceAll(".gg-chip", ".lia-assist-chip")
    .replace(/\.(?:gg|md)-/g, ".lia-")
    .replace(".lia-top[hidden]", ".lia-top[inert]");
}

function adapt(source, kind) {
  const root = postcss.parse(source);
  root.walkComments(comment => comment.remove());
  // Fold Zensical's paired overrides into the host's color-scheme.
  const dark = "[data-md-color-scheme=slate] ";
  root.walkRules(rule => {
    if (!rule.selector.startsWith(dark)) return;
    const light = root.nodes.find(node => node.selector === rule.selector.slice(dark.length));
    rule.walkDecls(d => {
      const base = light.nodes.find(node => node.prop === d.prop);
      base.value = "light-dark(" + base.value + ", " + d.value + ")";
    });
    rule.remove();
  });
  // The Wiki hides its own search trigger on the homepage. Other hosts own their header.
  if (kind === "listing") {
    root.walkRules(/^body:has/, rule => rule.remove());
    root.walkAtRules("container", rule => {
      rule.params = rule.params.replace(/([\d.]+)rem/g, (_, n) => Number(n) * 1.25 + "rem");
    });
  }
  root.walkRules(rule => {
    if (rule.parent.name === "keyframes") return;
    rule.selectors = kind === "finder" ? rule.selectors.map(finderSelector) :
      kind === "listing" ? rule.selectors.map(listingSelector) :
      (kind === "page" || kind === "header") ? rule.selectors.map(pageSelector) : rule.selectors.map(selector => scope + " " + selector
      .replace(/^(?:(?:\[dir\]|\.js) )?\.md-typeset |^article /, "")
      .replaceAll(".md-typeset__", ".lia-table-")
      .replace(/\.footnote(?!-)/g, ":is(.footnote,.footnotes)")
      .replaceAll(".footnote-backref", ":is(.footnote-backref,[data-footnote-backref])")
      .replace("a.glightbox", ":is(a.glightbox,.post-image-zoom)")
      .replace("//ggame.gledos.science", "//gledos.science"));
    // Bare Markdown tables have no scrolling parent.
    if (rule.selector === scope + " table:not([class])") {
      rule.walkDecls("overflow", d => d.value = "auto");
    }
  });
  root.walkDecls(d => {
    d.value = d.value.replace(/([\d.]+)rem\b/g, "calc($1 * var(--lia-unit))");
  });
  return root.toString().trim()
    .replaceAll('--gg-code-face, "GG M PLUS 1 Code"', '--lia-code-face, "GG M PLUS 1 Code"')
    .replaceAll("--gg-", "--lia-").replaceAll("gg-fn", "lia-fn")
    .replaceAll("gg-bar", "lia-finder-bar").replaceAll("gg-pulse", "lia-finder-pulse")
    .replaceAll('url("shapes/', 'url("./shapes/')
    .replaceAll("--md-typeset-a-color", "--lia-link")
    .replaceAll("--md-default-bg-color", "--lia-surface")
    .replaceAll("--md-default-fg-color--light", "--lia-on-surface-variant")
    .replaceAll("--md-default-fg-color", "--lia-tab-color")
    .replace(/\n{3,}/g, "\n\n");
}

const expected = [...groups, ...pageGroups, ...listingGroups, ...finderGroups].map(name => name + ".css").sort();
const files = (await readdir(new URL("../ggame/", import.meta.url))).filter(f => f.endsWith(".css")).sort();
if (expected.join() !== files.join()) throw new Error("ggame/ 与适配分组不一致");

for (const [kind, names] of [["prose", groups], ["page", pageGroups], ["listing", listingGroups], ["finder", finderGroups]]) {
  const file = kind + ".css";
  const base = "scripts/" + kind + "-base.css";
  const output = ["/* Generated by scripts/adapt-prose.mjs. Edit ggame/ and " + base + ". */",
    (await read(base)).trim()];
  for (const name of names) {
    const path = "ggame/" + name + ".css";
    output.push("/* " + path + " */\n" + adapt(await read(path), name.startsWith("header") ? "header" : kind));
  }
  const css = output.join("\n\n") + "\n";
  if (process.argv.includes("--check")) {
    if (css !== await read(file)) throw new Error("请运行 npm run prose 并提交 " + file);
  } else {
    await writeFile(new URL("../" + file, import.meta.url), css);
  }
}
