import assert from "node:assert/strict";
import test from "node:test";
import { capabilities, dossierCopy, dossierEditorialNote } from "./capabilities.ts";

function assertLocalized(value) {
  for (const locale of ["en", "es"]) assert.ok(typeof value[locale] === "string" && value[locale].trim());
}
function checkEvidence(evidence) {
  assertLocalized(evidence.label);
  assertLocalized(evidence.detail);
  if (evidence.status) assertLocalized(evidence.status);
  if (evidence.attribution) assertLocalized(evidence.attribution);
  for (const link of evidence.links) {
    assertLocalized(link.label);
    assert.match(link.href, /^(https:\/\/github\.com\/CB2104\/|#hero$)/);
  }
}

test("retains five ordered and unique capabilities and figure kinds", () => {
  assert.equal(capabilities.length, 5);
  assert.equal(new Set(capabilities.map(c => c.id)).size, 5);
  assert.equal(new Set(capabilities.map(c => c.figure.kind)).size, 5);
  assert.deepEqual(capabilities.map(c => c.chapter), ["01", "02", "03", "04", "05"]);
  assert.deepEqual(capabilities.map(c => c.figure.kind), ["interface-anatomy", "system-architecture", "connected-systems", "motion-study", "quality-gates"]);
});

test("preserves approved English headings, stacks and closing statement", () => {
  assert.equal(dossierCopy.heading.en, "Engineering in practice.");
  assert.equal(dossierCopy.intro.en, "The principles, technical capabilities, and practical decisions behind the software I build.");
  assert.deepEqual(capabilities.map(c => c.title.en), ["Frontend & Product Engineering", "Backend & Data Systems", "API & System Integration", "Motion & Creative Engineering", "Quality & Software Delivery"]);
  assert.deepEqual(capabilities.map(c => c.headline.en), ["Complex logic. Simple experiences.", "Complexity must earn its place.", "Connections need contracts.", "Expression through computation.", "Trust through verification."]);
  assert.deepEqual(capabilities.map(c => c.primaryStack), [["React", "Next.js", "TypeScript"], ["Node.js", "NestJS", "PostgreSQL"], ["REST", "Socket.IO", "Gemini API"], ["GSAP", "Motion", "Creative coding"], ["Vitest", "Playwright", "Git"]]);
  assert.equal(dossierEditorialNote.title.en, "Understand more.\nBuild better.");
  assert.equal(dossierEditorialNote.closing.en, "The goal is not to know more tools, but to know when, why, and how to use them.");
});

test("all content fields, competencies, evidence and decision text are bilingual", () => {
  for (const value of [...Object.values(dossierCopy), ...Object.values(dossierEditorialNote)]) assertLocalized(value);
  for (const c of capabilities) {
    for (const value of [c.title, c.headline, c.perspective, c.focus, c.figure.title, c.figure.reference, c.decision.title, c.decision.description, c.decision.benefit, c.decision.tradeOff]) assertLocalized(value);
    assert.equal(c.competencies.length, 3);
    for (const item of c.competencies) { assertLocalized(item.title); assertLocalized(item.detail); }
    assert.ok(c.technologies.length >= 6);
    assert.equal(new Set(c.technologies).size, c.technologies.length);
    assertLocalized(c.primaryEvidence.status);
    assert.ok(c.primaryEvidence.links.length > 0);
    checkEvidence(c.primaryEvidence);
    for (const related of c.relatedWork) checkEvidence(related);
    if (c.decision.source) { assertLocalized(c.decision.source.label); assert.match(c.decision.source.href, /^https:\/\/github\.com\/CB2104\//); }
  }
});

test("preserves the maturity and attribution of project evidence", () => {
  assert.deepEqual(capabilities.map(c => c.primaryEvidence.status.en), ["FRONTEND PROTOTYPE / MOCK API", "BACKEND PRACTICE PROJECT", "FULL-STACK PROTOTYPE", "PORTFOLIO IMPLEMENTATION", "AUTOMATED TEST IMPLEMENTATION"]);
  assert.equal(capabilities[3].primaryEvidence.links[0].href, "#hero");
  assert.match(capabilities[3].relatedWork[0].attribution.en, /JavaScript Mastery/);
  assert.ok(capabilities[3].technologies.includes("Three.js"));
  assert.ok(capabilities[3].technologies.includes("WebGL"));
});
