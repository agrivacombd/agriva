"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AdminEmptyState, AdminErrorState, AdminLoadingState, AdminNotice,
  AdminPanel, AdminSectionHeader, AdminStatusBadge,
} from "@/components/admin/ui/AdminPrimitives";

type ModuleKey = "marketplace" | "plant_market";
type Permission = "read" | "create" | "update";
type SellerRow = {
  id: string; user_id: string; module: ModuleKey; permission: Permission | string;
  scope_id: string | null; status: "active" | "suspended" | "revoked" | "expired";
  granted_at: string; expires_at: string | null; reason: string | null;
  profile: null | { id: string; full_name: string | null; phone: string | null; business_name: string | null; business_address: string | null; business_district: string | null; trade_license_number: string | null; trade_license_expiry: string | null };
  organization: null | { id: string; owner_id: string; name: string; organization_type: string; status: string };
  gardener: null | { user_id: string; district: string | null; gardening_types: string[]; experience_note: string | null; verification_status: string };
};
type SellerGroup = { key: string; userId: string; module: ModuleKey; scopeId: string | null; rows: SellerRow[]; profile: SellerRow["profile"]; organization: SellerRow["organization"]; gardener: SellerRow["gardener"] };
type Feedback = { tone: "success" | "error"; text: string } | null;
const permissions: Permission[] = ["read", "create", "update"];

export default function SellerManagementDashboard() {
  const [rows, setRows] = useState<SellerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<Record<string, Permission[]>>({});
  const [expiryDates, setExpiryDates] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [profileDrafts, setProfileDrafts] = useState<Record<string, Record<string, string>>>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [moduleFilter, setModuleFilter] = useState<"all" | ModuleKey>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "suspended" | "inactive">("all");

  const groups = useMemo<SellerGroup[]>(() => {
    const map = new Map<string, SellerGroup>();
    for (const row of rows) {
      const key = [row.user_id, row.module, row.scope_id || "global"].join(":");
      const current = map.get(key);
      if (current) current.rows.push(row);
      else map.set(key, {
        key, userId: row.user_id, module: row.module, scopeId: row.scope_id,
        rows: [row], profile: row.profile, organization: row.organization,
        gardener: row.gardener,
      });
    }
    return [...map.values()];
  }, [rows]);

  const visibleGroups = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase();
    return groups.filter((group) => {
      if (moduleFilter !== "all" && group.module !== moduleFilter) return false;
      const isSuspended = group.rows.some((row) => row.status === "suspended");
      const isActive = group.rows.some((row) => row.status === "active");
      const status = isSuspended ? "suspended" : isActive ? "active" : "inactive";
      if (statusFilter !== "all" && status !== statusFilter) return false;
      if (!query) return true;
      const haystack = [
        group.profile?.full_name,
        group.profile?.phone,
        group.profile?.business_name,
        group.organization?.name,
        group.userId,
        group.gardener?.district,
      ].filter(Boolean).join(" ").toLocaleLowerCase();
      return haystack.includes(query);
    });
  }, [groups, searchQuery, moduleFilter, statusFilter]);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const response = await fetch("/api/admin/seller-management", { cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Seller তালিকা লোড করা যায়নি।");
      const nextRows = Array.isArray(data.sellers) ? data.sellers as SellerRow[] : [];
      setRows(nextRows);
      const groupKeys = [...new Set(nextRows.map(row => [row.user_id, row.module, row.scope_id || "global"].join(":")))];
      setSelected(Object.fromEntries(groupKeys.map(key => {
        const groupRows = nextRows.filter(row => [row.user_id, row.module, row.scope_id || "global"].join(":") === key);
        return [key, groupRows.filter(row => row.status === "active").map(row => row.permission).filter((p): p is Permission => permissions.includes(p as Permission))];
      })));
      setExpiryDates(Object.fromEntries(groupKeys.map(key => {
        const groupRows = nextRows.filter(row => [row.user_id, row.module, row.scope_id || "global"].join(":") === key);
        const expiry = groupRows.find(row => row.status === "active" && row.expires_at)?.expires_at || "";
        return [key, expiry ? expiry.slice(0, 10) : ""];
      })));
    } catch (error) {
      setRows([]);
      setLoadError(error instanceof Error ? error.message : "Network error.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  function reasonFor(key: string) { return (reasons[key] || "").trim(); }
  function updateReason(key: string, value: string) { setReasons(current => ({ ...current, [key]: value })); }
  function expiryFor(group: SellerGroup) { return expiryDates[group.key] ?? ""; }
  function updateExpiry(group: SellerGroup, value: string) {
    setExpiryDates(current => ({ ...current, [group.key]: value }));
  }
  function draftFor(group: SellerGroup) {
    return profileDrafts[group.key] || {
      full_name: group.profile?.full_name || "",
      business_name: group.profile?.business_name || "",
      business_address: group.profile?.business_address || "",
      business_district: group.profile?.business_district || "",
      trade_license_number: group.profile?.trade_license_number || "",
      trade_license_expiry: group.profile?.trade_license_expiry || "",
      organization_name: group.organization?.name || "",
      organization_type: group.organization?.organization_type || "",
      gardener_district: group.gardener?.district || "",
      gardening_types: (group.gardener?.gardening_types || []).join(", "),
      experience_note: group.gardener?.experience_note || "",
    };
  }
  function updateDraft(group: SellerGroup, field: string, value: string) {
    setProfileDrafts(current => ({ ...current, [group.key]: { ...draftFor(group), ...current[group.key], [field]: value } }));
  }

  async function submit(group: SellerGroup, body: Record<string, unknown>, success: string) {
    const reason = reasonFor(group.key);
    if (reason.length < 10 || reason.length > 500) {
      setFeedback({ tone: "error", text: "কারণ ১০–৫০০ অক্ষরের মধ্যে লিখুন।" });
      return;
    }
    setSaving(group.key);
    setFeedback(null);
    try {
      const response = await fetch("/api/admin/seller-management", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, user_id: group.userId, module: group.module, scope_id: group.scopeId, reason }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "পরিবর্তন সংরক্ষণ করা যায়নি।");
      setFeedback({ tone: "success", text: success });
      setReasons(current => ({ ...current, [group.key]: "" }));
      setEditing(null);
      await load();
    } catch (error) {
      setFeedback({ tone: "error", text: error instanceof Error ? error.message : "Network error." });
    } finally {
      setSaving(null);
    }
  }

  return (
    <AdminPanel className="mt-6">
      <AdminSectionHeader
        title="Seller access & profile controls"
        description="Plant Market ও Marketplace-এর seller access, permission, suspension এবং business profile পরিচালনা করুন। প্রতিটি পরিবর্তনের কারণ audit log-এ সংরক্ষিত হয়।"
        action={<AdminStatusBadge tone="neutral">{groups.length} seller module records</AdminStatusBadge>}
      />
      <div className="mb-4 grid gap-3 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-muted)] p-3 sm:grid-cols-[minmax(0,1fr)_180px_180px_auto]">
        <label className="text-xs font-bold text-[var(--admin-ink-muted)]">Search seller, phone, business or ID
          <input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} maxLength={160} placeholder="নাম, ফোন, ব্যবসা বা User ID লিখুন" className="admin-input mt-1 min-h-10 w-full rounded-lg px-3 text-sm font-normal"/>
        </label>
        <label className="text-xs font-bold text-[var(--admin-ink-muted)]">Module
          <select value={moduleFilter} onChange={(event) => setModuleFilter(event.target.value as "all" | ModuleKey)} className="admin-input mt-1 min-h-10 w-full rounded-lg px-3 text-sm font-normal">
            <option value="all">সব module</option><option value="marketplace">Marketplace</option><option value="plant_market">Plant Market</option>
          </select>
        </label>
        <label className="text-xs font-bold text-[var(--admin-ink-muted)]">Access status
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as "all" | "active" | "suspended" | "inactive")} className="admin-input mt-1 min-h-10 w-full rounded-lg px-3 text-sm font-normal">
            <option value="all">সব status</option><option value="active">Active</option><option value="suspended">Suspended</option><option value="inactive">Revoked / expired</option>
          </select>
        </label>
        <div className="flex items-end justify-between gap-2 sm:justify-end">
          <span className="pb-2 text-xs text-[var(--admin-ink-muted)]">{visibleGroups.length} / {groups.length}</span>
          <button type="button" onClick={() => { setSearchQuery(""); setModuleFilter("all"); setStatusFilter("all"); void load(); }} disabled={loading} className="min-h-10 rounded-lg border border-[var(--admin-border-strong)] bg-white px-3 text-sm font-semibold disabled:opacity-50">Reset</button>
        </div>
      </div>
      {feedback && <div className="mb-4"><AdminNotice tone={feedback.tone === "success" ? "success" : "danger"}>{feedback.text}</AdminNotice></div>}
      {loading && <AdminLoadingState label="Seller access records লোড হচ্ছে…"/>}
      {!loading && loadError && <AdminErrorState title="Seller records লোড করা যায়নি" description={loadError} action={<button type="button" onClick={() => void load()} className="rounded-lg border border-rose-300 bg-white px-3 py-2 font-bold">আবার চেষ্টা করুন</button>}/>}
      {!loading && !loadError && groups.length === 0 && <AdminEmptyState title="কোনো seller access record নেই" description="Admin থেকে Plant Market বা Marketplace seller appoint করলে এখানে দেখা যাবে।"/>}
      {!loading && !loadError && groups.length > 0 && visibleGroups.length === 0 && <AdminEmptyState title="কোনো মিল পাওয়া যায়নি" description="Search বা filter পরিবর্তন করে আবার চেষ্টা করুন।"/>}
      {!loading && !loadError && visibleGroups.length > 0 && <div className="space-y-4">
        {visibleGroups.map(group => {
          const activePermissions = group.rows.filter(row => row.status === "active").map(row => row.permission);
          const isSuspended = group.rows.some(row => row.status === "suspended");
          const isActive = activePermissions.length > 0;
          const isEditing = editing === group.key;
          const draft = draftFor(group);
          return <article key={group.key} className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-base font-extrabold text-[var(--admin-ink)]">{group.profile?.full_name || "নাম পাওয়া যায়নি"}</p>
                <p className="mt-1 break-all font-mono text-[11px] text-[var(--admin-ink-muted)]">{group.userId}</p>
                <p className="mt-1 text-sm text-[var(--admin-ink-muted)]">Phone: {group.profile?.phone || "Not provided"}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <AdminStatusBadge tone={group.module === "marketplace" ? "info" : "success"}>{group.module === "marketplace" ? "Marketplace" : "Plant Market"}</AdminStatusBadge>
                  <AdminStatusBadge tone={isSuspended ? "warning" : isActive ? "success" : "neutral"}>{isSuspended ? "Suspended" : isActive ? "Active" : "Revoked / expired"}</AdminStatusBadge>
                  {group.module === "marketplace" && <AdminStatusBadge tone="neutral">Organization scoped</AdminStatusBadge>}
                </div>
                {group.organization && <p className="mt-2 text-sm font-semibold text-[var(--admin-ink)]">{group.organization.name} <span className="font-normal text-[var(--admin-ink-muted)]">· {group.organization.organization_type} · {group.organization.status}</span></p>}
                <p className="mt-2 text-xs text-[var(--admin-ink-muted)]">Current permissions: {activePermissions.length ? activePermissions.join(", ") : "None active"}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setEditing(isEditing ? null : group.key)} className="min-h-9 rounded-lg border border-[var(--admin-border-strong)] bg-white px-3 text-xs font-bold"> {isEditing ? "Close editor" : "Edit profile"} </button>
              </div>
            </div>

            {isEditing && <div className="mt-4 grid gap-3 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-muted)] p-4 sm:grid-cols-2">
              <label className="text-xs font-bold">Seller name<input value={draft.full_name} onChange={e => updateDraft(group,"full_name",e.target.value)} maxLength={120} className="admin-input mt-1 min-h-10 w-full rounded-lg px-3 text-sm"/></label>
              <label className="text-xs font-bold">Business name<input value={draft.business_name} onChange={e => updateDraft(group,"business_name",e.target.value)} maxLength={160} className="admin-input mt-1 min-h-10 w-full rounded-lg px-3 text-sm"/></label>
              <label className="text-xs font-bold">Business address<input value={draft.business_address} onChange={e => updateDraft(group,"business_address",e.target.value)} maxLength={300} className="admin-input mt-1 min-h-10 w-full rounded-lg px-3 text-sm"/></label>
              <label className="text-xs font-bold">Business district<input value={draft.business_district} onChange={e => updateDraft(group,"business_district",e.target.value)} maxLength={100} className="admin-input mt-1 min-h-10 w-full rounded-lg px-3 text-sm"/></label>
              <label className="text-xs font-bold">Trade license number<input value={draft.trade_license_number} onChange={e => updateDraft(group,"trade_license_number",e.target.value)} maxLength={100} className="admin-input mt-1 min-h-10 w-full rounded-lg px-3 text-sm"/></label>
              <label className="text-xs font-bold">Trade license expiry<input type="date" value={draft.trade_license_expiry} onChange={e => updateDraft(group,"trade_license_expiry",e.target.value)} className="admin-input mt-1 min-h-10 w-full rounded-lg px-3 text-sm"/></label>
              {group.module === "marketplace" && group.organization && <>
                <label className="text-xs font-bold">Organization name<input value={draft.organization_name} onChange={e => updateDraft(group,"organization_name",e.target.value)} maxLength={180} className="admin-input mt-1 min-h-10 w-full rounded-lg px-3 text-sm"/></label>
                <label className="text-xs font-bold">Organization type<select value={draft.organization_type} onChange={e => updateDraft(group,"organization_type",e.target.value)} className="admin-input mt-1 min-h-10 w-full rounded-lg px-3 text-sm"><option value="company">Company</option><option value="shop">Shop / retailer</option><option value="dealer">Dealer</option><option value="cooperative">Cooperative</option><option value="farm_business">Farm business</option><option value="other">Other</option></select></label>
              </>}
              {group.module === "plant_market" && <>
                <label className="text-xs font-bold">Gardener district<input value={draft.gardener_district} onChange={e => updateDraft(group,"gardener_district",e.target.value)} maxLength={100} className="admin-input mt-1 min-h-10 w-full rounded-lg px-3 text-sm"/></label>
                <label className="text-xs font-bold">Gardening / product types (comma separated)<input value={draft.gardening_types} onChange={e => updateDraft(group,"gardening_types",e.target.value)} className="admin-input mt-1 min-h-10 w-full rounded-lg px-3 text-sm"/></label>
                <label className="text-xs font-bold sm:col-span-2">Experience note<textarea value={draft.experience_note} onChange={e => updateDraft(group,"experience_note",e.target.value)} maxLength={2000} rows={3} className="admin-input mt-1 w-full rounded-lg px-3 py-2 text-sm"/></label>
              </>}
              <div className="sm:col-span-2">
                <button type="button" disabled={saving === group.key} onClick={() => void submit(group,{kind:"profile",...draft,gardening_types:draft.gardening_types.split(",").map(value=>value.trim()).filter(Boolean)}, "Seller profile update হয়েছে; audit log-এ before/after সংরক্ষিত হয়েছে।")} className="min-h-10 rounded-lg bg-[var(--admin-primary)] px-4 text-sm font-bold text-white disabled:opacity-50">Save profile changes</button>
              </div>
            </div>}

            <div className="mt-4 border-t border-[var(--admin-border)] pt-4">
              <p className="text-sm font-extrabold text-[var(--admin-ink)]">Module permissions</p>
              <div className="mt-3 flex flex-wrap gap-4">
                {permissions.map(permission => <label key={permission} className="inline-flex items-center gap-2 text-sm font-semibold capitalize text-[var(--admin-ink)]">
                  <input type="checkbox" checked={(selected[group.key] || []).includes(permission)} disabled={isSuspended || saving === group.key} onChange={e => setSelected(current => ({...current,[group.key]:e.target.checked ? [...(current[group.key] || []),permission] : (current[group.key] || []).filter(value=>value!==permission)}))}/>
                  {permission}
                </label>)}
              </div>
              <label className="mt-4 block max-w-sm text-xs font-bold">Permission expiry (optional)
                <input type="date" value={expiryFor(group)} min={new Date().toISOString().slice(0, 10)} disabled={isSuspended || saving === group.key} onChange={e => updateExpiry(group,e.target.value)} className="admin-input mt-1 min-h-10 w-full rounded-lg px-3 text-sm"/>
                <span className="mt-1 block font-normal text-[var(--admin-ink-muted)]">ফাঁকা রাখলে permission-এর নির্দিষ্ট মেয়াদ থাকবে না। নির্বাচিত সব permission-এর জন্য একই তারিখ প্রযোজ্য হবে।</span>
              </label>
            </div>

            <label className="mt-4 block text-xs font-bold">Admin reason (required for every change)
              <textarea value={reasons[group.key] || ""} onChange={e => updateReason(group.key,e.target.value)} minLength={10} maxLength={500} rows={2} placeholder="কমপক্ষে ১০ অক্ষরে পরিবর্তনের কারণ লিখুন" className="admin-input mt-1 w-full rounded-lg px-3 py-2 text-sm"/>
            </label>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" disabled={saving === group.key || isSuspended || !reasonFor(group.key) || reasonFor(group.key).length < 10} onClick={() => void submit(group,{kind:"access",action:"update",permissions:selected[group.key] || [],expires_at:expiryFor(group) || null},"Seller permissions আপডেট হয়েছে এবং audit log-এ রেকর্ড হয়েছে।")} className="min-h-10 rounded-lg bg-[var(--admin-primary)] px-4 text-xs font-bold text-white disabled:opacity-50">Save permissions</button>
              {!isSuspended && isActive && <button type="button" disabled={saving === group.key || reasonFor(group.key).length < 10} onClick={() => void submit(group,{kind:"access",action:"suspend"},"Seller access suspend করা হয়েছে; audit log-এ রেকর্ড হয়েছে।")} className="min-h-10 rounded-lg border border-amber-300 bg-amber-50 px-4 text-xs font-bold text-amber-900 disabled:opacity-50">Suspend seller</button>}
              {isSuspended && <button type="button" disabled={saving === group.key || reasonFor(group.key).length < 10} onClick={() => void submit(group,{kind:"access",action:"reactivate"},"Seller access reactivate করা হয়েছে; audit log-এ রেকর্ড হয়েছে।")} className="min-h-10 rounded-lg border border-emerald-300 bg-emerald-50 px-4 text-xs font-bold text-emerald-900 disabled:opacity-50">Reactivate seller</button>}
              {(isActive || isSuspended) && <button type="button" disabled={saving === group.key || reasonFor(group.key).length < 10} onClick={() => { if (window.confirm("এই module-এর seller access স্থায়ীভাবে revoke করবেন?")) void submit(group,{kind:"access",action:"revoke"},"Seller module access revoke করা হয়েছে; audit log-এ রেকর্ড হয়েছে।"); }} className="min-h-10 rounded-lg border border-rose-200 bg-rose-50 px-4 text-xs font-bold text-rose-800 disabled:opacity-50">Revoke access</button>}
            </div>
            <p className="mt-2 text-[11px] leading-5 text-[var(--admin-ink-muted)]">Marketplace permission নির্দিষ্ট organization-এ সীমাবদ্ধ। Plant Market permission global seller module access। ফোন নম্বর ও verified OTP status এই editor থেকে পরিবর্তন করা যায় না।</p>
          </article>;
        })}
      </div>}
    </AdminPanel>
  );
}
