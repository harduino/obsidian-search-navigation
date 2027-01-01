import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { next, Steps } from "../src/navigation.ts";
import { ranges, snapshot } from "../src/search.ts";

const data = ["A", "B"].map((name) => {
  const file = { path: `demo/${name}.md`, extension: "md" };
  const content = readFileSync(`demo-vault/${file.path}`, "utf8").replaceAll(
    "\r\n",
    "\n",
  );
  return { file, content, result: match(file, content) };
});
function match(file, text) {
  return {
    content: Array.from(text.matchAll(/узел/g), (m) => [m.index, m.index + 4]),
  };
}
function view() {
  return {
    getQuery: () => "path:demo узел",
    matchingCase: false,
    searchQuery: { query: "path:demo узел", caseSensitive: false, match },
    dom: {
      working: false,
      sortOrder: "alphabetical",
      vChildren: { children: data.slice() },
    },
  };
}
const { hits, order } = snapshot(view(), new Map(), () => true);
const at = (i) => ({ ...hits[i], order });
test("first, last, direction changes and wrap", () => {
  assert.deepEqual(
    hits.map((h) => h.from),
    [3, 10, 19, 10],
  );
  assert.equal(next(hits, undefined, 1), hits[0]);
  assert.equal(next(hits, undefined, -1), hits[3]);
  for (let i = 0; i < 4; i++)
    for (const d of [1, -1])
      assert.equal(next(hits, at(i), d), hits[(i + 4 + d) % 4]);
});
test("UTF-16 CRLF and shuffled pairs", () => {
  const text = data[0].content.replaceAll("\n", "\r\n");
  assert.deepEqual(
    ranges(order[0], text, match(null, text).content.reverse()),
    hits.slice(0, 3),
  );
});
test("replace A2 in unsaved buffer, continue both ways", () => {
  const text = data[0].content.replace("и узел", "и объект большого размера");
  const s = snapshot(view(), new Map([[order[0], text]]), () => true);
  const a3 = next(s.hits, { ...at(1), removed: true }, 1);
  assert.equal(a3.from, text.lastIndexOf("узел"));
  assert.deepEqual(next(s.hits, { ...a3, order }, 1), hits[3]);
  assert.deepEqual(next(s.hits, { ...a3, order }, -1), hits[0]);
});
test("deleted file, metadata, empty, sorted groups", () => {
  const v = view();
  v.dom.vChildren.children.reverse();
  assert.deepEqual(snapshot(v, new Map(), () => true).hits[0], hits[3]);
  assert.deepEqual(
    next(snapshot(v, new Map(), (f) => f === order[1]).hits, at(0), 1),
    hits[3],
  );
  v.dom.vChildren.children = [{ ...data[0], result: { filename: [[0, 1]] } }];
  assert.equal(
    next(snapshot(v, new Map(), () => true).hits, undefined, 1),
    undefined,
  );
});
test("pending, changed query, incompatible fields", () => {
  const v = view(),
    read = () => snapshot(v, new Map(), () => true);
  v.dom.working = true;
  assert.throws(read, /Wait for/);
  v.dom.working = false;
  v.searchQuery.query = "new";
  assert.throws(read, /Wait for/);
  v.getQuery = () => "";
  assert.throws(read, /Enter/);
  v.getQuery = () => "new";
  v.dom = {};
  assert.throws(read, /incompatible/);
  assert.throws(() => ranges(null, "x", [[0, 2]]));
});
test("long collapsed groups without rendered nodes", () => {
  const v = view(),
    content = "узел ".repeat(5000);
  v.dom.vChildren.children = [
    { ...data[0], collapsed: true, content, result: match(null, content) },
  ];
  assert.equal(snapshot(v, new Map(), () => true).hits.length, 5000);
});
test("new request invalidates in-flight and pending steps; rapid presses serialize", async () => {
  const steps = new Steps(),
    log = [];
  const gate = Promise.withResolvers();
  steps.add(async (valid) => {
    log.push("open");
    await gate.promise;
    if (valid()) log.push("focus");
  }, assert.fail);
  steps.add(async () => log.push("obsolete"), assert.fail);
  await Promise.resolve();
  steps.cancel();
  gate.resolve();
  await Promise.all(
    [1, 2, 3].map((i) =>
      steps.add(async () => {
        log.push(i);
        await Promise.resolve();
        log.push(-i);
      }, assert.fail),
    ),
  );
  assert.deepEqual(log, ["open", 1, -1, 2, -2, 3, -3]);
});
