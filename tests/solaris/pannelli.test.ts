import { test } from "node:test";
import assert from "node:assert/strict";
import { misurePannello, MISURE_TIPICHE } from "../../src/lib/solaris/pannelli";

test("misure del pannello: da w/h, dalla scheda o tipiche", () => {
  assert.deepEqual(misurePannello({ w: 1.039, h: 2.095 }), { w: 1.039, h: 2.095 });
  assert.deepEqual(misurePannello({ specs: { dim: "2095 × 1039 × 30 mm" } }), { w: 1.039, h: 2.095 });
  assert.deepEqual(misurePannello({ w: 460 }), MISURE_TIPICHE); // i Watt non sono metri
  assert.deepEqual(misurePannello(null), MISURE_TIPICHE);
});
