import assert from "node:assert/strict";
import { readFileSync as read } from "node:fs";
import { createHash } from "node:crypto";
import { unzipSync } from "fflate";
const { id, version, minAppVersion } = JSON.parse(read("manifest.json"));
assert.equal(id, "search-navigation");
assert.match(version, /^\d+\.\d+\.\d+$/);
assert.equal(version, JSON.parse(read("package.json")).version);
assert.equal(minAppVersion, JSON.parse(read("versions.json"))[version]);
if (process.env.RELEASE_TAG) assert.equal(process.env.RELEASE_TAG, version);
const zip = `${id}-${version}.zip`;
const entries = unzipSync(read(`dist/${zip}`));
const runtime = ["main.js", "manifest.json"];
assert.deepEqual(
  Object.keys(entries),
  runtime.map((name) => `${id}/${name}`),
);
for (const name of runtime) {
  assert.ok(read(name).equals(read(`dist/${name}`)));
  assert.ok(read(name).equals(entries[`${id}/${name}`]));
}
const sums = [...runtime, zip]
  .map(
    (name) =>
      `${createHash("sha256")
        .update(read(`dist/${name}`))
        .digest("hex")}  ${name}\n`,
  )
  .join("");
assert.equal(read("dist/SHA256SUMS", "utf8"), sums);
console.log(`Verified ${id} ${version}`);
