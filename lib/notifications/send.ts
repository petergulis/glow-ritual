import { sendNotification, setVapidDetails, WebPushError } from "web-push";
import { APP } from "../config/app-config";
import { isWithinWindow, zonedParts } from "../utils/date";
import { REMINDER_COPY, type ReminderKind } from "./copy";
import {
  alreadySent,
  markSent,
  removeSubscription,
  withStore,
  type PushSubscriptionRecord,
} from "./store";

let vapidReady = false;

export function vapidPublicKey() {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!publicKey || !privateKey || !subject) return null;
  if (!vapidReady) {
    setVapidDetails(subject, publicKey, privateKey);
    vapidReady = true;
  }
  return publicKey;
}

function dueKinds(record: PushSubscriptionRecord, now: Date): ReminderKind[] {
  const parts = zonedParts(now, record.timezone);
  const kinds: ReminderKind[] = [];
  if (
    record.morningEnabled &&
    isWithinWindow(parts.time, record.morningTime, APP.reminderWindowMinutes)
  ) {
    kinds.push("morning");
  }
  if (
    record.eveningEnabled &&
    isWithinWindow(parts.time, record.eveningTime, APP.reminderWindowMinutes)
  ) {
    kinds.push("evening");
  }
  if (
    record.ledEnabled &&
    record.ledDays.includes(parts.weekday) &&
    isWithinWindow(parts.time, record.ledTime, APP.reminderWindowMinutes)
  ) {
    kinds.push("led");
  }
  return kinds;
}

export async function deliverReminders(now = new Date()) {
  if (!vapidPublicKey()) return { ok: false as const, reason: "unconfigured" };
  let sent = 0;
  let removed = 0;
  await withStore(async (store) => {
    const doomed: string[] = [];
    for (const record of store.subscriptions) {
      const parts = zonedParts(now, record.timezone);
      for (const kind of dueKinds(record, now)) {
        if (alreadySent(record, kind, parts.date)) continue;
        const body = REMINDER_COPY[record.lang][kind];
        try {
          await sendNotification(
            { endpoint: record.endpoint, keys: record.keys },
            JSON.stringify({ title: "Glow Ritual", body, url: kind === "led" ? "/led" : "/" }),
            { TTL: 3600, urgency: "normal", topic: `glow-${kind}` },
          );
          markSent(record, kind, parts.date);
          sent += 1;
        } catch (error) {
          const status = error instanceof WebPushError ? error.statusCode : 0;
          if (status === 404 || status === 410) doomed.push(record.endpoint);
        }
      }
    }
    for (const endpoint of doomed) {
      removeSubscription(store, endpoint);
      removed += 1;
    }
  });
  return { ok: true as const, sent, removed };
}
