const START_RE =
  /(?:^|[\n\r])\s*((?:ingredients?(?:\s+list)?|list\s+of\s+ingredients|zloženie|zlozenie|inci|composition|sostav|bestandteile|ingr[eé]dients?)\s*[:.\-–]?)\s*/i;

const STOP_RE =
  /(?:^|[\n\r])\s*(?:directions?|how\s+to\s+use|mode\s+d['’]?emploi|použitie|pouzitie|návod|navod|warnings?|upozornenie|caution|storage|uchovávanie|uchovavanie|made\s+in|vyrobené|vyrobene|distributor|manufactur|net\s*wt|net\s*content|obsah|period\s+after\s+opening|\bpao\b|best\s+before|expir|for\s+external\s+use|keep\s+out)\b/i;

const INCI_HINT =
  /\b(aqua|water|glycerin|glycerine|parfum|fragrance|dimethicone|tocopherol|niacinamide|retinol|hyaluronic|sodium|acid|extract|oil|cera|alcohol)\b/i;

/** Keep only the ingredients block when OCR also read marketing / usage text. */
export function extractIngredientsSection(raw: string): string {
  const text = raw.replace(/\r\n/g, "\n").replace(/\u00a0/g, " ");
  const start = START_RE.exec(text);
  if (start && start.index !== undefined) {
    const from = start.index + start[0].length;
    const rest = text.slice(from);
    const stop = STOP_RE.exec(rest);
    const body = (stop ? rest.slice(0, stop.index) : rest).trim();
    if (body.length >= 8) return body;
  }

  // No clear heading: keep the densest comma-heavy block that looks like INCI.
  const blocks = text
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);
  let best = "";
  let bestScore = 0;
  for (const block of blocks) {
    const commas = (block.match(/,/g) ?? []).length;
    const hint = INCI_HINT.test(block) ? 3 : 0;
    const score = commas * 2 + hint + Math.min(block.length / 40, 5);
    if (commas >= 2 && score > bestScore) {
      best = block;
      bestScore = score;
    }
  }
  if (best) return best;
  return text.trim();
}

/** Clean OCR / pasted INCI text before the user edits or saves it. */
export function cleanupIngredientsText(raw: string): string {
  let text = extractIngredientsSection(raw);
  // Join hyphenated line breaks common on curved packaging OCR.
  text = text.replace(/(\w)-\n(\w)/g, "$1$2");
  text = text.replace(/\n+/g, " ");
  text = text.replace(
    /^(ingredients?(?:\s+list)?|list\s+of\s+ingredients|zloženie|zlozenie|inci|composition|sostav|bestandteile)\s*[:.\-–]?\s*/i,
    "",
  );
  text = text.replace(/\s*,\s*/g, ", ");
  text = text.replace(/\s{2,}/g, " ").trim();
  // Drop leftover non-INCI prose tails after a long ingredient run.
  text = text.replace(
    /(?:,\s*)?(?:directions?|how to use|použitie|návod|warnings?|upozornenie).*$/i,
    "",
  );
  return text.replace(/^,\s*/, "").replace(/,\s*$/, "").trim();
}
