import test from "node:test";
import assert from "node:assert/strict";
import { watchVisibility } from "../src/visibility.ts";

function fixture() {
  const win = new EventTarget();
  let pending;
  win.setTimeout = (fn) => (pending = fn);
  win.clearTimeout = () => (pending = undefined);
  const selection = { main: { from: 10 }, eq: (s) => s === selection };
  const cm = {
    state: { doc: {}, selection },
    dom: { isConnected: true, ownerDocument: { defaultView: win } },
    scrollDOM: {
      getBoundingClientRect: () => ({ top: 100, bottom: 600, height: 500 }),
    },
    coordsAtPos: () => ({ top: 700, bottom: 720 }),
  };
  const f = { win, cm, active: true, corrections: 0, tick: () => pending?.() };
  f.cancel = watchVisibility(
    cm,
    () => f.active,
    () => f.corrections++,
  );
  return f;
}

test("correct a late viewport reset only once", () => {
  const f = fixture();
  f.tick();
  f.tick();
  assert.equal(f.corrections, 1);
});

test("leave visible matches, user input and obsolete jumps alone", () => {
  for (const change of [
    (f) => (f.cm.coordsAtPos = () => ({ top: 200, bottom: 220 })),
    (f) => f.win.dispatchEvent(new Event("wheel")),
    (f) => (f.cm.state.doc = {}),
    (f) => (f.cm.state.selection = {}),
    (f) => (f.active = false),
    (f) => f.cancel(),
  ]) {
    const f = fixture();
    change(f);
    f.tick();
    assert.equal(f.corrections, 0);
  }
});
