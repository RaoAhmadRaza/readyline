import { connection } from "next/server";

/** The offline bar asks this before it says "Back online". Never cached; answers during maintenance too. */
export async function GET() {
  await connection();
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
