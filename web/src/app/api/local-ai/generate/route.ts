import { generateLocal, LOCAL_TASKS, type LocalTask } from "@/lib/local-ai/core";
import { readBytesUpTo } from "@/lib/json-body";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;
export async function POST(req: Request) {
  try {
    const raw = await readBytesUpTo(req, 700_000);
    if (raw === null) return Response.json({ error: "请求过大" }, { status: 413 });
    const data = JSON.parse(new TextDecoder().decode(raw)) as { task?: LocalTask; input?: { cv?: string; jd?: string; evidence?: string; language?: string; extra?: unknown } };
    if (!data.task || !LOCAL_TASKS.includes(data.task)) return Response.json({ error: "无效任务" }, { status: 400 });
    const result = await generateLocal(data.task, data.input ?? {});
    return Response.json(result);
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "生成失败" }, { status: 400 });
  }
}
