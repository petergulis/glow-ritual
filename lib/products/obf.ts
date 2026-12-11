import { normalizeObfProduct, type NormalizedProduct } from "./normalize";

const USER_AGENT = "GlowRitual/1.0 (personal skincare companion)";

async function readJson(url: string) {
  const response = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(10000),
    cache: "no-store",
    redirect: "follow",
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("obf");
  return (await response.json()) as Record<string, unknown>;
}

function sortByIngredients(products: NormalizedProduct[]) {
  return [...products].sort((a, b) => Number(b.hasIngredients) - Number(a.hasIngredients));
}

export async function searchObf(query: string): Promise<NormalizedProduct[]> {
  const url = new URL("https://world.openbeautyfacts.org/cgi/search.pl");
  url.searchParams.set("search_terms", query);
  url.searchParams.set("search_simple", "1");
  url.searchParams.set("action", "process");
  url.searchParams.set("json", "1");
  url.searchParams.set("page_size", "12");
  const data = await readJson(url.toString());
  const products = Array.isArray(data?.products) ? data.products : [];
  const normalized = products
    .map((item) =>
      item && typeof item === "object" ? normalizeObfProduct(item as Record<string, unknown>) : null,
    )
    .filter((item): item is NormalizedProduct => item !== null && Boolean(item.name || item.brand));
  return sortByIngredients(normalized);
}

export async function barcodeObf(code: string): Promise<NormalizedProduct | null> {
  const fields = [
    "code",
    "product_name",
    "product_name_en",
    "product_name_sk",
    "brands",
    "image_front_small_url",
    "image_front_url",
    "ingredients_text",
    "ingredients_text_en",
    "ingredients_text_sk",
    "categories",
    "completeness",
  ].join(",");
  const data = await readJson(
    `https://world.openbeautyfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${fields}`,
  );
  if (!data || data.status === 0 || !data.product || typeof data.product !== "object") return null;
  return normalizeObfProduct({
    ...(data.product as Record<string, unknown>),
    code: typeof data.code === "string" ? data.code : code,
  });
}
