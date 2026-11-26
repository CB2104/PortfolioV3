import assert from "node:assert/strict";
import test from "node:test";
import { qualityGates, qualityGatesCopy } from "./quality-gates.ts";

test("conceptual pipeline keeps four stable ordered gates", () => {
  assert.deepEqual(qualityGates.map(gate => gate.id), ["types", "tests", "browser", "build"]);
  assert.deepEqual(qualityGates.map(gate => gate.title.en), ["Type Checking", "Automated Tests", "Browser Verification", "Production Build"]);
});
test("each gate provides bilingual criteria and explicit limitations", () => {
  for (const gate of qualityGates) {
    assert.ok(gate.example.trim());
    assert.ok(gate.checks.length > 0);
    for (const copy of [gate.title, gate.purpose, gate.limitation, ...gate.checks]) {
      assert.ok(copy.en.trim());
      assert.ok(copy.es.trim());
    }
  }
  for (const copy of Object.values(qualityGatesCopy)) {
    assert.ok(copy.en.trim()); assert.ok(copy.es.trim());
  }
});
test("the report is conceptual, not fabricated execution evidence", () => {
  assert.match(qualityGatesCopy.noRun.en, /Not executed/);
  assert.match(qualityGatesCopy.noRun.es, /No ejecutado/);
  assert.match(qualityGatesCopy.caption.en, /not recorded test results/);
  for (const gate of qualityGates) {
    for (const key of ["status", "passed", "score", "result", "duration"]) assert.equal(key in gate, false);
  }
});
