import assert from "node:assert/strict";
import test from "node:test";
import { normalizeObfProduct } from "../lib/products/normalize";
import { isWithinWindow, localDateKey } from "../lib/utils/date";

test("local date follows Europe/Bratislava, not UTC midnight", () => {
  assert.equal(localDateKey(new Date("2026-12-10T23:30:00Z")), "2026-12-11");
  assert.equal(localDateKey(new Date("2026-06-11T21:30:00Z")), "2026-06-11");
  assert.equal(localDateKey(new Date("2026-06-11T22:30:00Z")), "2026-06-12");
});

test("reminder window starts at the chosen time and does not wrap overnight", () => {
  assert.equal(isWithinWindow("08:00", "08:00", 45), true);
  assert.equal(isWithinWindow("08:45", "08:00", 45), true);
  assert.equal(isWithinWindow("08:46", "08:00", 45), false);
  assert.equal(isWithinWindow("07:59", "08:00", 45), false);
  assert.equal(isWithinWindow("00:10", "23:50", 45), false);
});

test("fragrance caution uses ingredient text only", () => {
  const withParfum = normalizeObfProduct({
    product_name: "Cream",
    brands: "Example",
    code: "12345678",
    ingredients_text: "Aqua, Parfum, Glycerin",
    categories: "face",
  });
  const plain = normalizeObfProduct({
    product_name: "Cream",
    brands: "Example",
    code: "12345678",
    ingredients_text: "Aqua, Glycerin",
  });
  const missing = normalizeObfProduct({
    product_name: "Cream",
    brands: "Example",
    code: "12345678",
    categories: "parfum",
  });
  assert.equal(withParfum?.fragranceCaution, true);
  assert.equal(plain?.fragranceCaution, false);
  assert.equal(missing?.ingredientsText, undefined);
  assert.equal(missing?.fragranceCaution, false);
});
