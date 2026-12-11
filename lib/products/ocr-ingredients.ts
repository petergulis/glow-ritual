import { cleanupIngredientsText } from "./cleanup-ingredients";
import {
  DEFAULT_INGREDIENTS_CROP,
  preprocessIngredientsImage,
  type NormalizedCrop,
} from "./ocr-preprocess";

export type OcrIngredientsResult = {
  text: string;
  confidence: number;
  rawText: string;
};

const CHAR_WHITELIST =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 ,.-()/&'%+:;";

let workerPromise: Promise<import("tesseract.js").Worker> | null = null;

async function getWorker() {
  if (!workerPromise) {
    workerPromise = (async () => {
      const { createWorker, PSM } = await import("tesseract.js");
      // Latin INCI names; one reused worker.
      const worker = await createWorker("eng");
      await worker.setParameters({
        tessedit_pageseg_mode: PSM.SINGLE_BLOCK,
        tessedit_char_whitelist: CHAR_WHITELIST,
        preserve_interword_spaces: "1",
        user_defined_dpi: "300",
      });
      return worker;
    })();
  }
  return workerPromise;
}

export async function recognizeIngredients(
  image: File | Blob,
  crop: NormalizedCrop = DEFAULT_INGREDIENTS_CROP,
): Promise<OcrIngredientsResult> {
  const prepared = await preprocessIngredientsImage(image, crop);
  const worker = await getWorker();
  const result = await worker.recognize(prepared);
  const rawText = result.data.text ?? "";
  const text = cleanupIngredientsText(rawText);
  return {
    text,
    rawText,
    confidence: typeof result.data.confidence === "number" ? result.data.confidence : 0,
  };
}

export async function disposeIngredientsOcr() {
  if (!workerPromise) return;
  const pending = workerPromise;
  workerPromise = null;
  try {
    const worker = await pending;
    await worker.terminate();
  } catch {
    // Worker may already be gone after a failed create.
  }
}
