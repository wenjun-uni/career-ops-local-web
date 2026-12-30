import { aiHealth } from "@/lib/local-ai/core";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  try { return Response.json(await aiHealth()); }
  catch (e) { return Response.json({ ok: false, error: e instanceof Error ? e.message : "模型不可用" }, { status: 503 }); }
}
