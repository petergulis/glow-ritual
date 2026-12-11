import { searchObf } from "@/lib/products/obf";
import { connection } from "next/server";

export async function GET(request: Request) {
  await connection();
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (query.length < 2 || query.length > 80) {
    return Response.json({ error: "query" }, { status: 400 });
  }
  try {
    const products = await searchObf(query);
    return Response.json({ products });
  } catch {
    return Response.json({ error: "lookup" }, { status: 502 });
  }
}
