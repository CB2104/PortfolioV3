import assert from "node:assert/strict";
import test from "node:test";
import { anatomyCopy, changeQuantity, demoProduct, deriveSubtotalCents, initialQuantity, maxQuantity } from "./interface-anatomy.ts";

test("initial quantity has a derived integer-cent subtotal", () => {
  assert.equal(initialQuantity, 2);
  assert.equal(deriveSubtotalCents(initialQuantity, demoProduct), 2400);
});
test("quantity changes remain within demo boundaries", () => {
  assert.equal(changeQuantity(0, -1), 0);
  assert.equal(changeQuantity(maxQuantity, 1), maxQuantity);
  assert.equal(changeQuantity(2, 1), 3);
  assert.equal(changeQuantity(2, -1), 1);
});
test("all allowed quantities derive a subtotal from the typed product", () => {
  for (let quantity = 0; quantity <= maxQuantity; quantity++) {
    assert.equal(deriveSubtotalCents(quantity, demoProduct), quantity * demoProduct.unitPriceCents);
  }
  assert.equal(deriveSubtotalCents(3, { ...demoProduct, unitPriceCents: 1299 }), 3897);
});
test("figure copy is bilingual and explicitly illustrative", () => {
  for (const text of Object.values(anatomyCopy)) {
    assert.ok(text.en.trim());
    assert.ok(text.es.trim());
  }
  assert.match(anatomyCopy.caption.en, /not project data/);
  assert.match(anatomyCopy.caption.es, /no datos de un proyecto/);
});
