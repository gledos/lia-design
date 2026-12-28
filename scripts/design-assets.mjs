import { readFile } from "node:fs/promises";

const read = path => readFile(new URL(path, import.meta.resolve("@gledos/lia-design")), "utf8");
let css = "";
for (const [, path] of (await read("index.css")).matchAll(/@import "(.+?)";/g)) {
  css += await read(path);
}
for (const [, path] of css.matchAll(/url\("(.+?\.svg)"\)/g)) {
  css = css.replace(path, "data:image/svg+xml," + encodeURIComponent(await read(path)));
}

export const assets = {
  "lia-design.css": css,
  "motion.js": await read("motion.js"),
  "finder.js": await read("finder.js"),
  "filters.js": await read("filters.js"),
  "back-top.js": await read("ggame/back-top.js"),
  "controls.js": await read("controls.js"),
  "loading-Apache-2.0.txt": await read("loading-Apache-2.0.txt")
};
