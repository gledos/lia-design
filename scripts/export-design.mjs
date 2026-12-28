import { cp, mkdir, writeFile } from "node:fs/promises";
import { assets } from "./design-assets.mjs";

const target = "dist/lia-design";
await mkdir(target, { recursive: true });
for (const [name, contents] of Object.entries(assets)) {
  await writeFile(target + "/" + name, contents);
}
console.log("已导出 " + target);

await cp("ggame", "dist/ggame", { recursive: true });
await cp("viewer", target + "/viewer", { recursive: true });
for (const file of ["viewer.js", "viewer.css"]) await cp(file, target + "/" + file);
