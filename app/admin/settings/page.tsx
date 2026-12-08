import { AdminPage as AdminPageLayout } from "@/components/admin/ui/AdminPrimitives";
import AdminConfirmSubmitButton from "@/components/admin/AdminConfirmSubmitButton";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdminPage, type AdminCapability } from "@/lib/admin/authz";
import { DEFAULT_ORDER_CONFIRMATION_SMS_TEMPLATE } from "@/lib/sms/order-confirmation";

async function requireAdmin(capability: AdminCapability = "settings.read") {
  return requireAdminPage(capability);
}

const integrations = [
  { key: "google_search_console", name: "Google Search Console", category: "verification", group: "Search verification", field: "token", label: "HTML verification token", placeholder: "Google site verification token", help: "শুধু token দিন; সম্পূর্ণ meta tag নয়।" },
  { key: "bing_webmaster", name: "Bing Webmaster Tools", category: "verification", group: "Search verification", field: "token", label: "Bing verification code", placeholder: "msvalidate.01 token", help: "Bing Webmaster Tools থেকে পাওয়া verification code।" },
  { key: "yandex_webmaster", name: "Yandex Webmaster", category: "verification", group: "Search verification", field: "token", label: "Yandex verification code", placeholder: "Yandex verification token", help: "Yandex Webmaster verification token।" },
  { key: "pinterest_verification", name: "Pinterest domain verification", category: "verification", group: "Search verification", field: "token", label: "Pinterest verification code", placeholder: "p:domain_verify token", help: "Pinterest business settings-এর domain verification code।" },
  { key: "facebook_domain_verification", name: "Facebook domain verification", category: "verification", group: "Search verification", field: "token", label: "Facebook verification code", placeholder: "facebook-domain-verification token", help: "Meta Business Settings থেকে পাওয়া domain verification code।" },
  { key: "ga4", name: "Google Analytics 4", category: "analytics", group: "Analytics & tag manager", field: "measurement_id", label: "Measurement ID", placeholder: "G-XXXXXXXXXX", help: "GA4 web data stream ID। Consent integration ও event QA সম্পন্ন না হওয়া পর্যন্ত এটি শুধু সংরক্ষিত থাকবে।" },
  { key: "google_tag_manager", name: "Google Tag Manager", category: "analytics", group: "Analytics & tag manager", field: "container_id", label: "Container ID", placeholder: "GTM-XXXXXXX", help: "একই tag যেন GTM ও native integration—দুই জায়গা থেকে fire না করে, সে ব্যবস্থা পরে enable হবে।" },
  { key: "microsoft_clarity", name: "Microsoft Clarity", category: "analytics", group: "Analytics & tag manager", field: "project_id", label: "Project ID", placeholder: "Clarity project ID", help: "Session recording-এর আগে consent ও sensitive-field masking যাচাই করতে হবে।" },
  { key: "meta_pixel", name: "Meta Pixel", category: "marketing", group: "Advertising pixels", field: "pixel_id", label: "Pixel ID", placeholder: "Meta Pixel ID", help: "শুধু marketing consent-এর পর load হবে; এখন configuration-only।" },
  { key: "google_ads", name: "Google Ads conversion", category: "marketing", group: "Advertising pixels", field: "conversion_id", label: "Conversion ID", placeholder: "AW-XXXXXXXXX", help: "Conversion label ও server-side deduplication পরবর্তী ধাপে যোগ হবে।" },
  { key: "pinterest_tag", name: "Pinterest Tag", category: "marketing", group: "Advertising pixels", field: "tag_id", label: "Tag ID", placeholder: "Pinterest Tag ID", help: "শুধু marketing consent-এর পর load হবে।" },
  { key: "tiktok_pixel", name: "TikTok Pixel", category: "marketing", group: "Advertising pixels", field: "pixel_id", label: "Pixel ID", placeholder: "TikTok Pixel ID", help: "শুধু marketing consent-এর পর load হবে।" },
  { key: "microsoft_uet", name: "Microsoft UET", category: "marketing", group: "Advertising pixels", field: "tag_id", label: "UET Tag ID", placeholder: "Microsoft UET Tag ID", help: "শুধু marketing consent-এর পর load হবে।" },
] as const;

type IntegrationKey = (typeof integrations)[number]["key"];

async function saveIntegration(formData: FormData) {
  "use server";
  const key = String(formData.get("integration_key") ?? "") as IntegrationKey;
  const definition = integrations.find((item) => item.key === key);
  if (!definition) redirect("/admin/settings?growth=invalid");
  const value = String(formData.get("value") ?? "").trim();
  const enabled = formData.get("enabled") === "on";
  if (value.length > 500 || /[<>\u0000-\u001f]/.test(value)) redirect("/admin/settings?growth=invalid");
  const patterns: Record<string, RegExp> = {
    ga4: /^G-[A-Z0-9]{4,20}$/i,
    google_tag_manager: /^GTM-[A-Z0-9]{4,12}$/i,
    google_ads: /^AW-[0-9]{6,20}$/,
    meta_pixel: /^[0-9]{5,25}$/,
    pinterest_tag: /^[A-Za-z0-9_-]{3,80}$/,
    tiktok_pixel: /^[A-Za-z0-9_-]{3,80}$/,
    microsoft_uet: /^[0-9]{5,20}$/,
    microsoft_clarity: /^[A-Za-z0-9]{6,24}$/,
  };
  if (value && patterns[key] && !patterns[key].test(value)) redirect("/admin/settings?growth=invalid");
  if (enabled && !value) redirect("/admin/settings?growth=missing");
  const { supabase, user } = await requireAdmin("settings.write");
  const config = { [definition.field]: value };
  const { error } = await supabase.from("site_integrations").upsert({
    provider_key: key,
    category: definition.category,
    config,
    enabled,
    updated_by: user.id,
    updated_at: new Date().toISOString(),
  }, { onConflict: "provider_key" });
  if (error) redirect("/admin/settings?growth=error");
  await supabase.from("site_integration_audit").insert({
    provider_key: key,
    action: enabled ? "enabled_or_updated" : "disabled_or_updated",
    actor_id: user.id,
    details: { configured: Boolean(value), enabled },
  });
  revalidatePath("/admin/settings");
  revalidatePath("/");
  redirect("/admin/settings?growth=saved");
}

async function saveOpenAIDomainRecord(formData: FormData) {
  "use server";
  const host = String(formData.get("record_host") ?? "@").trim();
  const value = String(formData.get("txt_value") ?? "").trim();
  if (!host || host.length > 253 || !/^[A-Za-z0-9_@.-]+$/.test(host) || !value || value.length > 500 || /[<>\u0000-\u001f]/.test(value)) redirect("/admin/settings?openai=invalid");
  const { supabase, user } = await requireAdmin("settings.write");
  const { error } = await supabase.from("site_integrations").upsert({ provider_key: "openai_chatgpt_business", category: "verification", config: { domain: "agriva.com.bd", record_type: "TXT", record_host: host, txt_value: value }, enabled: false, updated_by: user.id, updated_at: new Date().toISOString() }, { onConflict: "provider_key" });
  if (error) redirect("/admin/settings?openai=error");
  await supabase.from("site_integration_audit").insert({ provider_key: "openai_chatgpt_business", action: "verification_record_saved", actor_id: user.id, details: { domain: "agriva.com.bd", record_type: "TXT", record_host: host } });
  revalidatePath("/admin/settings");
  redirect("/admin/settings?openai=saved");
}

export default async function AdminSettingsPage({ searchParams }: { searchParams?: Promise<{ notice?: string; growth?: string; openai?: string }> }) {
  const params = await searchParams;
  const { supabase } = await requireAdmin();
  const [{ data: settings, error }, { data: integrationsData }] = await Promise.all([
    supabase.from("site_settings").select("key,value,description,updated_at").order("key"),
    supabase.from("site_integrations").select("provider_key,config,enabled,updated_at"),
  ]);
  const values = new Map((settings ?? []).map((item) => [item.key, item.value]));
  const configured = new Map((integrationsData ?? []).map((item) => [item.provider_key, item]));
  const groups = ["Search verification", "Analytics & tag manager", "Advertising pixels"];
  return <AdminPageLayout className="mx-auto w-full max-w-6xl p-4 text-[#17351f] sm:p-6"><div>
    <p className="text-xs font-extrabold uppercase tracking-[.18em] text-[#a47b20]">Platform configuration</p><h1 className="mt-2 text-3xl font-black">সাইট সেটিংস</h1><p className="mt-2 text-sm leading-6 text-[#637266]">সাইটের পরিচিতি, সাপোর্ট যোগাযোগ, হোমপেজ ঘোষণা এবং checkout-এর অনুমোদিত অপশন নিয়ন্ত্রণ করুন।</p>
    {params?.notice && <p role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-900">{params.notice === "saved" ? "সেটিংস সংরক্ষণ হয়েছে।" : "সেটিংস সংরক্ষণ হয়নি।"}</p>}
    {params?.openai && <p role="status" className={`mt-5 rounded-xl border p-3 text-sm font-semibold ${params.openai === "saved" ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-amber-200 bg-amber-50 text-amber-900"}`}>{params.openai === "saved" ? "ChatGPT domain-এর TXT record configuration সংরক্ষিত হয়েছে। DNS-এ record যোগ ও ChatGPT-তে verify এখনো বাকি।" : params.openai === "invalid" ? "TXT record-এর host/value সঠিকভাবে দিন।" : "TXT record সংরক্ষণ করা যায়নি। Admin permission ও database migration যাচাই করুন।"}</p>}
    {params?.growth && <p role="status" className={`mt-5 rounded-xl border p-3 text-sm font-semibold ${params.growth === "saved" ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-amber-200 bg-amber-50 text-amber-900"}`}>{params.growth === "saved" ? "Growth & Tracking configuration সংরক্ষিত হয়েছে।" : params.growth === "missing" ? "Enable করার আগে provider ID/token দিতে হবে।" : params.growth === "invalid" ? "ID/token format বা input যাচাই করুন।" : "Configuration সংরক্ষণ করা যায়নি। Migration ও database permission যাচাই করুন।"}</p>}
    {error && <p className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Settings table পড়া যায়নি। Migration প্রয়োগ হয়েছে কি না যাচাই করুন।</p>}
    <section className="mt-8 rounded-3xl border border-[#dce8d9] bg-white p-5 shadow-sm sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-black uppercase tracking-widest text-[#9a7624]">Growth operations</p><h2 className="mt-1 text-2xl font-black">Growth & Tracking Center</h2><p className="mt-2 max-w-3xl text-sm leading-6 text-[#667568]">Search engine ownership verification, analytics এবং advertising platform-এর configuration এক জায়গায় পরিচালনা করুন।</p></div><span className="rounded-full bg-[#edf4e9] px-3 py-1.5 text-xs font-bold">Configuration only</span></div>
      <div className="mt-5 grid gap-3 sm:grid-cols-3"><div className="rounded-2xl bg-[#f4f8f1] p-4"><p className="text-xs font-bold text-[#6d7b6e]">Search verification</p><p className="mt-1 text-2xl font-black">{integrations.filter(x=>x.category==="verification").length}</p><p className="text-xs text-[#718071]">Google · Bing · Yandex · Meta · Pinterest</p></div><div className="rounded-2xl bg-[#f4f8f1] p-4"><p className="text-xs font-bold text-[#6d7b6e]">Analytics</p><p className="mt-1 text-2xl font-black">3</p><p className="text-xs text-[#718071]">GA4 · GTM · Clarity</p></div><div className="rounded-2xl bg-[#f4f8f1] p-4"><p className="text-xs font-bold text-[#6d7b6e]">Advertising</p><p className="mt-1 text-2xl font-black">5</p><p className="text-xs text-[#718071]">Meta · Google · Pinterest · TikTok · UET</p></div></div>
      <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950"><strong>Privacy-first:</strong> এই পর্যায়ে ID/token নিরাপদে সংরক্ষণ ও verification meta tag প্রকাশ করা হবে। Analytics/marketing script এখনো load হবে না। Consent manager, event deduplication ও server-side conversion QA সম্পন্ন না হওয়া পর্যন্ত কোনো pixel চালু হবে না। Arbitrary JavaScript গ্রহণ করা হয় না।</div>
      {groups.map(group => <div key={group} className="mt-8"><h3 className="text-lg font-black">{group}</h3><div className="mt-3 grid gap-4 lg:grid-cols-2">{integrations.filter(item=>item.group===group).map(item=>{const row=configured.get(item.key);const savedValue=String((row?.config as Record<string,string>|null)?.[item.field]??"");return <form key={item.key} action={saveIntegration} className="rounded-2xl border border-[#dfe8dc] bg-[#fcfdfb] p-4 sm:p-5"><input type="hidden" name="integration_key" value={item.key}/><div className="flex items-start justify-between gap-3"><div><h4 className="font-extrabold">{item.name}</h4><p className="mt-1 text-xs leading-5 text-[#748074]">{item.help}</p></div><span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${row?.enabled ? "bg-emerald-100 text-emerald-800" : savedValue ? "bg-blue-50 text-blue-800" : "bg-slate-100 text-slate-600"}`}>{row?.enabled ? "Enabled" : savedValue ? "Configured · off" : "Not configured"}</span></div><label className="mt-4 block text-xs font-bold text-[#425447]" htmlFor={item.key}>{item.label}</label><input id={item.key} name="value" type="text" autoComplete="off" spellCheck={false} maxLength={500} placeholder={item.placeholder} defaultValue={savedValue} className="mt-1.5 w-full rounded-xl border border-[#d9e3d5] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#39764c] focus:ring-2 focus:ring-[#39764c]/15"/><label className="mt-3 flex items-center gap-2 text-xs font-semibold text-[#536356]"><input type="checkbox" name="enabled" defaultChecked={Boolean(row?.enabled)} className="h-4 w-4 accent-[#17452c]"/> Mark as enabled</label><div className="mt-4 flex items-center justify-between gap-2"><span className="text-[11px] text-[#849084]">{row?.updated_at ? `Updated ${new Date(row.updated_at).toLocaleDateString("en-GB")}` : "Not saved yet"}</span><AdminConfirmSubmitButton confirmMessage="এই integration-এর configuration এবং enabled/disabled অবস্থা সংরক্ষণ করতে চান? Analytics ও marketing script consent safeguards ছাড়া চালু হবে না।" className="rounded-xl bg-[#17452c] px-4 py-2 text-xs font-extrabold text-white">Save configuration</AdminConfirmSubmitButton></div></form>})}</div></div>)}
    </section>
    <section className="mt-6 rounded-3xl border border-[#dce8d9] bg-white p-5 shadow-sm sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-black uppercase tracking-widest text-[#9a7624]">AI business verification</p><h2 className="mt-1 text-2xl font-black">ChatGPT Business · Domain Verification</h2><p className="mt-2 text-sm leading-6 text-[#667568]">AGRIVA-এর agriva.com.bd domain-এর জন্য ChatGPT থেকে পাওয়া DNS TXT verification record সংরক্ষণ ও সেটআপ নির্দেশনা।</p></div><span className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800">DNS verification pending</span></div>
      <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950"><strong>গুরুত্বপূর্ণ:</strong> এখানে TXT record সংরক্ষণ করলেই domain verified হবে না। OpenAI-এর দেখানো exact TXT record তোমার domain DNS provider-এ যোগ করতে হবে, তারপর ChatGPT-তে ফিরে Verify domain চাপতে হবে। এই ফর্ম DNS পরিবর্তন করে না এবং verification status দাবি করে না।</div>
      <form action={saveOpenAIDomainRecord} className="mt-5 grid gap-4 rounded-2xl border border-[#dfe8dc] bg-[#fcfdfb] p-4 sm:p-5">
        <div><label className="block text-xs font-bold text-[#425447]" htmlFor="openai-domain">Domain</label><input id="openai-domain" value="agriva.com.bd" readOnly className="mt-1.5 w-full rounded-xl border border-[#d9e3d5] bg-slate-50 px-3 py-2.5 text-sm text-slate-700"/></div>
        <div><label className="block text-xs font-bold text-[#425447]" htmlFor="openai-record-host">TXT record name / host</label><input id="openai-record-host" name="record_host" type="text" maxLength={253} defaultValue={String((configured.get("openai_chatgpt_business")?.config as Record<string,string>|null)?.record_host ?? "@")} required className="mt-1.5 w-full rounded-xl border border-[#d9e3d5] bg-white px-3 py-2.5 text-sm"/><p className="mt-1 text-xs text-[#748074]">ChatGPT যে host/name দেখাবে সেটিই হুবহু দিন।</p></div>
        <div><label className="block text-xs font-bold text-[#425447]" htmlFor="openai-txt-value">TXT record value</label><textarea id="openai-txt-value" name="txt_value" rows={3} maxLength={500} required spellCheck={false} autoComplete="off" defaultValue={String((configured.get("openai_chatgpt_business")?.config as Record<string,string>|null)?.txt_value ?? "")} placeholder="ChatGPT Business থেকে পাওয়া exact TXT value এখানে paste করুন" className="mt-1.5 w-full rounded-xl border border-[#d9e3d5] bg-white px-3 py-2.5 text-sm"/></div>
        <div className="flex flex-wrap items-center justify-between gap-3"><span className="text-xs text-[#748074]">Record type: TXT · Saved config is not proof of verification.</span><AdminConfirmSubmitButton confirmMessage="OpenAI-এর TXT record value AGRIVA admin settings-এ সংরক্ষণ করতে চান? এটি DNS-এ publish করবে না।" className="rounded-xl bg-[#17452c] px-4 py-2.5 text-sm font-extrabold text-white">Save TXT record</AdminConfirmSubmitButton></div>
      </form>
      <ol className="mt-5 list-decimal space-y-2 pl-5 text-sm leading-6 text-[#536356]"><li>ChatGPT Business / Business Hub-এ AGRIVA business claim খুলে Website domain verification নির্বাচন করো।</li><li>OpenAI-এর দেখানো TXT record-এর type, host/name এবং value কপি করে উপরের ফর্মে save করো।</li><li>তোমার domain DNS provider-এ একই TXT record যোগ করো।</li><li>DNS record public হওয়া পর্যন্ত অপেক্ষা করো; এরপর ChatGPT-তে ফিরে Verify domain চাপো। DNS propagation-এ ২৪ ঘণ্টা পর্যন্ত লাগতে পারে।</li></ol>
      <p className="mt-4 text-xs leading-5 text-[#7b887d]">Verification TXT value admin settings-এ সীমাবদ্ধ থাকবে। OpenAI থেকে পাওয়া value ছাড়া কোনো অনুমানভিত্তিক token ব্যবহার করবে না।</p>
    </section>
    <section className="mt-6 rounded-2xl border border-[#dfe8dc] bg-white p-5"><h2 className="font-black">SEO, AEO & privacy roadmap</h2><div className="mt-3 grid gap-3 text-sm sm:grid-cols-2"><p><strong>Search & indexing:</strong> Sitemap, robots, canonical, IndexNow submission ও webmaster verification.</p><p><strong>Structured data:</strong> Organization, WebSite, Product, Article ও Breadcrumb JSON-LD validation.</p><p><strong>Measurement:</strong> UTM attribution, GA4 ecommerce events, transaction ID deduplication ও admin traffic exclusion.</p><p><strong>Consent:</strong> পৃথক analytics/marketing consent, withdrawal, audit trail ও script gating.</p></div><p className="mt-4 text-xs text-[#788579]">পরবর্তী ধাপে Consent & Event pipeline যোগ হলে তবেই Analytics/Advertising integration runtime-এ সক্রিয় করা হবে।</p></section>
    <div className="mt-6 grid gap-4">{[
      {key:"order_confirmation_sms_template",label:"Order Confirmation SMS Template",description:"English + বাংলা সংক্ষিপ্ত বার্তা। শুধু {{order_id}} ও {{total_amount}} variable ব্যবহার করুন। SMS rollout flag বন্ধ থাকলে এই template সংরক্ষিত থাকলেও কোনো SMS যাবে না।",type:"textarea"},
      {key:"site_name",label:"সাইটের নাম",description:"Public brand name",type:"text"},
      {key:"support_phone",label:"সাপোর্ট ফোন",description:"কাস্টমার সাপোর্টের ফোন নম্বর",type:"text"},
      {key:"support_email",label:"সাপোর্ট ইমেইল",description:"কাস্টমার সাপোর্টের ইমেইল",type:"email"},
      {key:"homepage_notice",label:"হোমপেজ ঘোষণা",description:"খালি রাখলে কোনো ঘোষণা দেখানো হবে না",type:"textarea"},
      {key:"homepage_hero_title",label:"হোমপেজের প্রধান শিরোনাম",description:"হোমপেজের hero section-এর বড় শিরোনাম",type:"textarea"},
      {key:"homepage_hero_subtitle",label:"হোমপেজের পরিচিতি",description:"প্রধান শিরোনামের নিচের বর্ণনা",type:"textarea"},
      {key:"cod_enabled",label:"Cash on delivery",description:"COD checkout চালু বা বন্ধ",type:"boolean"},
      {key:"online_payment_enabled",label:"Online payment",description:"নিরাপত্তার জন্য verified integration ছাড়া চালু করা যাবে না",type:"boolean"},
    ].map(field=><form key={field.key} action={async (formData)=>{ "use server"; const key=String(formData.get("key")??"");const value=String(formData.get("value")??"");const allowed=["site_name","support_phone","support_email","homepage_notice","homepage_hero_title","homepage_hero_subtitle","cod_enabled","online_payment_enabled","order_confirmation_sms_template"];if(!allowed.includes(key))redirect("/admin/settings?notice=invalid");const {supabase}=await requireAdminPage("settings.write");const {error:saveError}=await supabase.rpc("admin_update_site_setting",{p_key:key,p_value:value});revalidatePath("/admin/settings");revalidatePath("/");redirect(saveError?"/admin/settings?notice=error":"/admin/settings?notice=saved");}} className="rounded-2xl border border-[#dfe8dc] bg-white p-5 shadow-sm"><input type="hidden" name="key" value={field.key}/><div className="flex flex-wrap items-start justify-between gap-2"><div><h2 className="font-black">{field.label}</h2><p className="mt-1 text-sm text-[#748074]">{field.description}</p></div><span className="rounded-full bg-[#edf4e9] px-2.5 py-1 text-xs font-bold">{field.key}</span></div>{field.type==="textarea"?<textarea aria-label={field.label} name="value" maxLength={field.key==="order_confirmation_sms_template"?320:1000} rows={field.key==="order_confirmation_sms_template"?2:3} defaultValue={values.get(field.key)??(field.key==="order_confirmation_sms_template"?DEFAULT_ORDER_CONFIRMATION_SMS_TEMPLATE:"")} className="mt-4 w-full rounded-xl border border-[#d9e3d5] px-3 py-2.5 text-sm"/>:field.type==="boolean"?<select aria-label={field.label} name="value" defaultValue={values.get(field.key)??(field.key==="online_payment_enabled"?"false":"true")} className="mt-4 w-full rounded-xl border border-[#d9e3d5] bg-white px-3 py-2.5 text-sm"><option value="true">Enabled</option><option value="false">Disabled</option></select>:<input aria-label={field.label} name="value" type={field.type} required={field.key==="site_name"} maxLength={field.key==="site_name"?120:1000} defaultValue={values.get(field.key)??""} className="mt-4 w-full rounded-xl border border-[#d9e3d5] px-3 py-2.5 text-sm"/>}{field.key==="order_confirmation_sms_template"&&<p className="mt-2 text-xs font-semibold text-[#536356]">Allowed variables: {"{{order_id}}"} and {"{{total_amount}}"} · Maximum 320 characters. Unknown variables and markup will be rejected by the SMS sender.</p>}{field.key==="online_payment_enabled"&&<p className="mt-2 text-xs font-semibold text-amber-800">Online payment enable করার চেষ্টা করলে database RPC তা প্রত্যাখ্যান করবে।</p>}<div className="mt-4 flex justify-end"><AdminConfirmSubmitButton confirmMessage={field.type === "boolean" ? "এই গুরুত্বপূর্ণ platform setting পরিবর্তন করতে চান?" : "এই site setting সংরক্ষণ করতে চান?"} className="rounded-xl bg-[#17452c] px-4 py-2.5 text-sm font-extrabold text-white">Save setting</AdminConfirmSubmitButton></div></form>)}</div>
    <p className="mt-5 text-xs text-[#7b887d]">Growth & Tracking integration data আলাদা table-এ থাকে; সাধারণ site settings থেকে পৃথক।</p>
  </div></AdminPageLayout>;
}
