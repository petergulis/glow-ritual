import { barcodeObf } from "@/lib/products/obf";
import { connection } from "next/server";

export async function GET(_request: Request, context: { params: Promise<{ code: string }> }) {
  await connection();
  const { code } = await context.params;
  const digits = decodeURIComponent(code).replace(/\D/g, "");
  if (!/^\d{6,18}$/.test(digits)) {
    return Response.json({ error: "code" }, { status: 400 });
  }
  try {
    const product = await barcodeObf(digits);
    if (!product) return Response.json({ error: "missing" }, { status: 404 });
    return Response.json({ product });
  } catch {
    return Response.json({ error: "lookup" }, { status: 502 });
  }
}
