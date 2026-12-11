/** Clean OCR / pasted INCI text before the user edits or saves it. */
export function cleanupIngredientsText(raw: string): string {
  let text = raw.replace(/\r\n/g, "\n").replace(/\u00a0/g, " ");
  // Join hyphenated line breaks common on curved packaging OCR.
  text = text.replace(/(\w)-\n(\w)/g, "$1$2");
  text = text.replace(/\n+/g, " ");
  text = text.replace(
    /^(ingredients?|zloženie|zlozenie|sostav|composition|inci)\s*[:.\-–]?\s*/i,
    "",
  );
  text = text.replace(/\s*,\s*/g, ", ");
  text = text.replace(/\s{2,}/g, " ").trim();
  return text.replace(/^,\s*/, "").replace(/,\s*$/, "").trim();
}
