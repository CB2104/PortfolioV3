import assert from "node:assert/strict";
import test from "node:test";
import { homePreviewCopy } from "./home-preview-copy.ts";
import { getEditionDay, getEditionNote, formatEditionDay } from "./edition-copy.ts";

test("Hero uses the new bilingual scene titles and names", () => {
  const { en, es } = homePreviewCopy;
  assert.deepEqual([en.hero.title, en.hero.scene02.title, en.hero.scene03.title], ["Beyond the interface.", "From problem to product.", "The decisions behind the product."]);
  assert.deepEqual([es.hero.title, es.hero.scene02.title, es.hero.scene03.title], ["Más allá de la interfaz.", "Del problema al producto.", "Las decisiones detrás del producto."]);
  assert.deepEqual(en.hero.controls.sceneNames, ["Perspective", "Engineering", "Product"]);
  assert.deepEqual(es.hero.controls.sceneNames, ["Perspectiva", "Ingeniería", "Producto"]);
  assert.equal(en.hero.scene03.description, "Explore SOKY and Mojito to see the decisions behind each project.");
  assert.equal(es.hero.scene03.description, "Explora SOKY y Mojito para conocer las decisiones detrás de cada proyecto.");
});

test("Edition dates are UTC and rotate once per day", () => {
  const day = getEditionDay(new Date("2026-11-24T23:59:59Z"));
  assert.equal(day, "2026-11-24");
  assert.equal(getEditionDay(new Date("2026-11-25T00:00:00Z")), "2026-11-25");
  for (const locale of ["en", "es"]) {
    assert.equal(getEditionNote(day, locale), getEditionNote(day, locale));
    assert.notEqual(getEditionNote(day, locale), getEditionNote("2026-11-25", locale));
    assert.equal(getEditionNote(day, locale), getEditionNote("2026-12-01", locale));
    assert.ok(formatEditionDay(day, locale).includes("2026"));
    assert.ok(getEditionNote("", locale).length > 0);
  }
});
