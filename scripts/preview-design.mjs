import { readFile, mkdir, writeFile } from "node:fs/promises";
import { assets } from "./design-assets.mjs";

const read = file => readFile(new URL(file, import.meta.url), "utf8");
const template = await read("./design-preview.html");
const slots = {
  ...JSON.parse(await read("./fixtures.json")),
  css: assets["lia-design.css"],
  finder: assets["finder.js"],
  backtop: assets["back-top.js"],
  motion: assets["motion.js"], filters: assets["filters.js"], controls: assets["controls.js"]
};
const output = template.replace(/<!-- (\w+) -->/g, (_, key) => {
  if (!Object.hasOwn(slots, key)) throw new Error("未知预览占位符 " + key);
  return slots[key];
});
await mkdir("dist", { recursive: true });
await writeFile("dist/index.html", output);
console.log("已生成 dist/index.html");
