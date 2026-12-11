import { put, get } from "@vercel/blob";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { isTimeZone } from "../utils/date";
import type { ReminderKind, ReminderLang } from "./copy";

export type PushSubscriptionRecord = {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  lang: ReminderLang;
  morningEnabled: boolean;
  morningTime: string;
  eveningEnabled: boolean;
  eveningTime: string;
  ledEnabled: boolean;
  ledDays: number[];
  ledTime: string;
  timezone: string;
  sent: string[];
};

export type PushStore = {
  subscriptions: PushSubscriptionRecord[];
};

const FILE = path.join(process.cwd(), "data", "push-store.json");
const BLOB_PATH = "glow-ritual/push-store.json";
const MAX_SUBSCRIPTIONS = 20;

let queue: Promise<unknown> = Promise.resolve();

export function storeMode(): "file" | "blob" | "unavailable" {
  if (process.env.VERCEL === "1") {
    return process.env.BLOB_READ_WRITE_TOKEN ? "blob" : "unavailable";
  }
  return "file";
}

export function emptyStore(): PushStore {
  return { subscriptions: [] };
}

async function readStore(): Promise<PushStore> {
  const mode = storeMode();
  if (mode === "unavailable") throw new Error("unavailable");
  if (mode === "file") {
    try {
      const raw = await readFile(FILE, "utf8");
      return parseStore(raw);
    } catch {
      return emptyStore();
    }
  }
  const blob = await get(BLOB_PATH, { access: "private", useCache: false });
  if (!blob) return emptyStore();
  const raw = await new Response(blob.stream).text();
  return parseStore(raw);
}

async function writeStore(store: PushStore) {
  const mode = storeMode();
  const body = JSON.stringify(store);
  if (mode === "file") {
    await mkdir(path.dirname(FILE), { recursive: true });
    await writeFile(FILE, body, "utf8");
    return;
  }
  if (mode === "blob") {
    await put(BLOB_PATH, body, {
      access: "private",
      allowOverwrite: true,
      contentType: "application/json",
      cacheControlMaxAge: 60,
    });
  }
}

function parseStore(raw: string): PushStore {
  try {
    const parsed = JSON.parse(raw) as PushStore;
    if (!parsed || !Array.isArray(parsed.subscriptions)) return emptyStore();
    return {
      subscriptions: parsed.subscriptions.filter(
        (item) => item && typeof item.endpoint === "string" && item.keys,
      ),
    };
  } catch {
    return emptyStore();
  }
}

export function withStore<T>(mutator: (store: PushStore) => Promise<T> | T): Promise<T> {
  const run = queue.then(async () => {
    const store = await readStore();
    const result = await mutator(store);
    await writeStore(store);
    return result;
  });
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export function upsertSubscription(store: PushStore, next: PushSubscriptionRecord) {
  const index = store.subscriptions.findIndex((item) => item.endpoint === next.endpoint);
  if (index === -1) {
    if (store.subscriptions.length >= MAX_SUBSCRIPTIONS) return false;
    store.subscriptions.push(next);
    return true;
  }
  const previous = store.subscriptions[index];
  store.subscriptions[index] = { ...next, sent: previous?.sent ?? [] };
  return true;
}

export function removeSubscription(store: PushStore, endpoint: string) {
  store.subscriptions = store.subscriptions.filter((item) => item.endpoint !== endpoint);
}

export function markSent(record: PushSubscriptionRecord, kind: ReminderKind, date: string) {
  const key = `${kind}:${date}`;
  if (!record.sent.includes(key)) record.sent.push(key);
  const cutoff = shiftDate(date, -2);
  record.sent = record.sent.filter((item) => item.slice(item.indexOf(":") + 1) >= cutoff);
}

function shiftDate(date: string, days: number) {
  const [year, month, day] = date.split("-").map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day + days));
  return utc.toISOString().slice(0, 10);
}

export function alreadySent(record: PushSubscriptionRecord, kind: ReminderKind, date: string) {
  return record.sent.includes(`${kind}:${date}`);
}

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export function parseSubscriptionBody(body: unknown): PushSubscriptionRecord | null {
  if (!body || typeof body !== "object") return null;
  const value = body as Record<string, unknown>;
  const subscription = value.subscription;
  const reminders = value.reminders;
  if (!subscription || typeof subscription !== "object") return null;
  if (!reminders || typeof reminders !== "object") return null;
  const sub = subscription as Record<string, unknown>;
  const keys = sub.keys;
  if (!keys || typeof keys !== "object") return null;
  const keyRecord = keys as Record<string, unknown>;
  const endpoint = typeof sub.endpoint === "string" ? sub.endpoint : "";
  const p256dh = typeof keyRecord.p256dh === "string" ? keyRecord.p256dh : "";
  const auth = typeof keyRecord.auth === "string" ? keyRecord.auth : "";
  if (!endpoint.startsWith("https://") || endpoint.length > 2000) return null;
  if (p256dh.length < 20 || p256dh.length > 200 || auth.length < 10 || auth.length > 200) return null;
  const draft = reminders as Record<string, unknown>;
  const timezone = typeof draft.timezone === "string" ? draft.timezone : "";
  if (!isTimeZone(timezone) || timezone.length > 64) return null;
  const morningTime = typeof draft.morningTime === "string" ? draft.morningTime : "";
  const eveningTime = typeof draft.eveningTime === "string" ? draft.eveningTime : "";
  const ledTime = typeof draft.ledTime === "string" ? draft.ledTime : "";
  if (![morningTime, eveningTime, ledTime].every((item) => TIME.test(item))) return null;
  const ledDays = Array.isArray(draft.ledDays)
    ? [...new Set(draft.ledDays.filter((day) => Number.isInteger(day) && day >= 0 && day <= 6))]
    : [];
  const lang = value.lang === "en" ? "en" : value.lang === "sk" ? "sk" : null;
  if (!lang) return null;
  return {
    endpoint,
    keys: { p256dh, auth },
    lang,
    morningEnabled: draft.morningEnabled === true,
    morningTime,
    eveningEnabled: draft.eveningEnabled === true,
    eveningTime,
    ledEnabled: draft.ledEnabled === true,
    ledDays: ledDays as number[],
    ledTime,
    timezone,
    sent: [],
  };
}
