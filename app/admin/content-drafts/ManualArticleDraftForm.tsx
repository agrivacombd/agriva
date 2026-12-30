"use client";

import { useMemo, useState } from "react";
import MarkdownArticleEditor from "./MarkdownArticleEditor";
import { productNameToSlug } from "@/lib/marketplace/product-slug";


export default function ManualArticleDraftForm() {
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [keyword, setKeyword] = useState("");
  const [secondaryKeywords, setSecondaryKeywords] = useState("");
  const [intent, setIntent] = useState("informational");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const wordCount = useMemo(() => body.trim() ? body.trim().split(/\s+/u).length : 0, [body]);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/content-drafts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title, slug, meta_title: metaTitle, meta_description: metaDescription,
          primary_keyword: keyword, secondary_keywords: secondaryKeywords.split(",").map(value => value.trim()).filter(Boolean),
          search_intent: intent, body_markdown: body,
        }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(payload.error || "Article Draft সেভ করা যায়নি।");
        return;
      }
      if (payload.draft?.id) window.location.assign("/admin/content-drafts?draft=" + encodeURIComponent(payload.draft.id));
      else window.location.reload();
    } catch {
      setError("Network error: Draft সেভ হয়নি। আবার চেষ্টা করুন।");
    } finally {
      setBusy(false);
    }
  }

  return <details className="mt-5 rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm sm:p-5">
    <summary className="cursor-pointer text-base font-black text-emerald-950">＋ নতুন Article লিখুন (Opportunity ছাড়াই)</summary>
    <p className="mt-2 text-sm leading-6 text-slate-600">নিজের লেখা সরাসরি Admin panel থেকে Draft করুন। Save করলে বর্তমান Editorial Editor-এ খুলবে; Review ও Publish workflow আগের মতোই থাকবে।</p>
    <form onSubmit={save} className="mt-4 space-y-4">
      <div className="grid gap-3 md:grid-cols-2">
        <label className="text-sm font-bold">Article title
          <input required maxLength={160} value={title} onChange={event => { setTitle(event.target.value); if (!slug) setSlug(productNameToSlug(event.target.value)); }} className="mt-1.5 min-h-11 w-full rounded-xl border px-3 py-2 font-normal" placeholder="বাংলা বা ইংরেজি শিরোনাম"/>
        </label>
        <label className="text-sm font-bold">URL slug
          <input required maxLength={180} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={slug} onChange={event => setSlug(event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "").replace(/--+/g, "-").replace(/^-|-$/g, ""))} className="mt-1.5 min-h-11 w-full rounded-xl border px-3 py-2 font-normal" placeholder="article-url-slug"/>
        </label>
        <label className="text-sm font-bold">SEO meta title
          <input maxLength={160} value={metaTitle} onChange={event => setMetaTitle(event.target.value)} className="mt-1.5 min-h-11 w-full rounded-xl border px-3 py-2 font-normal" placeholder="SEO title"/>
        </label>
        <label className="text-sm font-bold">Primary keyword
          <input maxLength={160} value={keyword} onChange={event => setKeyword(event.target.value)} className="mt-1.5 min-h-11 w-full rounded-xl border px-3 py-2 font-normal" placeholder="মূল SEO keyword"/>
        </label>
        <label className="text-sm font-bold md:col-span-2">Meta description
          <textarea maxLength={320} rows={2} value={metaDescription} onChange={event => setMetaDescription(event.target.value)} className="mt-1.5 w-full rounded-xl border p-3 font-normal" placeholder="Search result-এর জন্য সংক্ষিপ্ত বিবরণ"/>
        </label>
        <label className="text-sm font-bold">Secondary keywords (কমা দিয়ে আলাদা করুন)
          <input value={secondaryKeywords} onChange={event => setSecondaryKeywords(event.target.value)} className="mt-1.5 min-h-11 w-full rounded-xl border px-3 py-2 font-normal" placeholder="keyword 1, keyword 2"/>
        </label>
        <label className="text-sm font-bold">Search intent
          <select value={intent} onChange={event => setIntent(event.target.value)} className="mt-1.5 min-h-11 w-full rounded-xl border bg-white px-3 py-2 font-normal">
            <option value="informational">Informational</option><option value="commercial">Commercial</option><option value="transactional">Transactional</option><option value="navigational">Navigational</option>
          </select>
        </label>
      </div>
      <div className="rounded-xl border border-emerald-100 bg-[#f8faf7] p-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-extrabold">Article body</p><p className="text-xs font-semibold text-slate-500">{wordCount.toLocaleString("bn-BD")} শব্দ · {body.length}/50000 অক্ষর</p></div>
        <MarkdownArticleEditor value={body} onChange={setBody} primaryKeyword={keyword} title={title} slug={slug} metaTitle={metaTitle} metaDescription={metaDescription}/>
        <p className="mt-2 text-xs leading-5 text-emerald-800">Hero Image ও পোস্টের ভেতরের ছবি যোগ করতে প্রথমে Draft Save করুন। এরপর Draft Editor খুললে “Upload Image (Hero + Post)” থেকে ছবি আপলোড করতে পারবেন; ছবিটি Hero এবং Article body—দুই জায়গাতেই যুক্ত হবে।</p>
      </div>
      {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-800">{error}</p>}
      <button type="submit" disabled={busy || !title.trim() || !slug.trim()} className="min-h-11 rounded-xl bg-[#17351f] px-5 py-3 text-sm font-extrabold text-white disabled:opacity-50">{busy ? "Draft সেভ হচ্ছে…" : "Save Article as Draft"}</button>
      <p className="text-xs leading-5 text-slate-500">Draft Save করতে শুধু Article title ও valid URL slug প্রয়োজন। SEO Content Checklist, Primary Keyword বা Article body অসম্পূর্ণ থাকলেও Draft সেভ হবে; Send to Review / Approve / Publish-এর আগে Checklist সম্পূর্ণ করতে হবে।</p>
    </form>
  </details>;
}
