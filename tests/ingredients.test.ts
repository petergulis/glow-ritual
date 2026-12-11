import assert from "node:assert/strict";
import test from "node:test";
import { cleanupIngredientsText } from "../lib/products/cleanup-ingredients";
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
