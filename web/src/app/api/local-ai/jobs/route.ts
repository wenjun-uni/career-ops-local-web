import { addJob, listJobs, updateJob, type LocalJob } from "@/lib/local-ai/core";
import { readBytesUpTo } from "@/lib/json-body";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
async function body(req: Request) {
  const raw = await readBytesUpTo(req, 260_000);
  if (raw === null) throw new Error("请求过大");
  return JSON.parse(new TextDecoder().decode(raw)) as Partial<LocalJob> & { id?: string };
}
export async function GET() { return Response.json({ jobs: listJobs(), sendMode: "manual_only" }); }
export async function POST(req: Request) {
  try { return Response.json({ job: addJob(await body(req)), sendMode: "manual_only" }, { status: 201 }); }
  catch (e) { return Response.json({ error: e instanceof Error ? e.message : "保存失败" }, { status: 400 }); }
}
export async function PATCH(req: Request) {
  try {
    const data = await body(req);
    if (!data.id) return Response.json({ error: "缺少岗位 ID" }, { status: 400 });
    const job = updateJob(data.id, data);
    if (!job) return Response.json({ error: "岗位不存在" }, { status: 404 });
    return Response.json({ job, sendMode: "manual_only", notice: "仅更新本地状态；未向招聘平台发送任何内容。" });
  } catch (e) { return Response.json({ error: e instanceof Error ? e.message : "更新失败" }, { status: 400 }); }
}
