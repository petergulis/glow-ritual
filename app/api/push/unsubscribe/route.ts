import { clientKey, limited } from "@/lib/notifications/rate-limit";
import { removeSubscription, storeMode, withStore } from "@/lib/notifications/store";
import { connection } from "next/server";

export async function POST(request: Request) {
  await connection();
  if (limited(`unsubscribe:${clientKey(request)}`, 8, 60_000)) {
    return Response.json({ error: "rate" }, { status: 429 });
  }
  if (storeMode() === "unavailable") {
    return Response.json({ error: "unconfigured" }, { status: 503 });
  }
  const raw = await request.text();
  if (raw.length > 4000) return Response.json({ error: "body" }, { status: 400 });
  let endpoint = "";
  try {
    const json = JSON.parse(raw) as { endpoint?: unknown };
    if (typeof json.endpoint === "string") endpoint = json.endpoint;
  } catch {
    return Response.json({ error: "body" }, { status: 400 });
  }
  if (!endpoint.startsWith("https://") || endpoint.length > 2000) {
    return Response.json({ error: "body" }, { status: 400 });
  }
  await withStore((store) => {
    removeSubscription(store, endpoint);
  });
  return Response.json({ ok: true });
}
