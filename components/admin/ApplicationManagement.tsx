import Link from "next/link";
import { requireAdminPage } from "@/lib/admin/authz";
import { reviewModuleApplication } from "@/lib/admin/application-review";
import { appointSellerFromApplication } from "@/lib/admin/seller-appointment";
import AdminConfirmSubmitButton from "@/components/admin/AdminConfirmSubmitButton";
import { AdminPage, AdminErrorState, AdminEmptyState } from "@/components/admin/ui/AdminPrimitives";

type Scope = "identity" | "seller" | "plant";
type StatusFilter = "pending" | "approved" | "rejected" | "all";
type Props = { scope: Scope; status?: string; q?: string; category?: string };
type ApplicantContact = { user_id: string; email: string | null; auth_phone: string | null; phone_verified: boolean };
type SellerGrant = { user_id: string; scope_id: string | null; granted_at: string; reason: string | null };
type SellerOrganization = { id: string; name: string; organization_type: string; status: string };

const STATUS_FILTERS: StatusFilter[] = ["pending", "approved", "rejected", "all"];
const STATUS_LABELS: Record<StatusFilter, string> = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
  all: "All applications",
};
const STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-50 text-amber-800",
  under_review: "bg-sky-50 text-sky-800",
  approved: "bg-emerald-50 text-emerald-800",
  rejected: "bg-rose-50 text-rose-800",
  withdrawn: "bg-slate-100 text-slate-700",
};
const MODULE_LABELS: Record<string, string> = {
  plant_market: "Plant Market",
  marketplace: "Marketplace",
  employer: "Employer",
  transport: "Transport",
  sell_harvest: "Harvest",
  farm_management: "Farm management",
};
const SELLER_CATEGORY_LABELS: Record<string, string> = {
  retailer: "Retailer / shop",
  wholesaler: "Wholesaler",
  authorized_dealer: "Authorized dealer",
  manufacturer: "Manufacturer / brand",
  cooperative: "Cooperative",
  agri_service_provider: "Agricultural service provider",
  other_business: "Other business",
  nursery_owner: "Nursery owner / operator",
  plant_grower: "Plant grower",
  fruit_sapling_grower: "Fruit sapling grower",
  ornamental_plant_seller: "Ornamental plant seller",
  seed_cutting_seller: "Seeds / cuttings seller",
  plant_reseller: "Plant reseller",
  gardening_supplies: "Gardening supplies",
  hobby_gardener: "Hobby gardener",
};
const PLANT_CATEGORY_KEYS = new Set(["nursery_owner","plant_grower","fruit_sapling_grower","ornamental_plant_seller","seed_cutting_seller","plant_reseller","gardening_supplies","hobby_gardener"]);
const DETAIL_LABELS: Record<string, string> = {
  seller_category: "Seller category", organization_name: "Business / organization name", organization_type: "Organization type",
  business_address: "Business address", business_description: "Business description", trade_license: "Trade license", website: "Website",
  contact_name: "Contact person", contact_phone: "Application phone", district: "District", upazila: "Upazila / Thana", full_address: "Full address",
  identity_document_type: "Identity document", gardening_types: "Plant / product types", experience_note: "Experience", operating_model: "Growing / sourcing model",
  nursery_name: "Nursery name", nursery_address: "Nursery address", source_declaration: "Product source declaration",
  policy_accepted: "Seller policy accepted", policy_version: "Policy version", policy_accepted_at: "Consent time", evidence_types: "Submitted documents",
};
const EVIDENCE_TYPE_LABELS: Record<string, string> = {
  nid_front: "NID — front side",
  nid_back: "NID — back side",
  alternate_identity: "Alternative identity document",
  trade_license: "Trade license",
  farmer_card: "Farmer card",
  agriculture_certificate: "Agriculture / local authority certificate",
  identity_support: "Identity supporting document",
  business_registration: "Business registration",
  dealer_authorization: "Dealer authorization",
  supplier_invoice: "Supplier / purchase proof",
  nursery_photos: "Nursery / plant photos",
  nursery_registration: "Nursery registration",
  product_license: "Product authorization",
  other: "Other supporting document",
};

function textValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (Array.isArray(value)) return value.map(String).join(", ");
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export default async function ApplicationManagement({ scope, status, q = "", category = "" }: Props) {
  const { supabase } = await requireAdminPage("identity.review");
  const activeStatus: StatusFilter = STATUS_FILTERS.includes(status as StatusFilter)
    ? (status as StatusFilter)
    : "pending";
  const isSeller = scope === "seller";
  const isPlant = scope === "plant";
  const moduleKey = isSeller ? "marketplace" : isPlant ? "plant_market" : null;
  const directoryModule = moduleKey;
  const basePath = isSeller ? "/admin/seller-applications" : isPlant ? "/admin/plant-market-applications" : "/admin/identity-verification";
  const title = isSeller ? "Marketplace seller applications" : isPlant ? "Plant Market seller verification" : "Identity verification";
  const description = isSeller
    ? "Review Marketplace businesses, seller categories, business evidence and access decisions."
    : isPlant
      ? "Dedicated nursery and plant-seller review queue. Verify seller category, growing model, nursery details, product types and private evidence before granting Plant Market access."
      : "Review private identity evidence and module-access requests. Approval grants the requested module permissions.";

  let query = supabase.from("module_access_applications")
    .select("id,user_id,module,applicant_type,organization_id,status,applicant_data,review_note,reviewed_by,reviewed_at,created_at,updated_at")
    .order("created_at", { ascending: false }).limit(500);
  if (moduleKey) query = query.eq("module", moduleKey);
  if (activeStatus === "pending") query = query.in("status", ["pending", "under_review"]);
  if (activeStatus === "approved" || activeStatus === "rejected") query = query.eq("status", activeStatus);

  const { data, error } = await query;
  const applications = data || [];
  const ids = applications.map((item) => item.id);
  const userIds = [...new Set(applications.map((item) => item.user_id))];
  const contactUserIds = [...new Set(applications.filter((item) => item.module === "plant_market" || item.module === "marketplace").map((item) => item.user_id))];

  const [pendingCount, approvedCount, rejectedCount, allCount, eventsResult, sellerGrantsResult] = await Promise.all([
    supabase.from("module_access_applications").select("id", { count: "exact", head: true })
      .in("status", ["pending", "under_review"]).match(moduleKey ? { module: moduleKey } : {}),
    supabase.from("module_access_applications").select("id", { count: "exact", head: true })
      .eq("status", "approved").match(moduleKey ? { module: moduleKey } : {}),
    supabase.from("module_access_applications").select("id", { count: "exact", head: true })
      .eq("status", "rejected").match(moduleKey ? { module: moduleKey } : {}),
    supabase.from("module_access_applications").select("id", { count: "exact", head: true })
      .match(moduleKey ? { module: moduleKey } : {}),
    ids.length ? supabase.from("module_access_application_events")
      .select("id,application_id,actor_id,event_type,note,created_at")
      .in("application_id", ids).order("created_at", { ascending: false }).limit(1000)
      : Promise.resolve({ data: [], error: null }),
    directoryModule ? supabase.from("user_module_grants")
      .select("user_id,scope_id,granted_at,reason")
      .eq("module", directoryModule).eq("permission", "create").eq("status", "active")
      .eq("scope_type", directoryModule === "marketplace" ? "organization" : "global")
      .order("granted_at", { ascending: false }).limit(500)
      : Promise.resolve({ data: [], error: null }),
  ]);

  const sellerGrantRows = (sellerGrantsResult.data || []) as SellerGrant[];
  const directoryUserIds = [...new Set(sellerGrantRows.map((grant) => grant.user_id))];
  const directoryOrgIds = [...new Set(sellerGrantRows.map((grant) => grant.scope_id).filter((id): id is string => Boolean(id)))];
  const allUserIds = [...new Set([...userIds, ...directoryUserIds])];
  const contactUserIds = [...new Set([
    ...applications.filter((item) => item.module === "plant_market" || item.module === "marketplace").map((item) => item.user_id),
    ...directoryUserIds,
  ])];

  const [profilesResult, contactsResult, organizationsResult, sourceApplicationsResult] = await Promise.all([
    allUserIds.length ? supabase.from("profiles").select("id,full_name").in("id", allUserIds) : Promise.resolve({ data: [], error: null }),
    contactUserIds.length ? supabase.rpc("admin_get_seller_application_contacts", { p_user_ids: contactUserIds }) : Promise.resolve({ data: [], error: null }),
    directoryOrgIds.length ? supabase.from("organizations").select("id,name,organization_type,status").in("id", directoryOrgIds) : Promise.resolve({ data: [], error: null }),
    directoryUserIds.length ? supabase.from("module_access_applications")
      .select("id,user_id,module,applicant_data,created_at").in("user_id", directoryUserIds)
      .in("module", ["plant_market", "marketplace"]).order("created_at", { ascending: false }).limit(1000)
      : Promise.resolve({ data: [], error: null }),
  ]);

  const profileNames = new Map((profilesResult.data || []).map((profile) => [profile.id, profile.full_name]));
  const contactsByUser = new Map<string, ApplicantContact>();
  for (const contact of (contactsResult.data || []) as ApplicantContact[]) {
    contactsByUser.set(contact.user_id, contact);
  }
  const organizationsById = new Map((organizationsResult.data || []).map((organization) => [organization.id, organization as SellerOrganization]));
  const sourceApplicationByUser = new Map<string, { id: string; module: string; applicant_data: Record<string, unknown> }>();
  for (const application of sourceApplicationsResult.data || []) {
    if (!sourceApplicationByUser.has(application.user_id)) {
      sourceApplicationByUser.set(application.user_id, {
        id: application.id,
        module: application.module,
        applicant_data: (application.applicant_data || {}) as Record<string, unknown>,
      });
    }
  }
  const activeSellerDirectory = sellerGrantRows.map((grant) => {
    const sourceApplication = sourceApplicationByUser.get(grant.user_id) || null;
    const sourceDetails = sourceApplication?.applicant_data || {};
    return {
      userId: grant.user_id,
      name: String(sourceDetails.contact_name || sourceDetails.organization_name || sourceDetails.nursery_name || profileNames.get(grant.user_id) || "Seller"),
      contact: contactsByUser.get(grant.user_id) || null,
      organization: grant.scope_id ? organizationsById.get(grant.scope_id) || null : null,
      grantedAt: grant.granted_at,
      reason: grant.reason,
      sourceApplication,
    };
  });
  const eventsByApplication = new Map<string, typeof eventsResult.data>();
  for (const event of eventsResult.data || []) {
    const current = eventsByApplication.get(event.application_id) || [];
    current.push(event);
    eventsByApplication.set(event.application_id, current);
  }

  const items = await Promise.all(applications.map(async (app) => {
    const details = (app.applicant_data || {}) as Record<string, unknown>;
    const paths = Array.isArray(details.evidence_paths)
      ? details.evidence_paths.filter((path): path is string =>
          typeof path === "string" && path.startsWith(app.user_id + "/")).slice(0, 5)
      : [];
    const evidenceTypes = Array.isArray(details.evidence_types)
      ? details.evidence_types.filter((type): type is string => typeof type === "string")
      : [];
    const signed = await Promise.all(paths.map(async (path, index) => {
      const { data: object } = await supabase.storage.from("identity-verification").createSignedUrl(path, 300);
      return object?.signedUrl
        ? { url: object.signedUrl, type: evidenceTypes[index] || "other" }
        : null;
    }));
    return {
      ...app,
      details,
      applicantName: String(details.contact_name || details.nursery_name || details.organization_name || profileNames.get(app.user_id) || app.applicant_type),
      contact: contactsByUser.get(app.user_id) || null,
      evidence: signed.filter((item): item is { url: string; type: string } => Boolean(item)),
      events: eventsByApplication.get(app.id) || [],
    };
  }));

  const needle = q.trim().toLocaleLowerCase();
  const filteredSellerDirectory = activeSellerDirectory.filter((seller) => !needle || [seller.name, seller.userId, seller.contact?.email, seller.contact?.auth_phone, seller.organization?.name, seller.sourceApplication?.id].join(" ").toLocaleLowerCase().includes(needle));
  const searchedItems = needle ? items.filter((app) => [
    app.id, app.user_id, app.applicantName, app.module, app.applicant_type,
    textValue(app.details.seller_category), textValue(app.details.district), textValue(app.details.upazila), textValue(app.details.full_address),
    textValue(app.details.business_address), textValue(app.details.nursery_name), textValue(app.contact?.email), textValue(app.contact?.auth_phone),
    textValue(app.details.nursery_address), textValue(app.details.gardening_types),
  ].join(" ").toLocaleLowerCase().includes(needle)) : items;
  const categoryKeys = Object.keys(SELLER_CATEGORY_LABELS);
  const activeCategory = isPlant && categoryKeys.includes(category) && PLANT_CATEGORY_KEYS.has(category) ? category : "";
  const filteredItems = activeCategory
    ? searchedItems.filter((app) => app.details.seller_category === activeCategory)
    : searchedItems;
  const plantCategoryCounts = isPlant ? Object.entries(SELLER_CATEGORY_LABELS).map(([key, label]) => ({
    key, label, count: items.filter((app) => app.details.seller_category === key).length,
  })).filter((item) => item.count > 0) : [];

  const counts: Record<StatusFilter, number | null> = {
    pending: pendingCount.error ? null : pendingCount.count,
    approved: approvedCount.error ? null : approvedCount.count,
    rejected: rejectedCount.error ? null : rejectedCount.count,
    all: allCount.error ? null : allCount.count,
  };
  const hasCountErrors = Object.values(counts).some((count) => count === null);

  return (
    <AdminPage className="!max-w-7xl !p-4 text-[#173b2d] sm:!p-6">
      <header className="relative isolate overflow-hidden rounded-[26px] border border-[#e2ebe0] bg-gradient-to-br from-white via-[#fbfdf9] to-[#eef6e9] p-5 shadow-[0_8px_28px_rgba(23,59,45,0.045)] sm:rounded-[28px] sm:p-7">
        <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-20 h-56 w-56 rounded-full border-[28px] border-[#d9ead3]/55" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-[#779080]">AGRIVA / Admin workspace</p>
            <h1 className="mt-2 text-2xl font-black tracking-tight text-[#173b2d] sm:text-[30px]">{title}</h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-[#637568]">{description}</p>
          </div>
          <Link href="/admin/audit" className="inline-flex min-h-10 items-center rounded-xl border border-[#dce7dc] bg-white/90 px-4 text-xs font-extrabold text-[#126b4f] shadow-sm transition hover:border-[#9ab99a] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700">View admin audit log ↗</Link>
        </div>
      </header>

      {isPlant && <section className="mt-5 rounded-2xl border border-[#dce9d8] bg-gradient-to-r from-[#f3f8ef] to-white p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><p className="text-[10px] font-extrabold uppercase tracking-[.16em] text-[#779080]">Plant Market review desk</p><h2 className="mt-1 text-lg font-black text-[#173b2d]">Nursery & plant seller checks</h2><p className="mt-1 text-xs leading-5 text-[#637568]">Review actual nursery operations and evidence; do not require a trade licence from every small grower or hobby seller.</p></div>
          <span className="rounded-xl border border-[#dce7dc] bg-white px-3 py-2 text-xs font-bold text-[#41634d]">{items.length} applications in current view</span>
        </div>
        {plantCategoryCounts.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{plantCategoryCounts.map((item) => <Link key={item.key} href={`${basePath}?status=${activeStatus}&category=${item.key}${q ? `&q=${encodeURIComponent(q)}` : ""}`} className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${activeCategory === item.key ? "border-[#126b4f] bg-[#eaf4eb] text-[#126b4f]" : "border-[#e1e9df] bg-white text-[#637568] hover:border-[#9bb8a3]"}`}>{item.label} <span className="ml-1 tabular-nums">{item.count}</span></Link>)}</div>}
      </section>}

      <section className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {STATUS_FILTERS.map((key) => (
          <Link key={key} href={`${basePath}?status=${key}${activeCategory ? `&category=${activeCategory}` : ""}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
            aria-current={activeStatus === key ? "page" : undefined}
            className={`group rounded-2xl border p-4 shadow-[0_2px_12px_rgba(23,59,45,0.025)] transition duration-150 hover:-translate-y-0.5 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${activeStatus === key ? "border-[#126b4f] bg-[#eaf4eb] ring-1 ring-[#126b4f]" : "border-[#e1e9df] bg-white hover:border-[#9bb8a3]"}`}>
            <span className="text-xs font-bold text-[#637568]">{STATUS_LABELS[key]}</span>
            <span className="mt-1 block text-2xl font-black tabular-nums">{counts[key] === null ? "—" : counts[key]!.toLocaleString("en-BD")}</span>
          </Link>
        ))}
      </section>

      {hasCountErrors && <p role="status" className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-950">এক বা একাধিক status count লোড করা যায়নি। “—” মানে unavailable; এটিকে শূন্য হিসেবে গণ্য করবেন না।</p>}

      {(isSeller || isPlant) && <section className="mt-6 rounded-2xl border border-[#dce9d8] bg-[#f7fbf5] p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[.16em] text-[#779080]">Approved access directory</p>
            <h2 className="mt-1 text-lg font-black text-[#173b2d]">Active {isPlant ? "Plant Market" : "Marketplace"} sellers</h2>
            <p className="mt-1 text-xs leading-5 text-[#637568]">Users with an active seller-create permission, including people appointed from an application in the other marketplace.</p>
          </div>
          <span className="rounded-xl border border-[#dce7dc] bg-white px-3 py-2 text-xs font-bold text-[#41634d]">{filteredSellerDirectory.length} active seller access records</span>
        </div>
        {filteredSellerDirectory.length > 0 ? <div className="mt-4 grid gap-3 lg:grid-cols-2">
          {filteredSellerDirectory.map((seller) => <article key={seller.userId + (seller.organization?.id || "plant")} className="rounded-xl border border-[#e1e9df] bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0"><h3 className="break-words text-sm font-black text-[#234b35]">{seller.name}</h3><p className="mt-1 break-all text-[11px] text-[#829084]">User ID: {seller.userId}</p></div>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-bold text-emerald-800">Active seller</span>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <div className="rounded-lg bg-[#f8faf6] p-2.5"><p className="text-[10px] font-bold text-[#829084]">Account email</p><p className="mt-1 break-all text-xs font-semibold">{seller.contact?.email || "Not available"}</p></div>
              <div className="rounded-lg bg-[#f8faf6] p-2.5"><p className="text-[10px] font-bold text-[#829084]">Verified phone</p><p className="mt-1 break-all text-xs font-semibold">{seller.contact?.auth_phone || "Not available"} · {seller.contact?.phone_verified ? "Verified" : "Unverified"}</p></div>
              {seller.organization && <div className="rounded-lg bg-[#f8faf6] p-2.5 sm:col-span-2"><p className="text-[10px] font-bold text-[#829084]">Marketplace organization</p><p className="mt-1 text-xs font-semibold">{seller.organization.name} · {seller.organization.organization_type.replaceAll("_"," ")} · {seller.organization.status}</p></div>}
              <div className="rounded-lg bg-[#f8faf6] p-2.5"><p className="text-[10px] font-bold text-[#829084]">Access granted</p><p className="mt-1 text-xs font-semibold">{new Date(seller.grantedAt).toLocaleString("en-GB")}</p></div>
              <div className="rounded-lg bg-[#f8faf6] p-2.5"><p className="text-[10px] font-bold text-[#829084]">Appointment source</p><p className="mt-1 text-xs font-semibold">{seller.sourceApplication ? MODULE_LABELS[seller.sourceApplication.module] : "Admin appointment"}</p></div>
            </div>
            {seller.sourceApplication && <Link href={`${seller.sourceApplication.module === "plant_market" ? "/admin/plant-market-applications" : "/admin/seller-applications"}?status=all&q=${encodeURIComponent(seller.sourceApplication.id)}`} className="mt-3 inline-flex text-xs font-bold text-[#126b4f] underline underline-offset-2">View original application ↗</Link>}
            {seller.reason && <p className="mt-2 break-words text-[10px] text-[#829084]">{seller.reason}</p>}
          </article>)}
        </div> : <div className="mt-4 rounded-xl border border-dashed border-[#dce7dc] bg-white p-4 text-sm text-[#718174]">No active seller appointments match this view.</div>}
      </section>}

      <form method="get" className="mt-5 flex flex-col gap-2 rounded-2xl border border-[#e1e9df] bg-white p-3 shadow-[0_2px_12px_rgba(23,59,45,0.025)] sm:flex-row">
        <input type="hidden" name="status" value={activeStatus}/>
        <input name="q" defaultValue={q} aria-label="Search applications" placeholder="Search applicant, business, user ID or application ID…"
          className="min-h-11 min-w-0 flex-1 rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-[#16835f] focus:ring-2 focus:ring-emerald-100"/>
        <button className="min-h-11 rounded-xl bg-[#126b4f] px-5 text-sm font-bold text-white">Search</button>
        {isPlant && <select name="category" defaultValue={activeCategory} aria-label="Filter by Plant Market seller category" className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm"><option value="">All seller categories</option>{Object.entries(SELLER_CATEGORY_LABELS).filter(([key]) => key in SELLER_CATEGORY_LABELS && PLANT_CATEGORY_KEYS.has(key)).map(([key,label]) => <option key={key} value={key}>{label}</option>)}</select>}
        {q || activeCategory ? <Link href={`${basePath}?status=${activeStatus}`} className="inline-flex min-h-11 items-center justify-center rounded-xl border px-4 text-sm font-bold">Clear filters</Link> : null}
      </form>

      {error && <div className="mt-5"><AdminErrorState title="Application list could not be loaded" description="Check the identity workflow migration and admin database access."/></div>}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-black">{isPlant ? "Plant Market applications" : STATUS_LABELS[activeStatus]} <span className="font-medium text-[#829084]">({filteredItems.length} shown)</span></h2>
        <p className="text-xs text-[#829084]">Newest first · up to 500 records per view</p>
      </div>

      <div className="mt-3 space-y-4">
        {filteredItems.map((app) => {
          const canReview = app.status === "pending" || app.status === "under_review";
          const additionalModule = app.module === "plant_market" ? "marketplace" : "plant_market";
          const additionalModuleLabel = additionalModule === "marketplace" ? "Marketplace Seller" : "Plant Market Seller";
          const detailGroups = [
            { title: "Seller / business information", keys: ["seller_category","organization_name","organization_type","business_address","business_description","trade_license","website","nursery_name","nursery_address","operating_model","gardening_types","experience_note"] },
            { title: "Location & declaration", keys: ["district","upazila","full_address","source_declaration","policy_accepted","policy_version","policy_accepted_at"] },
            { title: "Identity & submitted documents", keys: ["identity_document_type","evidence_types"] },
          ];
          return (
            <article key={app.id} className="rounded-2xl border border-[#e3ebe0] bg-white p-4 shadow-[0_3px_16px_rgba(23,59,45,0.035)] transition-shadow hover:shadow-[0_8px_24px_rgba(23,59,45,0.06)] sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#eaf4eb] px-3 py-1 text-xs font-bold">{MODULE_LABELS[app.module] || app.module}</span>
                    <span className={`rounded-full px-3 py-1 text-xs font-bold ${STATUS_STYLES[app.status] || "bg-slate-100 text-slate-700"}`}>{app.status.replaceAll("_", " ")}</span>
                  </div>
                  <h3 className="mt-3 break-words text-lg font-black">{app.applicantName}</h3>
                  <p className="mt-1 break-all text-xs text-[#788579]">Applicant: {app.user_id} · Submitted {new Date(app.created_at).toLocaleString("en-GB")}</p>
                  <p className="mt-1 break-all text-[11px] text-[#9aa49b]">Application ID: {app.id}</p>
                </div>
                {app.reviewed_at && <div className="rounded-xl bg-[#f5f8f3] px-3 py-2 text-right text-xs">
                  <p className="font-bold text-[#41634d]">{app.status === "approved" ? "Approved" : "Rejected"}</p>
                  <p className="mt-1 text-[#718174]">{new Date(app.reviewed_at).toLocaleString("en-GB")}</p>
                  <p className="mt-1 break-all text-[#718174]">By: {app.reviewed_by || "Admin"}</p>
                </div>}
              </div>

              <section className="mt-4 rounded-2xl border border-[#dce9d8] bg-[#fbfdf9] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-black text-[#234b35]">Applicant contact & verification</h4>
                  <span className={`rounded-full px-3 py-1 text-[11px] font-bold ${app.contact?.phone_verified ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"}`}>{app.contact?.phone_verified ? "SMS phone verified" : "Phone verification unavailable"}</span>
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    ["Applicant name", app.applicantName],
                    ["Account email", app.contact?.email || "Not available"],
                    ["Verified account phone", app.contact?.auth_phone || app.details.contact_phone || "Not available"],
                    ["Submitted phone", app.details.contact_phone || "—"],
                  ].map(([label,value]) => <div key={String(label)} className="min-w-0 rounded-xl border border-[#e6eee3] bg-white p-3"><p className="text-[10px] font-extrabold uppercase tracking-wide text-[#829084]">{String(label)}</p><p className="mt-1 break-all text-sm font-semibold text-[#294d39]">{String(value)}</p></div>)}
                </div>
                {contactsResult.error && <p className="mt-2 text-xs text-amber-800">Account email / verified phone lookup unavailable; application-submitted contact details are shown where available.</p>}
              </section>

              {detailGroups.map((group) => {
                const entries = group.keys.filter((key) => app.details[key] !== undefined && app.details[key] !== null && app.details[key] !== "");
                if (!entries.length) return null;
                return <section key={group.title} className="mt-4 rounded-2xl border border-[#e3ebe0] bg-white p-4">
                  <h4 className="text-sm font-black text-[#234b35]">{group.title}</h4>
                  <dl className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {entries.map((key) => {
                      const value = app.details[key];
                      const display = key === "seller_category"
                        ? SELLER_CATEGORY_LABELS[String(value)] || textValue(value)
                        : key === "evidence_types" && Array.isArray(value)
                          ? value.map((type) => EVIDENCE_TYPE_LABELS[String(type)] || String(type)).join(", ")
                          : Array.isArray(value) ? value.map((item) => String(item).replaceAll("_"," ")).join(", ")
                          : typeof value === "boolean" ? (value ? "Yes" : "No")
                          : textValue(value);
                      return <div key={key} className="min-w-0 rounded-xl bg-[#f8faf6] p-3">
                        <dt className="text-[11px] font-bold text-[#718174]">{DETAIL_LABELS[key] || key.replaceAll("_"," ")}</dt>
                        <dd className="mt-1 whitespace-pre-wrap break-words text-sm font-medium text-[#294d39]">{display}</dd>
                      </div>;
                    })}
                  </dl>
                </section>;
              })}

              {isPlant && <section className="mt-4 rounded-2xl border border-[#dce9d8] bg-[#fbfdf9] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="text-sm font-black text-[#234b35]">Plant Market verification details</h4><span className="text-[10px] font-bold uppercase tracking-wide text-[#779080]">Review before decision</span></div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {[["Nursery name",app.details.nursery_name],["Nursery location",app.details.nursery_address],["Operating model",app.details.operating_model],["Product / plant types",app.details.gardening_types],["Growing / selling experience",app.details.experience_note],["Product source declaration",app.details.source_declaration]].map(([label,value]) => <div key={String(label)} className="min-w-0 rounded-xl border border-[#e6eee3] bg-white p-3"><p className="text-[10px] font-extrabold uppercase tracking-wide text-[#829084]">{String(label)}</p><p className="mt-1 whitespace-pre-wrap break-words text-sm text-[#294d39]">{textValue(value)}</p></div>)}
                </div>
                <div className="mt-3 flex flex-wrap gap-2 text-[11px]">{[
                  ["Seller category",Boolean(app.details.seller_category)],["Contact & selected location",Boolean(app.details.contact_name && app.details.contact_phone && app.details.district && app.details.upazila && app.details.full_address)],["Nursery name & location",app.details.seller_category !== "nursery_owner" || Boolean(app.details.nursery_name && app.details.nursery_address)],["Source declaration",String(app.details.source_declaration || "").trim().length >= 20],["Supporting evidence",app.evidence.length > 0],["Seller policy consent",app.details.policy_accepted === true],
                ].map(([label,ok]) => <span key={String(label)} className={`rounded-full px-2.5 py-1 font-bold ${ok ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"}`}>{ok ? "✓" : "!"} {String(label)}</span>)}</div>
              </section>}

              {app.evidence.length > 0 && <div className="mt-4 flex flex-wrap gap-2">
                {app.evidence.map((item, index) => <a key={item.url} href={item.url} target="_blank" rel="noreferrer"
                  className="rounded-lg border border-[#dce7d9] px-3 py-2 text-xs font-bold text-[#126b4f]">{EVIDENCE_TYPE_LABELS[item.type] || "Supporting document"} · {index + 1} ↗</a>)}
              </div>}

              {app.review_note && <div className="mt-4 rounded-xl border border-rose-100 bg-rose-50 p-3">
                <p className="text-xs font-bold text-rose-800">Review note / rejection reason</p>
                <p className="mt-1 whitespace-pre-wrap text-sm text-rose-900">{app.review_note}</p>
              </div>}

              {app.events.length > 0 && <details className="mt-4 rounded-xl border border-[#edf1ea] p-3">
                <summary className="cursor-pointer text-xs font-bold text-[#496653]">Application history ({app.events.length} events)</summary>
                <ol className="mt-3 space-y-2">
                  {app.events.map((event) => <li key={event.id} className="border-l-2 border-[#cbdccf] pl-3 text-xs">
                    <p className="font-bold">{event.event_type.replaceAll("_", " ")}</p>
                    <p className="mt-1 text-[#788579]">{new Date(event.created_at).toLocaleString("en-GB")} · Actor: {event.actor_id || "System"}</p>
                    {event.note && <p className="mt-1 whitespace-pre-wrap">{event.note}</p>}
                  </li>)}
                </ol>
              </details>}

              {canReview && (app.module === "plant_market" || app.module === "marketplace") && <div className="mt-5 space-y-4 border-t border-[#edf1ea] pt-4">
                <form action={appointSellerFromApplication} className="space-y-3 rounded-2xl border border-[#cfe2d0] bg-[#f6fbf4] p-4">
                  <input type="hidden" name="applicationId" value={app.id}/>
                  <input type="hidden" name="expectedModule" value={app.module}/>
                  <input type="hidden" name="targetModules" value={app.module}/>
                  <div>
                    <h4 className="text-sm font-black text-[#234b35]">Seller appointment</h4>
                    <p className="mt-1 text-xs leading-5 text-[#637568]">This application automatically grants {app.module === "plant_market" ? "Plant Market" : "Marketplace"} access when approved. You can also appoint this applicant to the other seller marketplace.</p>
                  </div>
                  <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#dce9d8] bg-white p-3">
                    <input type="checkbox" name="targetModules" value={additionalModule} className="mt-0.5 h-4 w-4 accent-[#126b4f]"/>
                    <span><span className="block text-sm font-bold text-[#234b35]">Also appoint as {additionalModuleLabel}</span><span className="mt-0.5 block text-xs text-[#718174]">Grant separate module permissions without merging the two seller workspaces.</span></span>
                  </label>
                  {app.module === "plant_market" && <div className="grid gap-2 rounded-xl border border-[#e6eee3] bg-white p-3 sm:grid-cols-2">
                    <div className="sm:col-span-2"><p className="text-xs font-bold text-[#41634d]">Marketplace business details</p><p className="mt-1 text-[11px] text-[#829084]">Required only when “Also appoint as Marketplace Seller” is selected.</p></div>
                    <input name="marketplaceOrganizationName" maxLength={180} placeholder="Business / shop / organization name" aria-label="Marketplace organization name" className="min-h-10 rounded-lg border border-slate-200 px-3 text-sm"/>
                    <select name="marketplaceOrganizationType" defaultValue="" aria-label="Marketplace organization type" className="min-h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm">
                      <option value="">Select organization type</option><option value="company">Company</option><option value="shop">Shop / retailer</option><option value="dealer">Dealer</option><option value="cooperative">Cooperative</option><option value="farm_business">Farm business</option><option value="other">Other</option>
                    </select>
                  </div>}
                  <textarea name="reviewNote" maxLength={700} rows={2} placeholder="Appointment note (optional)" aria-label="Appointment note" className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"/>
                  <AdminConfirmSubmitButton confirmMessage="এই application approve করে নির্বাচিত module-গুলোতে seller access grant করবেন? ফোন verification ও organization scope server-এ যাচাই হবে।" className="min-h-11 rounded-xl bg-[#126b4f] px-4 text-sm font-bold text-white hover:bg-[#0f5942]">Approve & appoint seller</AdminConfirmSubmitButton>
                </form>
                <form action={reviewModuleApplication} className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                  <input type="hidden" name="applicationId" value={app.id}/>
                  <input type="hidden" name="expectedModule" value={app.module}/>
                  <input name="reviewNote" maxLength={1000} placeholder="Rejection reason (minimum 5 characters)" aria-label="Rejection reason" className="min-h-11 rounded-xl border border-slate-200 px-3 text-sm"/>
                  <AdminConfirmSubmitButton name="decision" value="rejected" requiredFieldName="reviewNote" requiredWhenValue="rejected" confirmMessage="এই application প্রত্যাখ্যান করবেন? Rejection note যাচাই করুন।" className="min-h-11 rounded-xl border border-rose-200 px-4 text-sm font-bold text-rose-700 hover:bg-rose-50">Reject application</AdminConfirmSubmitButton>
                </form>
              </div>}
              {canReview && app.module !== "plant_market" && app.module !== "marketplace" && <form action={reviewModuleApplication} className="mt-5 grid gap-3 border-t border-[#edf1ea] pt-4 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
                <input type="hidden" name="applicationId" value={app.id}/>
                <input name="reviewNote" maxLength={1000} placeholder="Review note (required when rejecting)" aria-label="Review note" className="min-h-11 rounded-xl border border-slate-200 px-3 text-sm"/>
                <AdminConfirmSubmitButton name="decision" value="rejected" requiredFieldName="reviewNote" requiredWhenValue="rejected" confirmMessage="এই application প্রত্যাখ্যান করবেন? Rejection note যাচাই করুন।" className="min-h-11 rounded-xl border border-rose-200 px-4 text-sm font-bold text-rose-700 hover:bg-rose-50">Reject</AdminConfirmSubmitButton>
                <AdminConfirmSubmitButton name="decision" value="approved" confirmMessage="এই application approve করবেন?" className="min-h-11 rounded-xl bg-[#126b4f] px-4 text-sm font-bold text-white hover:bg-[#0f5942]">Approve & grant access</AdminConfirmSubmitButton>
              </form>}
            </article>
          );
        })}
      </div>
      {!filteredItems.length && !error && <div className="mt-6"><AdminEmptyState title="No applications found" description="No applications match the selected status and search filters."/></div>}
    </AdminPage>
  );
}
