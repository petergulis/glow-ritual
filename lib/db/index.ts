import Dexie, { type Table } from "dexie";

export type RoutineStatus = "done" | "skipped";

export type RoutineCompletion = {
  id: string;
  date: string;
  stepId: string;
  status: RoutineStatus;
  updatedAt: string;
};

export type ProductSource = "open-beauty-facts" | "label" | "mixed";
export type IngredientsSource = "catalog" | "label-ocr" | "label-typed" | "none";

export type ProductRecord = {
  id: string;
  barcode?: string;
  name: string;
  brand: string;
  image?: string;
  ingredientsText?: string;
  categories?: string;
  verificationStatus: "to-confirm";
  fragranceCaution: boolean;
  personalNote?: string;
  addedAt: string;
  source: ProductSource;
  ingredientsSource?: IngredientsSource;
};

export type StepLink = {
  stepId: string;
  productId: string;
};

export type LedSession = {
  id: string;
  startedAt: string;
  completedAt?: string;
  durationSeconds: number;
  note?: string;
};

export type JournalEntry = {
  id: string;
  date: string;
  skinFeel?: string;
  redness?: "none" | "mild" | "noticeable";
  notes?: string;
  tags: string[];
  photoIds: string[];
  createdAt: string;
  updatedAt: string;
};

export type PhotoRecord = {
  id: string;
  entryId: string;
  blob: Blob;
  createdAt: string;
};

export type PrefRecord = {
  key: string;
  value: string;
};

class GlowDB extends Dexie {
  completions!: Table<RoutineCompletion, string>;
  products!: Table<ProductRecord, string>;
  links!: Table<StepLink, string>;
  sessions!: Table<LedSession, string>;
  journal!: Table<JournalEntry, string>;
  photos!: Table<PhotoRecord, string>;
  prefs!: Table<PrefRecord, string>;

  constructor() {
    super("glow-ritual");
    this.version(1).stores({
      completions: "id, date, stepId",
      products: "id, barcode, addedAt",
      links: "stepId, productId",
      sessions: "id, startedAt",
      journal: "id, date, createdAt",
      photos: "id, entryId",
      prefs: "key",
    });
  }
}

let instance: GlowDB | null = null;

export function getDb() {
  if (typeof indexedDB === "undefined") {
    throw new Error("indexeddb");
  }
  if (!instance) instance = new GlowDB();
  return instance;
}

export async function readPref(key: string) {
  const row = await getDb().prefs.get(key);
  return row?.value;
}

export async function writePref(key: string, value: string) {
  await getDb().prefs.put({ key, value });
}

export async function disabledStepIds() {
  const raw = await readPref("disabledSteps");
  if (!raw) return [] as string[];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : [];
  } catch {
    return [];
  }
}

export async function setDisabledStepIds(ids: string[]) {
  await writePref("disabledSteps", JSON.stringify(ids));
}

export async function isLedHidden() {
  return (await readPref("ledHidden")) === "1";
}

export async function setLedHidden(hidden: boolean) {
  await writePref("ledHidden", hidden ? "1" : "0");
}
