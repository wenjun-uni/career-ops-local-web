import { readBytesUpTo } from "@/lib/json-body";
import { pdfText } from "@/lib/cv/pdf-text.mjs";
import mammoth from "mammoth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const MAX_FILE = 10 * 1024 * 1024;

export async function POST(req: Request) {
  try {
    const ctype = req.headers.get("content-type") || "";
    if (!ctype.includes("multipart/form-data")) return Response.json({ error: "请上传文件" }, { status: 400 });
    const raw = await readBytesUpTo(req, MAX_FILE + 64 * 1024);
    if (raw === null) return Response.json({ error: "文件超过 10 MB" }, { status: 413 });
    const form = await new Response(raw as BodyInit, { headers: { "content-type": ctype } }).formData();
    const file = form.get("file");
    if (!(file instanceof File)) return Response.json({ error: "未收到文件" }, { status: 400 });
    if (file.size > MAX_FILE) return Response.json({ error: "文件超过 10 MB" }, { status: 413 });
    if (!/\.(pdf|docx|txt|md)$/i.test(file.name)) return Response.json({ error: "仅支持 PDF、DOCX、TXT、MD" }, { status: 400 });
    const bytes = await file.arrayBuffer();
    let text = "";
    if (/\.pdf$/i.test(file.name)) text = await pdfText(bytes);
    else if (/\.docx$/i.test(file.name)) text = (await mammoth.extractRawText({ buffer: Buffer.from(bytes) })).value;
    else text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    text = text.normalize("NFKC").replace(/\r\n?/g, "\n").replace(/[\t ]+$/gm, "").replace(/([\u3400-\u9fff])[\t ]+(?=[\u3400-\u9fff])/g, "$1").replace(/\n{4,}/g, "\n\n\n").trim();
    if (!text || text.includes("\0")) return Response.json({ error: "没有可读取的文本；扫描件请先在本机 OCR" }, { status: 400 });
    if (text.length > 100_000) return Response.json({ error: "文本超过 100,000 字符" }, { status: 413 });
    const chinese = (text.match(/[\u4e00-\u9fff]/g) ?? []).length;
    const latin = (text.match(/[A-Za-z]/g) ?? []).length;
    const sections = ["Work Experience", "工作经历", "Education", "教育", "Skills", "技能", "Projects", "项目"].filter(s => text.toLowerCase().includes(s.toLowerCase()));
    return Response.json({
      proposal: true, fileName: file.name, text, characters: text.length,
      language: chinese > latin / 4 ? "zh" : "en", sections,
      hasEmail: /[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/.test(text),
      notice: "解析仅在本地完成，尚未覆盖 cv.md。请逐项核对后再确认保存。",
    });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "解析失败" }, { status: 400 });
  }
}
