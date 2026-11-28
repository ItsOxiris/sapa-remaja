// Visual reflection must describe facial MOVEMENT only — never emotion/mental-state labels.
import { test } from "node:test";
import assert from "node:assert/strict";
import { observe, nextSteps, FORBIDDEN_WORDS } from "../lib/face-patterns.ts";

const cases = [
  {},
  { mouthSmileLeft: 0.8, mouthSmileRight: 0.7 },
  { browDownLeft: 0.6, browDownRight: 0.5 },
  { browInnerUp: 0.7 },
  { eyeSquintLeft: 0.7, eyeSquintRight: 0.7, eyeBlinkLeft: 0.5, eyeBlinkRight: 0.5 },
  { mouthSmileLeft: 0.9, mouthSmileRight: 0.9, browDownLeft: 0.9, browDownRight: 0.9, browInnerUp: 0.9, eyeSquintLeft: 0.9, eyeSquintRight: 0.9 },
];

test("observations never contain emotion or mental-state words", () => {
  for (const b of cases) {
    for (const o of observe(b)) {
      const text = (o.seen + " " + o.prompt).toLowerCase();
      for (const w of FORBIDDEN_WORDS) assert.ok(!text.includes(w), `"${w}" in: ${text}`);
    }
  }
});

test("at most two observations, relaxed fallback when nothing stands out", () => {
  assert.equal(observe({})[0].key, "relaxed");
  assert.ok(observe(cases[5]).length <= 2);
  assert.equal(observe(cases[1])[0].key, "smile");
});

test("support is always offered in next steps", () => {
  for (const f of [null, "Sedih", "Cemas", "Senang", "apa saja"]) {
    assert.ok(nextSteps(f, null).some((s) => s.href === "/dukungan"));
  }
});
