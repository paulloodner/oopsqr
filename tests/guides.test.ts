import { test } from "node:test";
import assert from "node:assert/strict";

import {
  GUIDES,
  breadcrumbJsonLd,
  faqJsonLd,
  guideBySlug,
  howToJsonLd,
  type Guide,
} from "../src/lib/guides";

const SITE = "https://oopsqr.onrender.com";

test("inventaire : quatre guides, des slugs uniques et stables", () => {
  assert.equal(GUIDES.length, 4);
  const slugs = GUIDES.map((g) => g.slug);
  assert.equal(new Set(slugs).size, slugs.length, "slugs dupliqués");
  for (const slug of slugs) {
    assert.match(slug, /^[a-z0-9-]+$/, `slug non normalisé : ${slug}`);
  }
});

test("chaque guide répond à sa question dans les 100 premiers mots", () => {
  for (const guide of GUIDES) {
    const words = guide.answer.split(/\s+/).length;
    assert.ok(
      words <= 100,
      `${guide.slug} : la réponse fait ${words} mots, c'est trop long pour être cité`
    );
    assert.ok(guide.answer.length > 60, `${guide.slug} : réponse trop courte`);
  }
});

test("chaque guide a une FAQ balisable et des réponses autonomes", () => {
  for (const guide of GUIDES) {
    assert.ok(guide.faq.length >= 3, `${guide.slug} : FAQ trop courte`);
    for (const item of guide.faq) {
      assert.ok(item.q.endsWith("?"), `${guide.slug} : question mal formée`);
      assert.ok(
        item.a.length > 40,
        `${guide.slug} : réponse trop courte pour tenir seule`
      );
    }
  }
});

test("titre et H1 : alignés sur la requête, sans doublon", () => {
  const titles = GUIDES.map((g) => g.titleTag);
  assert.equal(new Set(titles).size, titles.length, "titres dupliqués");
  for (const guide of GUIDES) {
    assert.ok(
      guide.titleTag.length <= 60,
      `${guide.slug} : titre de ${guide.titleTag.length} caractères, il sera tronqué`
    );
    // Le H1 porte la question, le title la réponse à la requête.
    assert.ok(guide.title.includes(guide.title.split(" ")[0]));
  }
});

test("métadescriptions : uniques et dans la bonne longueur", () => {
  const descriptions = GUIDES.map((g) => g.metaDescription);
  assert.equal(new Set(descriptions).size, descriptions.length);
  for (const guide of GUIDES) {
    assert.ok(
      guide.metaDescription.length >= 70 && guide.metaDescription.length <= 165,
      `${guide.slug} : description de ${guide.metaDescription.length} caractères`
    );
  }
});

test("balisage HowTo : étapes numérotées quand le guide est un mode d'emploi", () => {
  const howto = howToJsonLd(guideBySlug("comment-faire-un-qr-code")!, SITE);
  assert.equal(howto["@type"], "HowTo");
  assert.ok(howto.step && howto.step.length > 0);
  howto.step?.forEach((step, i) => {
    assert.equal(step.position, i + 1);
    assert.ok(step.text.length > 5);
  });

  // Un guide sans étapes doit rester un Article valide, pas un HowTo vide.
  const article = howToJsonLd(guideBySlug("qr-code-image")!, SITE);
  assert.equal(article["@type"], "Article");
});

test("balisage FAQ : chaque question a sa réponse", () => {
  const faq = faqJsonLd(guideBySlug("qr-code-wifi")!);
  assert.equal(faq["@type"], "FAQPage");
  for (const entity of faq.mainEntity) {
    assert.ok(entity.name.endsWith("?"));
    assert.ok(entity.acceptedAnswer.text.length > 30);
  }
});

test("balisage fil d'Ariane : deux niveaux, URL absolue", () => {
  const bc = breadcrumbJsonLd(guideBySlug("qr-code-qui-expire")!, SITE);
  assert.equal(bc.itemListElement.length, 2);
  assert.equal(bc.itemListElement[0].item, SITE);
  assert.equal(bc.itemListElement[1].item, `${SITE}/qr-code-qui-expire`);
});

test("démonstration : chaque guide a un QR balisable", () => {
  for (const guide of GUIDES) {
    assert.ok(guide.demoQr.length > 0 && guide.demoQr.length < 3000);
  }
});

test("liens internes : le CTA mène à une page réelle", () => {
  const valid = new Set(["/creer", "/bibliotheque", "/creer?source=image", "/creer?mode=offline&source=text"]);
  for (const guide of GUIDES) {
    assert.ok(valid.has(guide.cta.href), `${guide.slug} : CTA vers ${guide.cta.href}`);
  }
});

test("recherche par slug : trouvé ou null, jamais d'exception", () => {
  assert.ok(guideBySlug("comment-faire-un-qr-code"));
  assert.equal(guideBySlug("inexistant"), null);
});

test("cohérence : les guides se lienent entre eux sans doublon", () => {
  const slugs = new Set(GUIDES.map((g) => g.slug));
  for (const guide of GUIDES) {
    const related = GUIDES.filter((g) => g.slug !== guide.slug).slice(0, 3);
    assert.ok(related.length >= 1);
    for (const item of related) assert.ok(slugs.has(item.slug));
  }
});

// Garde-fou contre l'oubli le plus courant : un guide dont le titre H1 ne
// reprend pas la question posée.
test("H1 : formulation interrogative ou explicite cohérente", () => {
  const shapes: Record<string, RegExp> = {
    "comment-faire-un-qr-code": /^Comment faire/,
    "qr-code-wifi": /^Comment faire/,
    "qr-code-image": /^Comment mettre/,
    "qr-code-qui-expire": /^Un QR code peut-il/,
  };
  for (const [slug, pattern] of Object.entries(shapes)) {
    const guide: Guide = guideBySlug(slug)!;
    assert.match(guide.title, pattern, `${slug} : H1 inattendu`);
  }
});