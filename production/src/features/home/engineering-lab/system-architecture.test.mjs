import assert from "node:assert/strict";
import test from "node:test";
import { architectureStages, architectureCopy, changeRequestStep, lastRequestStep, requestPayload, getRequestStatus } from "./system-architecture.ts";
test("pipeline preserves the conceptual request order", () => {
  assert.deepEqual(architectureStages.map(s => s.id), ["client", "controller", "validation", "application", "persistence"]);
});
test("valid request can reach persistence and cannot exceed it", () => {
  let step = 0;
  for (let i = 0; i < 10; i++) step = changeRequestStep(step, 1, "valid");
  assert.equal(step, 4);
  assert.equal(getRequestStatus(step, "valid"), "created");
  assert.equal(getRequestStatus(3, "valid"), "pending");
});
test("invalid request stops at validation and never reaches persistence", () => {
  let step = 0;
  for (let i = 0; i < 10; i++) step = changeRequestStep(step, 1, "invalid");
  assert.equal(step, 2);
  assert.equal(lastRequestStep("invalid"), 2);
  assert.equal(getRequestStatus(step, "invalid"), "rejected");
  assert.equal(getRequestStatus(1, "invalid"), "pending");
});
test("backward navigation remains bounded", () => {
  for (const scenario of ["valid", "invalid"]) {
    assert.equal(changeRequestStep(0, -1, scenario), 0);
    assert.equal(changeRequestStep(2, -1, scenario), 1);
  }
});
test("sample payloads exercise required-title validation", () => {
  assert.ok(requestPayload("valid").title.trim());
  assert.equal(requestPayload("invalid").title, "");
});
test("all figure text is bilingual and explicitly conceptual", () => {
  for (const text of [...Object.values(architectureCopy), ...architectureStages.flatMap(s => [s.title,s.responsibility,s.result])]) {
    assert.ok(text.en.trim()); assert.ok(text.es.trim());
  }
  assert.match(architectureCopy.caption.en, /not a deployed endpoint/);
});
