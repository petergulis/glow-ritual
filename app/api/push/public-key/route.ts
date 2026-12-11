import { vapidPublicKey } from "@/lib/notifications/send";
import { storeMode } from "@/lib/notifications/store";
import { connection } from "next/server";

export async function GET() {
  await connection();
  const publicKey = vapidPublicKey();
  if (!publicKey || storeMode() === "unavailable") {
    return Response.json({ error: "unconfigured" }, { status: 503 });
  }
  return Response.json({ publicKey });
}
