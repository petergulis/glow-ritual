import { cleanupIngredientsText } from "./cleanup-ingredients";

export type OcrIngredientsResult = {
  text: string;
  confidence: number;
};

let workerPromise: Promise<import("tesseract.js").Worker> | null = null;

async function getWorker() {
  if (!workerPromise) {
    workerPromise = (async () => {
      const { createWorker } = await import("tesseract.js");
      // English model covers Latin INCI names; keep one reused worker.
      const worker = await createWorker("eng");
      return worker;
    })();
  }
  return workerPromise;
}

export async function recognizeIngredients(image: File | Blob): Promise<OcrIngredientsResult> {
  const worker = await getWorker();
  const result = await worker.recognize(image);
  const text = cleanupIngredientsText(result.data.text ?? "");
  return {
    text,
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
