import { build } from "esbuild";
import { zipSync, unzipSync } from "fflate";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";

await build({
  entryPoints: ["src/main.ts"],
  bundle: true,
  format: "cjs",
  target: "es2022",
  external: ["obsidian", "@codemirror/view"],
  outfile: "main.js",
});
const { id, version } = JSON.parse(readFileSync("manifest.json"));
const entries = Object.fromEntries(
  ["main.js", "manifest.json"].map((name) => [
    `${id}/${name}`,
    readFileSync(name),
  ]),
);
mkdirSync("dist", { recursive: true });
const path = `dist/${id}-${version}.zip`;
writeFileSync(path, zipSync(entries, { mtime: new Date(2020, 0, 1) }));
const files = unzipSync(readFileSync(path));
assert.deepEqual(Object.keys(files), Object.keys(entries));
for (const key in entries) assert.ok(entries[key].equals(files[key]));
const assets = ["main.js", "manifest.json"];
for (const name of assets)
  writeFileSync(`dist/${name}`, entries[`${id}/${name}`]);
const sums = [...assets, `${id}-${version}.zip`].map(
  (name) =>
    `${createHash("sha256")
      .update(readFileSync(`dist/${name}`))
      .digest("hex")}  ${name}\n`,
);
writeFileSync("dist/SHA256SUMS", sums.join(""));
console.log(path);
