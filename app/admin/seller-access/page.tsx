import { requireAdminPage } from "@/lib/admin/authz";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { AdminPage, AdminPageHeader, AdminPanel, AdminSectionHeader, AdminTableFrame } from "@/components/admin/ui/AdminPrimitives";

async function saveSellerAccess(formData: FormData) {
  "use server";
  const userId=String(formData.get("userId")||"");
  const sellerModule=String(formData.get("module")||"");
  const scopeId=String(formData.get("scopeId")||"")||null;
  const permissions=formData.getAll("permissions").map(String);
  const suspended=formData.get("suspended")==="on";
  const reason=String(formData.get("reason")||"").trim();
  if (!userId || !["plant_market","marketplace"].includes(sellerModule) || reason.length<5) redirect("/admin/seller-access?notice=invalid");
  const {supabase}=await requireAdminPage("identity.review");
  const {error}=await supabase.rpc("admin_manage_seller_access",{
    p_user_id:userId,p_module:sellerModule,p_scope_id:scopeId,p_permissions:permissions,p_suspended:suspended,p_reason:reason
  });
  revalidatePath("/admin/seller-access"); revalidatePath("/admin/audit"); revalidatePath("/dashboard");
  redirect(error?"/admin/seller-access?notice=error":"/admin/seller-access?notice=saved");
}

async function saveOrganization(formData: FormData) {
  "use server";
  const id=String(formData.get("organizationId")||"");
  const name=String(formData.get("name")||"").trim();
  const type=String(formData.get("organizationType")||"");
  const reason=String(formData.get("reason")||"").trim();
  if (!id || name.length<2 || reason.length<5) redirect("/admin/seller-access?notice=invalid");
  const {supabase}=await requireAdminPage("identity.review");
  const {error}=await supabase.rpc("admin_update_seller_organization",{p_organization_id:id,p_name:name,p_organization_type:type,p_reason:reason});
  revalidatePath("/admin/seller-access"); revalidatePath("/admin/audit");
  redirect(error?"/admin/seller-access?notice=error":"/admin/seller-access?notice=saved");
}

export default async function AdminSellerAccessPage({searchParams}:{searchParams?:Promise<{notice?:string}>}) {
 const {supabase}=await requireAdminPage("identity.review");
 const params=await searchParams;
 const {data:grants,error}=await supabase.from("user_module_grants")
  .select("user_id,module,permission,scope_type,scope_id,status,reason")
  .in("module",["plant_market","marketplace"]).order("granted_at",{ascending:false}).limit(500);
 const userIds=[...new Set((grants||[]).map(x=>x.user_id))];
 const [{data:profiles},{data:organizations},{data:controls}] = await Promise.all([
  userIds.length?supabase.from("profiles").select("id,full_name,phone").in("id",userIds):Promise.resolve({data:[] as any[]}),
  supabase.from("organizations").select("id,owner_id,name,organization_type,status").in("owner_id",userIds.length?userIds:["00000000-0000-0000-0000-000000000000"]),
  userIds.length?supabase.from("admin_seller_access_controls").select("user_id,module,scope_id,suspended,reason").in("user_id",userIds):Promise.resolve({data:[] as any[]})
 ]);
 const keys=[...new Set((grants||[]).map(g=>g.user_id+"|"+g.module+"|"+(g.scope_id||"")))];
 const notices={saved:"Seller access/profile পরিবর্তন সংরক্ষিত হয়েছে।",invalid:"তথ্য ও কারণ (কমপক্ষে ৫ অক্ষর) সঠিকভাবে দিন।",error:"পরিবর্তন ব্যর্থ হয়েছে। Admin access, migration ও database logs যাচাই করুন।"} as Record<string,string>;
 return <AdminPage className="mx-auto w-full max-w-7xl p-4 sm:p-6">
  <AdminPageHeader eyebrow="Seller governance" title="Seller Permission & Account Management" description="নিয়োগের পর Seller-এর module permission, suspension/reactivation এবং Marketplace business profile নিয়ন্ত্রণ করুন। প্রতিটি পরিবর্তন audit log-এ রেকর্ড হয়।"/>
  {params?.notice&&<p role="status" className="mt-4 rounded-xl border p-3 text-sm">{notices[params.notice]||"Operation complete"}</p>}
  {error&&<p role="alert" className="mt-4 rounded-xl border border-red-300 p-3 text-sm">Seller grant list load failed.</p>}
  <AdminPanel className="mt-6"><AdminSectionHeader title="Seller access controls" description="Read/Create/Update permission এবং account status"/>
   {keys.length?keys.map(key=>{
    const [uid,module,scope]=key.split("|");
    const user=(profiles||[]).find(p=>p.id===uid);
    const org=(organizations||[]).find(o=>o.id===scope);
    const control=(controls||[]).find(c=>c.user_id===uid&&c.module===module&&(c.scope_id||"")===scope);
    const current=(grants||[]).filter(g=>g.user_id===uid&&g.module===module&&(g.scope_id||"")===scope&&g.status==="active").map(g=>g.permission);
    return <form action={saveSellerAccess} key={key} className="grid gap-3 border-t border-[var(--admin-border)] p-4 md:grid-cols-[1fr_2fr]">
      <input type="hidden" name="userId" value={uid}/><input type="hidden" name="module" value={module}/><input type="hidden" name="scopeId" value={scope}/>
      <div><p className="font-semibold">{user?.full_name||"Seller"}</p><p className="text-xs text-[var(--admin-ink-muted)]">{user?.phone||uid}</p><p className="mt-1 text-sm">{module==="plant_market"?"Plant Market":"Marketplace"}{org?" · "+org.name:""}</p><p className="text-xs">Current: {current.length?current.join(", "):"No active permissions"} · {control?.suspended?"Suspended":"Active"}</p></div>
      <div className="grid gap-3">
       <div className="flex flex-wrap gap-4">{["read","create","update"].map(p=><label key={p} className="flex items-center gap-2 text-sm"><input type="checkbox" name="permissions" value={p} defaultChecked={current.includes(p)}/>{p}</label>)}</div>
       <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="suspended" defaultChecked={!!control?.suspended}/> Suspend seller access (uncheck to reactivate)</label>
       <input name="reason" required minLength={5} maxLength={500} placeholder="Reason for this change (required)" className="admin-input min-h-10 rounded-lg px-3 text-sm"/>
       <button className="w-fit rounded-lg bg-[var(--admin-primary)] px-4 py-2 text-sm font-bold text-white">Save access</button>
      </div>
    </form>
   }):<p className="p-5 text-sm">কোনো Seller grant পাওয়া যায়নি।</p>}
  </AdminPanel>
  <AdminPanel className="mt-6"><AdminSectionHeader title="Marketplace business profiles" description="Seller organization name এবং type edit করুন; owner ও verification status অপরিবর্তিত থাকবে"/>
   <AdminTableFrame><table className="w-full min-w-[760px] text-left text-sm"><thead><tr><th className="p-3">Business</th><th className="p-3">Owner</th><th className="p-3">Edit profile</th></tr></thead><tbody>
   {(organizations||[]).map(org=><tr key={org.id} className="border-t border-[var(--admin-border)]"><td className="p-3"><b>{org.name}</b><p className="text-xs">{org.status}</p></td><td className="p-3 text-xs">{(profiles||[]).find(p=>p.id===org.owner_id)?.full_name||org.owner_id}</td><td className="p-3"><form action={saveOrganization} className="flex min-w-[400px] flex-wrap gap-2"><input type="hidden" name="organizationId" value={org.id}/><input name="name" defaultValue={org.name} required minLength={2} maxLength={180} className="admin-input min-h-9 rounded-lg px-2"/><select name="organizationType" defaultValue={org.organization_type} className="admin-input rounded-lg px-2">{["company","shop","dealer","cooperative","farm_business","other"].map(t=><option key={t}>{t}</option>)}</select><input name="reason" required minLength={5} maxLength={500} placeholder="Reason" className="admin-input min-h-9 rounded-lg px-2"/><button className="rounded-lg bg-[var(--admin-primary)] px-3 py-2 text-xs font-bold text-white">Save</button></form></td></tr>)}
   </tbody></table></AdminTableFrame>
  </AdminPanel>
 </AdminPage>;
}
