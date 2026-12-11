const FRAGRANCE =
  /parfum|perfume|fragrance|aroma|essential oil|éterick|éterický olej|limonene|linalool|citronellol|geraniol|eugenol|coumarin/i;

export type NormalizedProduct = {
  code: string;
  name: string;
  brand: string;
  image?: string;
  ingredientsText?: string;
  categories?: string;
  fragranceCaution: boolean;
  hasIngredients: boolean;
  completeness?: number;
};

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export function hasFragranceCaution(ingredients?: string) {
  return ingredients ? FRAGRANCE.test(ingredients) : false;
}

export function normalizeObfProduct(raw: Record<string, unknown>): NormalizedProduct | null {
  const name = text(raw.product_name) || text(raw.product_name_en) || text(raw.product_name_sk);
  const brand = text(raw.brands);
  const code = text(raw.code) || text(raw._id);
  if (!name && !brand && !code) return null;
  const ingredients =
    text(raw.ingredients_text) || text(raw.ingredients_text_en) || text(raw.ingredients_text_sk);
  const completeness =
    typeof raw.completeness === "number" && Number.isFinite(raw.completeness)
      ? raw.completeness
      : undefined;
  return {
    code,
    name,
    brand,
    image: text(raw.image_front_small_url) || text(raw.image_front_url) || undefined,
    ingredientsText: ingredients || undefined,
    categories: text(raw.categories) || undefined,
    fragranceCaution: hasFragranceCaution(ingredients || undefined),
    hasIngredients: Boolean(ingredients),
    completeness,
  };
}
