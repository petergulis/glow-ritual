import { clientKey, limited } from "@/lib/notifications/rate-limit";
import { vapidPublicKey } from "@/lib/notifications/send";
import { parseSubscriptionBody, storeMode, upsertSubscription, withStore } from "@/lib/notifications/store";
import { connection } from "next/server";

export async function POST(request: Request) {
  await connection();
  if (limited(`subscribe:${clientKey(request)}`, 8, 60_000)) {
    return Response.json({ error: "rate" }, { status: 429 });
  }
  if (!vapidPublicKey() || storeMode() === "unavailable") {
    return Response.json({ error: "unconfigured" }, { status: 503 });
  }
  const raw = await request.text();
  if (raw.length > 8000) return Response.json({ error: "body" }, { status: 400 });
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return Response.json({ error: "body" }, { status: 400 });
  }
  const record = parseSubscriptionBody(json);
  if (!record) return Response.json({ error: "body" }, { status: 400 });
  const saved = await withStore((store) => upsertSubscription(store, record));
  if (!saved) return Response.json({ error: "full" }, { status: 429 });
  return Response.json({ ok: true });
}
