import assert from "node:assert/strict";
import test from "node:test";
import { cartRecord, particleRecord, verificationRecord } from "./dossier-records.ts";
test("cart record retains real source reference and scope", () => { assert.match(cartRecord.href,/\/reconcile-cart\.ts$/); assert.match(cartRecord.excerpt,/INVALID_QUANTITY/); assert.match(cartRecord.excerpt,/INVALID_PRICE/); assert.match(cartRecord.limitation.en,/not a live/); });
test("architecture record distinguishes the three consumers and its limitations", () => { assert.deepEqual(particleRecord.consumers.map(c=>c.name),["Hero","About","Motion Study"]); assert.match(particleRecord.limitation.en,/not a measured/); });
test("verification record preserves dated historical count, not live results", () => { assert.equal(verificationRecord.date,"2026-11-25"); assert.equal(verificationRecord.suites.reduce((sum,s)=>sum+s.passed,0),80); assert.equal(verificationRecord.suites.reduce((sum,s)=>sum+s.total,0),80); assert.match(verificationRecord.limitation.en,/No CI run/); });
test("record text is bilingual", () => { for(const r of [cartRecord,particleRecord,verificationRecord]) for(const k of ["title","status","limitation"]) for(const locale of ["en","es"]) assert.ok(r[k][locale].trim()); });

test("particle regression case preserves audited factor, correction, date and scope", () => {
  const c = particleRecord.caseStudy;
  assert.equal(c.date, "2026-11-25");
  assert.match(c.finding.en, /audited snapshot applied a 0\.35 scene factor/);
  assert.match(c.correction.en, /removed the scene-specific multiplier/);
  assert.match(c.verification.en, /report records/);
  assert.match(particleRecord.limitation.en, /not a performance or perceptual benchmark/);
  assert.match(particleRecord.limitation.en, /not rerun/);
  for (const key of ["title", "finding", "correction", "verification"]) {
    for (const locale of ["en", "es"]) assert.ok(c[key][locale].trim());
  }
  for (const locale of ["en", "es"]) assert.ok(particleRecord.boundaries[locale].trim());
});
