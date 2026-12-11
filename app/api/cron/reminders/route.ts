import { deliverReminders, vapidPublicKey } from "@/lib/notifications/send";
import { storeMode } from "@/lib/notifications/store";
import { connection } from "next/server";

export async function GET(request: Request) {
  await connection();
  const secret = process.env.CRON_SECRET;
  const header = request.headers.get("authorization");
  if (!secret || header !== `Bearer ${secret}`) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  if (!vapidPublicKey() || storeMode() === "unavailable") {
    return Response.json({ error: "unconfigured" }, { status: 503 });
  }
  const result = await deliverReminders();
  if (!result.ok) return Response.json({ error: result.reason }, { status: 503 });
  return Response.json({ sent: result.sent, removed: result.removed });
}
