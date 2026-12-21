/**
 * Mock: the check (screen 4) owns the real session store. "Start over" on the continue banner calls this,
 * fire-and-forget, so the server can close the dropped session.
 */
export async function POST(_request: Request, ctx: RouteContext<"/api/check/[session]/abandon">) {
  const { session } = await ctx.params;
  if (!/^[\w-]{1,64}$/.test(session)) return Response.json({ error: "Unknown session." }, { status: 404 });
  return new Response(null, { status: 204 });
}
