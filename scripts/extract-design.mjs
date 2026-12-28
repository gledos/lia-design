// Manual, read-only import. No sibling checkout is required to build either site.
import { readFile } from "node:fs/promises";
import postcss from "postcss";

const source = process.argv[2];
if (!source) throw new Error("用法：node scripts/extract-design.mjs <ggame/docs/css/md3.css>");
const root = postcss.parse(await readFile(source, "utf8"));
const rename = value => value.replaceAll("--gg-", "--lia-").replaceAll("gg-focus-ring", "lia-focus-ring");
function read(selector) {
  const rule = root.nodes.find(node => node.selector === selector);
  if (!rule) throw new Error("未找到 " + selector);
  const values = new Map();
  rule.walkDecls(/^--gg-/, ({ prop, value }) => {
    // Theme-specific glyphs are handled by the host.
    if (["--gg-check", "--gg-chevron", "--gg-external"].includes(prop)) return;
    values.set(rename(prop), rename(value).replace(/([\d.]+)rem\b/g, "calc($1 * var(--lia-unit))"));
  });
  return values;
}
const base = read(":root");
const dark = read("[data-md-color-scheme=slate]");
for (const key of dark.keys()) {
  if (!base.has(key)) throw new Error("缺少浅色值 " + key);
}
console.log(`/* Generated from ggame docs/css/md3.css by scripts/extract-design.mjs. */
.lia-design {
  color-scheme: light dark;
  --lia-unit: 1.25rem;`);
for (const [key, value] of base) {
  const night = dark.get(key)?.replace(/^var\((--lia-[a-z-]*)\)$/, (_, name) => dark.get(name));
  if (night && !night.startsWith("#")) throw new Error("检查深色值 " + key);
  console.log("  " + key + ": " + (night ? "light-dark(" + value + ", " + night + ")" : value) + ";");
}
console.log(`}
.lia-design[data-theme="light"] { color-scheme: light; }
.lia-design[data-theme="dark"] { color-scheme: dark; }`);
