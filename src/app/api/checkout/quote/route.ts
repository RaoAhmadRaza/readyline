import type { NextRequest } from "next/server";
import { reply } from "@/mocks/mock-exam/http";
import { quoteFor } from "@/mocks/checkout/orders";

/** GET ?exam=<slug>&exam=<slug>&country=AE → the prices, the tax and the total. Open to guests: it says nothing about anyone. */
export function GET({ nextUrl: { searchParams } }: NextRequest) {
  const quote = quoteFor([...new Set(searchParams.getAll("exam"))], searchParams.get("country") ?? "");
  return quote ? reply(quote) : reply({ error: "We don't sell that there." }, 404);
}
