import { listRuns } from "@/lib/local-ai/core";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const limit = Number(new URL(req.url).searchParams.get("limit") ?? "100");
  try { return Response.json({ runs: listRuns(Number.isFinite(limit) ? limit : 100) }); }
  catch { return Response.json({ error: "无法读取运行历史" }, { status: 500 }); }
}
