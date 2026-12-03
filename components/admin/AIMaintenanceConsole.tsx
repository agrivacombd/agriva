"use client";

import { useState } from "react";
import type { MaintenanceSnapshot } from "@/lib/admin/maintenance/snapshot";

function Metric({ label, value }: { label: string; value: number | null }) {
  return (
    <div className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4">
      <p className="text-xs font-semibold text-[var(--admin-ink-muted)]">{label}</p>
      <p className="mt-2 text-2xl font-black tabular-nums text-[var(--admin-ink)]">{value === null ? "Unavailable" : value.toLocaleString("en-BD")}</p>
    </div>
  );
}

export default function AIMaintenanceConsole({ initialSnapshot }: { initialSnapshot: MaintenanceSnapshot }) {
  const [snapshot, setSnapshot] = useState(initialSnapshot);
  const [note, setNote] = useState("");
  const [analysis, setAnalysis] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState<"refresh" | "analyze" | null>(null);

  async function refreshSnapshot() {
    setLoading("refresh");
    setError("");
    try {
      const response = await fetch("/api/admin/maintenance/overview", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || "Status refresh failed.");
      setSnapshot(data as MaintenanceSnapshot);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Status refresh failed.");
    } finally {
      setLoading(null);
    }
  }

  async function runAnalysis() {
    setLoading("analyze");
    setError("");
    setAnalysis("");
    try {
      const response = await fetch("/api/admin/maintenance/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || "AI analysis failed.");
      setAnalysis(typeof data.analysis === "string" ? data.analysis : "");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "AI analysis failed.");
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Registered profiles" value={snapshot.metrics.users} />
        <Metric label="Marketplace products" value={snapshot.metrics.products} />
        <Metric label="Marketplace orders" value={snapshot.metrics.orders} />
        <Metric label="Admin audit events" value={snapshot.metrics.adminAuditEvents} />
      </div>

      <section>
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-[var(--admin-ink)]">Read-only checks</h3>
            <p className="mt-1 text-xs text-[var(--admin-ink-muted)]">শুধু aggregate count query; কোনো row content দেখানো হয় না।</p>
          </div>
          <button type="button" onClick={refreshSnapshot} disabled={loading !== null}
            className="min-h-10 rounded-xl border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] px-4 py-2 text-xs font-bold text-[var(--admin-ink)] disabled:cursor-not-allowed disabled:opacity-60">
            {loading === "refresh" ? "Checking…" : "Refresh status"}
          </button>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {snapshot.checks.map((check) => (
            <div key={check.key} className="flex items-start gap-3 rounded-xl border border-[var(--admin-border)] p-3">
              <span aria-hidden="true" className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${check.status === "ok" ? "bg-emerald-500" : "bg-amber-500"}`} />
              <div className="min-w-0">
                <p className="text-sm font-bold text-[var(--admin-ink)]">{check.label}</p>
                <p className="mt-1 text-xs leading-5 text-[var(--admin-ink-muted)]">{check.detail}</p>
              </div>
              <span className="ml-auto text-[10px] font-bold uppercase text-[var(--admin-ink-muted)]">{check.status}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-[var(--admin-border)] p-4 sm:p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-[var(--admin-ink)]">AI operations analysis</h3>
            <p className="mt-1 text-xs text-[var(--admin-ink-muted)]">OpenAI-কে কেবল এই aggregate snapshot দেওয়া হবে। কোনো action tool যুক্ত নেই।</p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-[10px] font-bold uppercase text-slate-700">
            {snapshot.aiProviders.openaiConfigured ? "OpenAI configured" : "OpenAI not configured"}
          </span>
        </div>
        <label className="mt-4 block">
          <span className="text-xs font-semibold text-[var(--admin-ink-muted)]">অতিরিক্ত context (ঐচ্ছিক)</span>
          <textarea value={note} onChange={(event) => setNote(event.target.value)} maxLength={800} rows={3}
            placeholder="যেমন: সাম্প্রতিক সময়ে admin dashboard ধীর মনে হচ্ছে…"
            className="mt-2 w-full rounded-xl border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] px-3 py-2 text-sm text-[var(--admin-ink)] outline-none focus-visible:ring-2 focus-visible:ring-emerald-700" />
        </label>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[11px] text-[var(--admin-ink-muted)]">প্রতি analysis-এ OpenAI API usage হতে পারে।</p>
          <button type="button" onClick={runAnalysis} disabled={loading !== null || !snapshot.aiProviders.openaiConfigured}
            className="min-h-10 rounded-xl bg-[var(--admin-primary)] px-4 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">
            {loading === "analyze" ? "Analyzing…" : "Analyze read-only snapshot"}
          </button>
        </div>
        {analysis && <div className="mt-4 rounded-xl bg-[var(--admin-surface-muted)] p-4" aria-live="polite">
          <h4 className="text-xs font-extrabold text-[var(--admin-ink)]">AI analysis</h4>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[var(--admin-ink)]">{analysis}</p>
        </div>}
        {error && <p role="alert" className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-900">{error}</p>}
      </section>

      <section className="rounded-xl border border-dashed border-[var(--admin-border-strong)] p-4">
        <h3 className="text-xs font-extrabold uppercase tracking-wide text-[var(--admin-ink)]">Provider readiness</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">OpenAI: {snapshot.aiProviders.openaiConfigured ? "configured" : "not configured"}</span>
          <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">Gemini: {snapshot.aiProviders.geminiConfigured ? "configured" : "not configured"}</span>
        </div>
        <p className="mt-2 text-[11px] leading-5 text-[var(--admin-ink-muted)]">Configured মানে server environment-এ key উপস্থিত; provider connectivity বা quota পরীক্ষা করা হয়নি।</p>
      </section>
    </div>
  );
}
