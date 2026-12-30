"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";

type Job = { id: string; source: string; company: string; title: string; location: string; url: string; description: string; status: string; notes?: string; createdAt: string };
type Health = { ok: boolean; provider?: string; model?: string; base?: string; availableModels?: string[]; error?: string; latencyMs?: number };
type Run = { id: string; task: string; createdAt: string; provider: string; model: string; latencyMs: number; result: Record<string, unknown> };
const SOURCES = ["BOSS直聘", "智联招聘", "猎聘", "前程无忧", "LinkedIn", "Indeed", "Greenhouse", "Ashby", "企业官网", "其他"];
const TASKS = [
  ["match_score", "AI 岗位匹配"], ["job_quality", "岗位质量"], ["ats", "ATS 检测"],
  ["company_research", "企业背调"], ["industry_analysis", "行业分析"], ["tailor_resume", "个性化简历"],
  ["outreach", "沟通文案"], ["interview", "面试模拟"], ["offer_compare", "Offer 对比"],
] as const;
const inputClass = "w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-brand";
const labelClass = "mb-1 block text-xs font-medium text-muted";

export default function LocalAIPage() {
  const [health, setHealth] = useState<Health | null>(null);
  const [cv, setCv] = useState("");
  const [jobs, setJobs] = useState<Job[]>([]);
  const [runs, setRuns] = useState<Run[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [task, setTask] = useState<typeof TASKS[number][0]>("match_score");
  const [evidence, setEvidence] = useState("");
  const [extra, setExtra] = useState("");
  const [language, setLanguage] = useState("zh");
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [parsed, setParsed] = useState<{ text: string; fileName: string; language: string; characters: number; sections: string[] } | null>(null);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const selected = jobs.find(j => j.id === selectedId) ?? jobs[0];

  const load = useCallback(async () => {
    const [h, c, j, r] = await Promise.all([
      fetch("/api/local-ai/health").then(x => x.json()).catch(e => ({ ok: false, error: String(e) })),
      fetch("/api/cv").then(x => x.json()),
      fetch("/api/local-ai/jobs").then(x => x.json()),
      fetch("/api/local-ai/runs?limit=30").then(x => x.json()),
    ]);
    setHealth(h); setCv(c.content ?? ""); setJobs(j.jobs ?? []); setRuns(r.runs ?? []);
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function uploadResume(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy("resume"); setMessage("");
    const form = e.currentTarget; const input = form.elements.namedItem("file") as HTMLInputElement;
    if (!input.files?.[0]) { setMessage("请先选择简历文件"); setBusy(""); return; }
    const body = new FormData(); body.set("file", input.files[0]);
    const res = await fetch("/api/local-ai/resume", { method: "POST", body }); const data = await res.json();
    if (res.ok) setParsed(data); else setMessage(data.error);
    setBusy("");
  }
  async function confirmResume() {
    if (!parsed) return;
    if (!window.confirm("确认已逐项核对解析文本，并用它替换当前 cv.md？系统会保留备份。")) return;
    setBusy("save-resume");
    const res = await fetch("/api/cv", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content: parsed.text, backup: true }) });
    const data = await res.json(); setMessage(res.ok ? "已保存经你确认的简历，并创建备份。" : data.error);
    if (res.ok) { setCv(parsed.text); setParsed(null); }
    setBusy("");
  }
  async function addJob(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy("job"); setMessage("");
    const form = e.currentTarget; const raw = new FormData(form);
    const payload = Object.fromEntries(raw.entries());
    const res = await fetch("/api/local-ai/jobs", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    const data = await res.json(); setMessage(res.ok ? "岗位已保存到本机，未进行任何投递。" : data.error);
    if (res.ok) { form.reset(); setSelectedId(data.job.id); await load(); }
    setBusy("");
  }
  async function runTask() {
    setBusy("ai"); setMessage(""); setResult(null);
    let structured: unknown = {};
    if (extra.trim()) { try { structured = JSON.parse(extra); } catch { setMessage("补充输入必须是有效 JSON"); setBusy(""); return; } }
    const res = await fetch("/api/local-ai/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ task, input: { cv, jd: selected?.description ?? "", evidence, language, extra: { ...structured as object, company: selected?.company, title: selected?.title, location: selected?.location } } }) });
    const data = await res.json();
    if (res.ok) { setResult(data.result); await load(); } else setMessage(data.error);
    setBusy("");
  }
  async function setStatus(status: string) {
    if (!selected) return;
    const res = await fetch("/api/local-ai/jobs", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: selected.id, status }) });
    const data = await res.json(); setMessage(res.ok ? data.notice : data.error); if (res.ok) await load();
  }
  const sourceStats = useMemo(() => {
    const counts = new Map<string, number>(); jobs.forEach(j => counts.set(j.source, (counts.get(j.source) ?? 0) + 1));
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [jobs]);

  return <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-8">
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div><h1 className="text-2xl font-semibold">本地 AI 求职工作台</h1><p className="mt-2 max-w-3xl text-sm text-muted">中英文简历、国内/海外岗位导入、证据型企业与行业研究、匹配与质量评估、ATS、简历与沟通草稿、面试和 Offer 分析。所有投递均由你人工完成。</p></div>
      <div className={`rounded-lg border px-3 py-2 text-xs ${health?.ok ? "border-green-500/30 text-green-700 dark:text-green-400" : "border-amber-500/30 text-amber-700 dark:text-amber-400"}`}>
        {health?.ok ? `● ${health.provider} / ${health.model} · ${health.latencyMs} ms` : `模型待检查：${health?.error ?? "连接中"}`}
      </div>
    </header>
    <div className="rounded-lg border border-brand/30 bg-brand-soft p-3 text-sm">安全默认：只绑定 127.0.0.1；不保存 API Key 到浏览器；不自动发送简历或消息；不绕过登录/验证码；不让模型补充不存在的事实。</div>
    {message && <div role="alert" className="rounded-lg border border-amber-400/40 bg-amber-500/10 p-3 text-sm">{message}</div>}

    <section className="grid gap-6 lg:grid-cols-2">
      <div className="rounded-xl border border-border p-5">
        <h2 className="font-medium">1. 中英文简历上传与解析</h2>
        <p className="mt-1 text-xs text-muted">PDF / DOCX / TXT / MD，最大 10 MB；解析在本地完成。扫描 PDF 需先本机 OCR。</p>
        <form onSubmit={uploadResume} className="mt-4 flex flex-wrap gap-2"><input required name="file" type="file" accept=".pdf,.docx,.txt,.md" className="min-w-0 flex-1 text-sm"/><button disabled={busy === "resume"} className="rounded-lg bg-brand px-4 py-2 text-sm text-brand-foreground disabled:opacity-50">{busy === "resume" ? "解析中…" : "本地解析"}</button></form>
        {parsed && <div className="mt-4 space-y-3"><div className="text-xs text-muted">{parsed.fileName} · {parsed.language === "zh" ? "中文为主" : "英文为主"} · {parsed.characters} 字符 · 识别栏目：{parsed.sections.join("、") || "未识别，请检查"}</div><textarea aria-label="解析后的简历" value={parsed.text} onChange={e => setParsed({ ...parsed, text: e.target.value })} className={`${inputClass} h-64 font-mono text-xs`}/><button onClick={confirmResume} disabled={busy === "save-resume"} className="rounded-lg border border-brand px-4 py-2 text-sm text-brand-text">核对无误，确认替换 cv.md</button></div>}
        {!parsed && <details className="mt-4"><summary className="cursor-pointer text-xs text-muted">查看当前简历（{cv.length} 字符）</summary><pre className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap rounded-lg bg-surface p-3 text-xs">{cv || "尚未导入"}</pre></details>}
      </div>

      <div className="rounded-xl border border-border p-5">
        <h2 className="font-medium">2. 多渠道岗位导入</h2>
        <p className="mt-1 text-xs text-muted">海外公开 ATS 使用 Explore 扫描；国内平台在此粘贴你看到的真实岗位。只保存，不自动投递。</p>
        <form onSubmit={addJob} className="mt-4 grid gap-3 sm:grid-cols-2">
          <label><span className={labelClass}>渠道</span><select name="source" className={inputClass}>{SOURCES.map(s => <option key={s}>{s}</option>)}</select></label>
          <label><span className={labelClass}>地点</span><input name="location" className={inputClass} placeholder="深圳 / Remote"/></label>
          <label><span className={labelClass}>公司 *</span><input required name="company" maxLength={200} className={inputClass}/></label>
          <label><span className={labelClass}>职位 *</span><input required name="title" maxLength={300} className={inputClass}/></label>
          <label className="sm:col-span-2"><span className={labelClass}>原岗位 URL</span><input name="url" type="url" className={inputClass} placeholder="https://…"/></label>
          <label className="sm:col-span-2"><span className={labelClass}>真实完整 JD *</span><textarea required name="description" maxLength={100000} className={`${inputClass} h-32`}/></label>
          <button disabled={busy === "job"} className="w-fit rounded-lg bg-brand px-4 py-2 text-sm text-brand-foreground disabled:opacity-50">保存到本地</button>
        </form>
      </div>
    </section>

    <section className="rounded-xl border border-border p-5">
      <h2 className="font-medium">3. 选择岗位并运行 AI</h2>
      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_1fr_1fr]">
        <label><span className={labelClass}>本地岗位（{jobs.length}）</span><select className={inputClass} value={selected?.id ?? ""} onChange={e => setSelectedId(e.target.value)}><option value="">不选择岗位</option>{jobs.map(j => <option key={j.id} value={j.id}>{j.company} — {j.title}（{j.source}）</option>)}</select></label>
        <label><span className={labelClass}>功能</span><select className={inputClass} value={task} onChange={e => { setTask(e.target.value as typeof task); setResult(null); }}>{TASKS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        <label><span className={labelClass}>输出语言</span><select className={inputClass} value={language} onChange={e => setLanguage(e.target.value)}><option value="zh">中文</option><option value="en">English</option></select></label>
      </div>
      {selected && <div className="mt-4 rounded-lg bg-surface p-3 text-xs"><div className="font-medium">{selected.company} · {selected.title} · {selected.location || "地点未提供"}</div><details className="mt-2"><summary className="cursor-pointer text-muted">查看 JD</summary><pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap">{selected.description}</pre></details><div className="mt-3 flex flex-wrap items-center gap-2"><select aria-label="人工审核状态" className={inputClass + " max-w-56"} value={selected.status} onChange={e => setStatus(e.target.value)}><option value="inbox">待分析</option><option value="reviewed">已审核</option><option value="ready_manual">准备人工投递</option><option value="applied_manual">我已在原平台投递</option><option value="archived">归档</option></select>{selected.url && <a href={selected.url} target="_blank" rel="noreferrer" className="rounded-lg border border-border px-3 py-2 text-brand-text">打开原岗位，人工投递 ↗</a>}</div></div>}
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <label><span className={labelClass}>证据文本（企业/行业研究必填）</span><textarea value={evidence} onChange={e => setEvidence(e.target.value)} className={`${inputClass} h-36`} placeholder="粘贴官网、工商信息、可靠新闻或行业报告的相关段落，并保留来源 URL。模型不得补充证据之外的事实。"/></label>
        <label><span className={labelClass}>补充结构化输入（JSON，可选）</span><textarea value={extra} onChange={e => setExtra(e.target.value)} className={`${inputClass} h-36 font-mono text-xs`} placeholder={'Offer 示例：{"offers":[{"name":"A","base":300000,"bonus":0,"city":"深圳"},{"name":"B","base":280000,"bonus":30000,"city":"上海"}]}'}/></label>
      </div>
      <button onClick={runTask} disabled={busy === "ai" || !cv} className="mt-4 rounded-lg bg-brand px-5 py-2 text-sm text-brand-foreground disabled:opacity-50">{busy === "ai" ? "本地模型运行中，最长 5 分钟…" : "运行并校验结果"}</button>
      {result && <div className="mt-4"><div className="mb-2 text-xs text-muted">结果已通过字段和评分范围校验。研究结论仍需核查原始证据；简历仍需人工逐项审核。</div><pre className="max-h-[36rem] overflow-auto whitespace-pre-wrap rounded-lg bg-surface p-4 text-xs leading-relaxed">{JSON.stringify(result, null, 2)}</pre></div>}
    </section>

    <section className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
      <div className="rounded-xl border border-border p-5"><h2 className="font-medium">求职数据可视化</h2><div className="mt-4 grid grid-cols-3 gap-3 text-center"><div className="rounded-lg bg-surface p-3"><div className="text-2xl font-semibold">{jobs.length}</div><div className="text-xs text-muted">导入岗位</div></div><div className="rounded-lg bg-surface p-3"><div className="text-2xl font-semibold">{jobs.filter(j => j.status === "ready_manual").length}</div><div className="text-xs text-muted">待人工投递</div></div><div className="rounded-lg bg-surface p-3"><div className="text-2xl font-semibold">{jobs.filter(j => j.status === "applied_manual").length}</div><div className="text-xs text-muted">已标记投递</div></div></div><div className="mt-4 space-y-2">{sourceStats.map(([name, count]) => <div key={name} className="flex items-center gap-2 text-xs"><span className="w-20 truncate">{name}</span><div className="h-2 flex-1 rounded bg-surface"><div className="h-2 rounded bg-brand" style={{ width: `${Math.max(8, count / jobs.length * 100)}%` }}/></div><span>{count}</span></div>)}{!jobs.length && <p className="text-xs text-muted">导入岗位后显示渠道分布；完整转化漏斗见 Analytics。</p>}</div></div>
      <div className="rounded-xl border border-border p-5"><h2 className="font-medium">最近运行记录</h2><div className="mt-3 max-h-64 space-y-2 overflow-auto">{runs.map(r => <button key={r.id} onClick={() => setResult(r.result)} className="block w-full rounded-lg bg-surface p-3 text-left text-xs hover:bg-surface-hover"><span className="font-medium">{TASKS.find(t => t[0] === r.task)?.[1] ?? r.task}</span><span className="float-right text-muted">{r.model} · {Math.round(r.latencyMs / 1000)}s</span><div className="mt-1 text-muted">{new Date(r.createdAt).toLocaleString()}</div></button>)}{!runs.length && <p className="text-xs text-muted">尚无运行记录。</p>}</div></div>
    </section>
  </div>;
}
