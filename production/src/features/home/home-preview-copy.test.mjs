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

test("About storytelling is localized with stable chapter identities", () => {
  for (const locale of ["en", "es"]) {
    const { story } = homePreviewCopy[locale].about;
    assert.deepEqual(story.chapters.map(chapter => chapter.id), ["origin", "intention", "practice"]);
    assert.ok(story.chapters.every(chapter => chapter.label && chapter.title && chapter.description));
    assert.ok(story.resumeLabel && story.viewResume && story.downloadResume && story.newTab && story.continueToContact);
  }
});


test("About résumé CTA is localized and no longer exposes a local vibration selector", () => {
  assert.equal(homePreviewCopy.en.about.story.resumeLabel, "Professional profile");
  assert.equal(homePreviewCopy.es.about.story.resumeLabel, "Perfil profesional");
  assert.equal(homePreviewCopy.en.about.story.viewResume, "View résumé");
  assert.equal(homePreviewCopy.es.about.story.viewResume, "Ver currículum");
  for (const locale of ["en", "es"]) {
    assert.equal("haptics" in homePreviewCopy[locale].about.story, false);
  }
});

test("About preserves the approved bilingual editorial narrative V2", () => {
  const expected = {
    "en": {
      "lead": "I'm a full-stack developer with a frontend focus and a curiosity for how people experience technology.",
      "titles": [
        "Curiosity came first.",
        "Understand before building.",
        "Build. Learn. Refine."
      ],
      "descriptions": [
        "While studying medicine, I built interactive flashcards to review procedures and medications. Solving a need of my own showed me what software could do.",
        "Before writing code, I try to understand what people need to accomplish. I build interfaces that make complex tasks clearer without adding unnecessary friction.",
        "I turn ideas into working software, share early versions and learn through feedback. When I get stuck, I communicate what I've tried and use what I learn to improve."
      ]
    },
    "es": {
      "lead": "Soy desarrollador fullstack con foco en frontend y curiosidad por cómo las personas interactúan con la tecnología.",
      "titles": [
        "La curiosidad fue el comienzo.",
        "Entender antes de construir.",
        "Construir. Aprender. Mejorar."
      ],
      "descriptions": [
        "Mientras estudiaba Medicina, creé tarjetas interactivas para repasar procedimientos y medicamentos. Resolver una necesidad propia me mostró el potencial del software.",
        "Antes de escribir código, busco comprender qué necesitan hacer las personas. Construyo interfaces que simplifican tareas complejas sin añadir fricción innecesaria.",
        "Transformo ideas en software funcional, comparto versiones tempranas y aprendo del feedback. Cuando encuentro dificultades, comunico lo que he intentado y aprovecho lo aprendido para mejorar."
      ]
    }
  };
  for (const locale of ["en", "es"]) {
    const { about } = homePreviewCopy[locale];
    assert.equal(about.story.title, locale === "en" ? "Human by design." : "Humano por diseño.");
    assert.equal(about.lead, expected[locale].lead);
    assert.deepEqual(about.story.chapters.map(chapter => chapter.title), expected[locale].titles);
    assert.deepEqual(about.story.chapters.map(chapter => chapter.description), expected[locale].descriptions);
  }
});
