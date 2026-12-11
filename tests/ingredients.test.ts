import assert from "node:assert/strict";
import test from "node:test";
import { cleanupIngredientsText, extractIngredientsSection } from "../lib/products/cleanup-ingredients";
import { hasFragranceCaution, normalizeObfProduct } from "../lib/products/normalize";

test("cleanup strips Ingredients prefix and joins hyphenated lines", () => {
  assert.equal(
    cleanupIngredientsText("Ingredients: Aqua, Glycerin, Niacinamide"),
    "Aqua, Glycerin, Niacinamide",
  );
  assert.equal(
    cleanupIngredientsText("Zloženie: Aqua, Glycerin"),
    "Aqua, Glycerin",
  );
  assert.equal(
    cleanupIngredientsText("Aqua, Glyc-\nerin, Parfum"),
    "Aqua, Glycerin, Parfum",
  );
});

test("extract keeps only the ingredients block from a full label OCR", () => {
  const raw = [
    "GLOW CREAM 50 ml",
    "Dermatologically tested",
    "Ingredients: Aqua, Glycerin, Niacinamide, Parfum",
    "Directions: Apply morning and evening",
    "Made in France",
  ].join("\n");
  assert.equal(
    extractIngredientsSection(raw),
    "Aqua, Glycerin, Niacinamide, Parfum",
  );
  assert.equal(
    cleanupIngredientsText(raw),
    "Aqua, Glycerin, Niacinamide, Parfum",
  );
});

test("extract recognizes Slovak zlozenie heading", () => {
  const raw = "Denný krém\nZloženie: Aqua, Cetearyl Alcohol, Tocopherol\nUpozornenie: Len na vonkajšie použitie";
  assert.match(cleanupIngredientsText(raw), /Aqua, Cetearyl Alcohol, Tocopherol/);
  assert.doesNotMatch(cleanupIngredientsText(raw), /Upozornenie|Denný/);
});

test("normalize marks missing ingredients and fragrance from text only", () => {
  const withIng = normalizeObfProduct({
    product_name: "Cream",
    brands: "Example",
    code: "12345678",
    ingredients_text: "Aqua, Parfum",
    completeness: 0.8,
  });
  const without = normalizeObfProduct({
    product_name: "Cream",
    brands: "Example",
    code: "12345678",
  });
  assert.equal(withIng?.hasIngredients, true);
  assert.equal(withIng?.fragranceCaution, true);
  assert.equal(withIng?.completeness, 0.8);
  assert.equal(without?.hasIngredients, false);
  assert.equal(without?.fragranceCaution, false);
  assert.equal(hasFragranceCaution("Aqua, Linalool"), true);
  assert.equal(hasFragranceCaution("Aqua, Glycerin"), false);
});
