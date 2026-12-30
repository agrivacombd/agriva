import { AdminPage as AdminPageLayout, AdminErrorState, AdminEmptyState } from "@/components/admin/ui/AdminPrimitives";
import OptimizedImage from "@/components/ui/OptimizedImage";
import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdminPage, type AdminCapability } from "@/lib/admin/authz";
import TaxonomyFields from "@/components/admin/TaxonomyFields";
import AdminCreateProductForm from "@/components/admin/AdminCreateProductForm";
import AdminProductImages from "@/components/admin/AdminProductImages";
import ProductRemovalControls from "@/components/admin/ProductRemovalControls";
import AdminProductAiSeo from "@/components/admin/AdminProductAiSeo";
import AdminProductDescriptionEditor from "@/components/admin/AdminProductDescriptionEditor";
import { MAX_PRODUCT_DESCRIPTION_HTML_LENGTH, sanitizeProductDescription } from "@/lib/marketplace/product-description";
import { getCategory, getSubcategory } from "@/lib/marketplace/taxonomy";

async function requireAdmin(capability: AdminCapability = "catalog.read") {
  const { supabase } = await requireAdminPage(capability);
  return supabase;
}

async function saveProduct(formData: FormData) {
  "use server";
  const productId = String(formData.get("productId") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const slug = String(formData.get("slug") ?? "").trim().toLowerCase();
  const description = sanitizeProductDescription(String(formData.get("description") ?? ""));
  if (description.length > MAX_PRODUCT_DESCRIPTION_HTML_LENGTH) {
    redirect("/admin/products?notice=description-too-long");
  }
  const regularPrice = Number(formData.get("price"));
  const discountAmountText = String(formData.get("discount_amount") ?? "").trim();
  const discountAmount = discountAmountText ? Number(discountAmountText) : 0;
  const price = regularPrice - discountAmount;
  const stock = Number(formData.get("stock"));
  const commission = Number(formData.get("commission"));
  const status = String(formData.get("status") ?? "");
  const shippingClass = String(formData.get("shipping_class") ?? "");
  const shippingWeightText = String(formData.get("shipping_weight_grams") ?? "").trim();
  const shippingWeight = shippingClass === "paddy" && shippingWeightText ? Number(shippingWeightText) : null;
  const categorySlug = String(formData.get("category_slug") ?? "").trim();
  const subcategorySlug = String(formData.get("subcategory_slug") ?? "").trim();
  const categoryEntry = categorySlug ? getCategory(categorySlug) : undefined;
  const subcategoryEntry = categorySlug && subcategorySlug ? getSubcategory(categorySlug, subcategorySlug) : undefined;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(productId) || !name || slug.length < 3 || slug.length > 90 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !Number.isFinite(regularPrice) || regularPrice <= 0 || !Number.isFinite(discountAmount) || discountAmount < 0 || discountAmount >= regularPrice || !Number.isFinite(price) || price <= 0 ||
      !Number.isInteger(stock) || stock < 0 || !Number.isFinite(commission) || commission < 0 || commission > 100 ||
      !["draft", "active", "paused", "sold_out"].includes(status) ||
      !["packet","paddy"].includes(shippingClass) || (shippingClass === "paddy" && (!Number.isSafeInteger(shippingWeight) || Number(shippingWeight) < 1)) || (shippingClass === "packet" && shippingWeight !== null) ||
      (!categorySlug ? Boolean(subcategorySlug) : !categoryEntry || Boolean(subcategorySlug && !subcategoryEntry))) {
    redirect("/admin/products?notice=invalid");
  }

  const supabase = await requireAdmin("catalog.edit");
  const { error: productError } = await supabase.rpc("admin_update_product", {
    p_product_id: productId, p_name: name, p_slug: slug, p_description: description || null,
    p_price: price, p_stock: stock, p_commission_percent: commission, p_status: status,
  });
  const { error: originalPriceError } = productError ? { error: productError } : await supabase.from("products").update({
    original_price: discountAmount > 0 ? regularPrice : null,
  }).eq("id", productId);
  const { error: categoryError } = productError ? { error: productError } : await supabase.rpc("admin_set_product_taxonomy", {
    p_product_id: productId, p_category_slug: categorySlug || null, p_subcategory_slug: subcategorySlug || null,
  });
  revalidatePath("/admin");
  revalidatePath("/admin/products");
  revalidatePath("/marketplace");
  revalidatePath("/sitemap.xml");
  const { error: shippingError } = productError || categoryError ? { error: productError || categoryError } : await supabase.rpc("admin_set_product_shipping", { p_product_id: productId, p_shipping_class: shippingClass, p_shipping_weight_grams: shippingWeight });
  redirect(productError || originalPriceError || categoryError || shippingError ? "/admin/products?notice=error" : "/admin/products?notice=saved");
}

async function activateDraftProduct(formData: FormData) {
  "use server";
  const productId = String(formData.get("productId") ?? "");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(productId)) {
    redirect("/admin/products?notice=activation-invalid");
  }

  const supabase = await requireAdmin("catalog.edit");
  const { data: product, error: lookupError } = await supabase
    .from("products")
    .select("id,name,slug,description,price,stock,reseller_commission_percent,status,deleted_at")
    .eq("id", productId)
    .maybeSingle();

  if (lookupError || !product || product.deleted_at || product.status !== "draft") {
    redirect("/admin/products?notice=activation-invalid");
  }

  // Reuse the existing audited admin update RPC, supplying the stored values so
  // publishing a draft cannot fail because unrelated edit-form fields were omitted.
  const { error } = await supabase.rpc("admin_update_product", {
    p_product_id: product.id,
    p_name: product.name,
    p_slug: product.slug,
    p_description: product.description,
    p_price: Number(product.price),
    p_stock: Number(product.stock),
    p_commission_percent: Number(product.reseller_commission_percent),
    p_status: "active",
  });

  revalidatePath("/admin");
  revalidatePath("/admin/products");
  revalidatePath("/marketplace");
  revalidatePath("/sitemap.xml");
  redirect(error ? "/admin/products?notice=activation-error" : "/admin/products?notice=activated");
}

async function manageProduct(formData: FormData) {
  "use server";
  const productId = String(formData.get("productId") ?? "");
  const intent = String(formData.get("intent") ?? "");
  const confirmSlug = String(formData.get("confirmSlug") ?? "");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(productId) || !["trash", "restore", "permanent"].includes(intent)) redirect("/admin/products?notice=invalid");
  const supabase = await requireAdmin("catalog.delete");
  if (intent === "permanent") {
    const { data: target, error: lookupError } = await supabase.from("products").select("slug,deleted_at").eq("id", productId).maybeSingle();
    if (lookupError || !target?.deleted_at || target.slug !== confirmSlug) redirect("/admin/products?status=trash&notice=invalid-confirmation");
  }
  const rpc = intent === "trash" ? "admin_trash_marketplace_product" : intent === "restore" ? "admin_restore_marketplace_product" : "admin_permanently_delete_marketplace_product";
  const { error } = await supabase.rpc(rpc, { p_product_id: productId });
  revalidatePath("/admin");
  revalidatePath("/admin/products");
  revalidatePath("/marketplace");
  revalidatePath("/sitemap.xml");
  redirect(error ? "/admin/products?notice=delete-error" : intent === "trash" ? "/admin/products?notice=trashed" : intent === "restore" ? "/admin/products?notice=restored" : "/admin/products?status=trash&notice=permanently-deleted");
}

export default async function AdminProductsPage({ searchParams }: { searchParams?: Promise<{ notice?: string; status?: string; q?: string; edit?: string; page?: string }> }) {
  const supabase = await requireAdmin();
  const params = await searchParams;
  const requestedStatus = params?.status ?? "all";
  const activeStatus = ["all", "draft", "active", "paused", "sold_out", "trash"].includes(requestedStatus) ? requestedStatus : "all";
  const searchTerm = String(params?.q ?? "").trim().slice(0, 120);
  const page = Math.max(1, Math.min(10000, Number.parseInt(String(params?.page ?? "1"), 10) || 1));
  const pageSize = 20;
  const editId = String(params?.edit ?? "");
  const productQuery = supabase.from("products")
    .select("id,name,slug,description,price,original_price,stock,reseller_commission_percent,status,farmer_id,category,category_slug,subcategory_slug,image_url,image_urls,shipping_class,shipping_weight_grams,updated_at,deleted_at,sku,seo_title,seo_description,focus_keyword,seo_keywords,highlights,image_alt")
    .order("updated_at", { ascending: false });
  let filteredQuery = productQuery;
  if (activeStatus === "trash") filteredQuery = filteredQuery.not("deleted_at", "is", null);
  else {
    filteredQuery = filteredQuery.is("deleted_at", null);
    if (activeStatus !== "all") filteredQuery = filteredQuery.eq("status", activeStatus);
  }
  if (searchTerm) filteredQuery = filteredQuery.ilike("name", `%${searchTerm}%`);
  const { data: products, error } = await filteredQuery.range((page - 1) * pageSize, page * pageSize - 1);
  const countQuery = supabase.from("products").select("id", { count: "exact", head: true });
  let filteredCountQuery = activeStatus === "trash" ? countQuery.not("deleted_at", "is", null) : countQuery.is("deleted_at", null);
  if (activeStatus !== "all" && activeStatus !== "trash") filteredCountQuery = filteredCountQuery.eq("status", activeStatus);
  if (searchTerm) filteredCountQuery = filteredCountQuery.ilike("name", `%${searchTerm}%`);
  const { count: totalCount } = await filteredCountQuery;
  const { data: editProduct } = editId && /^[0-9a-f-]{36}$/i.test(editId) ? await supabase.from("products").select("id,name,slug,description,price,original_price,stock,reseller_commission_percent,status,farmer_id,category,category_slug,subcategory_slug,image_url,image_urls,shipping_class,shipping_weight_grams,updated_at,deleted_at,sku,seo_title,seo_description,focus_keyword,seo_keywords,highlights,image_alt").eq("id",editId).maybeSingle() : { data: null };
  const selectedProduct = editProduct && (activeStatus === "trash" ? Boolean(editProduct.deleted_at) : !editProduct.deleted_at) ? editProduct : null;
  const queryString = (changes: Record<string, string>) => {
    const params = new URLSearchParams({ status: activeStatus, q: searchTerm, page: String(page), ...changes });
    return `/admin/products?${params.toString()}`;
  };

  return <AdminPageLayout className="mx-auto min-h-[calc(100vh-68px)] w-full max-w-[1600px] px-4 py-5 text-[#17351f] sm:px-6 sm:py-7 xl:px-8">
    <div className="min-w-0">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-extrabold uppercase tracking-[.18em] text-[#a47b20]">Marketplace catalogue</p><h1 className="mt-2 text-2xl font-black sm:text-3xl">পণ্য ব্যবস্থাপনা</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-[#637266]">নাম, বিবরণ, মূল্য, স্টক, রিসেলার কমিশন, ছবি ও পণ্যের অবস্থা পরিবর্তন করুন। পরিবর্তনগুলো audit log-এ সংরক্ষিত হবে।</p></div><Link href="/admin/products" className="hidden text-xs font-semibold text-[#54705b] sm:inline-flex">সব পণ্য দেখুন</Link></div>
      {params?.notice && <p role="status" className={`mt-5 rounded-xl border p-3 text-sm font-semibold ${params.notice === "saved" ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-red-200 bg-red-50 text-red-800"}`}>{params.notice === "saved" ? "পণ্যের তথ্য আপডেট হয়েছে।" : params.notice === "activated" ? "পণ্যটি Active হয়েছে এবং Marketplace-এ প্রকাশের জন্য আপডেট করা হয়েছে।" : params.notice === "activation-invalid" ? "পণ্যটি আর Draft অবস্থায় নেই বা পাওয়া যায়নি। তালিকা Refresh করে দেখুন।" : params.notice === "activation-error" ? "পণ্য Active করা যায়নি। Admin permission ও database migration যাচাই করুন।" : params.notice === "invalid" ? "সঠিক তথ্য দিন; কমিশন ০ থেকে ১০০-এর মধ্যে হতে হবে এবং সর্বোচ্চ ৪টি ছবি দিন।" : params.notice === "description-too-long" ? "বিবরণ ২,৫০,০০০ অক্ষরের বেশি। কোনো লেখা কেটে সেভ হয়নি; বিবরণ ভাগ করে আবার চেষ্টা করুন।" : "আপডেট করা যায়নি। Product schema ও storage যাচাই করুন।"}</p>}
      {error && <div className="mt-5"><AdminErrorState title="পণ্য তালিকা পড়া যায়নি" description="Database migration এবং product schema যাচাই করুন।"/></div>}
      <details className="mt-5 rounded-2xl border border-[#dfe8dc] bg-white p-4"><summary className="cursor-pointer font-extrabold text-[#17452c]">＋ নতুন পণ্য যোগ করুন</summary><AdminCreateProductForm /></details>
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">{[{ label: "Total products", value: totalCount ?? "—" }, { label: "Current page", value: page }, { label: "Showing", value: products?.length ?? 0 }, { label: "Page size", value: pageSize }].map(item => <div key={item.label} className="rounded-2xl border border-[#dfe8dc] bg-white p-4"><p className="text-xs font-semibold text-[#637266]">{item.label}</p><p className="mt-2 text-2xl font-black">{item.value}</p></div>)}</div>
      <form method="get" className="mt-6 flex flex-col gap-3 rounded-2xl border border-[#dfe8dc] bg-white p-4 sm:flex-row">
        <input name="q" defaultValue={searchTerm} placeholder="পণ্যের নাম দিয়ে খুঁজুন..." className="min-h-11 min-w-0 flex-1 rounded-xl border px-3 py-2" />
        <select aria-label="Filter products by status" name="status" defaultValue={activeStatus} className="min-h-11 rounded-xl border bg-white px-3 py-2">
          <option value="all">সব Product</option><option value="draft">Draft</option><option value="active">Published / Active</option><option value="paused">Paused</option><option value="sold_out">Sold out</option><option value="trash">Trash</option>
        </select>
        <button className="min-h-11 rounded-xl bg-[#17452c] px-5 font-bold text-white">খুঁজুন / Filter</button>
        <Link href="/admin/products" className="inline-flex min-h-11 items-center justify-center rounded-xl border px-4 text-sm font-bold">Reset</Link>
      </form>
      <p className="mt-3 text-sm text-[#637266]">Page {page} · {products?.length ?? 0}টি পণ্য · {activeStatus}</p>
      <div role="region" aria-label="Products table, horizontally scrollable" tabIndex={0} className="mt-5 overflow-x-auto rounded-2xl border border-[#dfe8dc] bg-white"><table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-[#f2f7ef] text-[#47604d]"><tr><th className="p-4">পণ্য</th><th className="p-4">মূল্য</th><th className="p-4">স্টক</th><th className="p-4">অবস্থা</th><th className="p-4">আপডেট</th><th className="p-4 text-right">Action</th></tr></thead><tbody>{(products ?? []).map(p => <tr key={p.id} className="border-t border-[#e7eee4] hover:bg-[#fafcf8]"><td className="p-3"><div className="flex items-center gap-3">{p.image_url ? <OptimizedImage src={p.image_url} alt="" className="h-12 w-12 rounded-lg object-cover" /> : <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-[#eef4e9] text-xs">AGRIVA</div>}<div><p className="font-bold">{p.name}</p><p className="text-xs text-[#7b887d]">{p.sku ?? p.slug}</p></div></div></td><td className="p-3 font-semibold">{p.original_price && Number(p.original_price) > Number(p.price) && <span className="mr-2 text-xs text-[#7b887d] line-through">৳{Number(p.original_price).toLocaleString("en-BD")}</span>}৳{Number(p.price).toLocaleString("en-BD")}</td><td className="p-3">{p.stock}</td><td className="p-3"><span className="rounded-full bg-[#edf4e9] px-3 py-1 text-xs font-bold">{p.deleted_at ? "Trash" : p.status}</span></td><td className="p-3 text-xs text-[#637266]">{new Date(p.updated_at).toLocaleDateString("en-GB")}</td><td className="p-3 text-right"><div className="flex flex-wrap justify-end gap-2"><Link className="rounded-lg border border-[#bcd1ba] px-3 py-2 font-bold text-[#17452c]" href={queryString({ edit: p.id })}>Edit</Link>{!p.deleted_at && p.status === "draft" && <form action={activateDraftProduct}><input type="hidden" name="productId" value={p.id}/><button className="rounded-lg bg-[#17452c] px-3 py-2 font-bold text-white">Active করুন</button></form>}</div></td></tr>)}</tbody></table></div>
      <div className="mt-4 flex items-center justify-between gap-3"><Link aria-disabled={page === 1} className={`rounded-xl border px-4 py-2 text-sm font-bold ${page === 1 ? "pointer-events-none opacity-40" : ""}`} href={queryString({ page: String(Math.max(1, page - 1)), edit: "" })}>← Previous</Link><span className="text-sm text-[#637266]">Page {page}</span><Link aria-disabled={page * pageSize >= (totalCount ?? 0)} className={`rounded-xl border px-4 py-2 text-sm font-bold ${page * pageSize >= (totalCount ?? 0) ? "pointer-events-none opacity-40" : ""}`} href={queryString({ page: String(page + 1), edit: "" })}>Next →</Link></div>
      {selectedProduct && <div className="mt-7 flex items-center justify-between"><h2 className="text-xl font-black">পণ্য সম্পাদনা: {selectedProduct.name}</h2><Link href={queryString({ edit: "" })} className="rounded-xl border px-4 py-2 text-sm font-bold">Close editor</Link></div>}
      <div className="mt-5 grid min-w-0 gap-4">{(selectedProduct ? [selectedProduct] : []).map(p => <form key={p.id} action={saveProduct} className="min-w-0 rounded-2xl border border-[#dfe8dc] bg-white p-4 shadow-sm sm:p-5">
        <input type="hidden" name="productId" value={p.id}/>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div><p className="font-black">{p.name}</p><p className="mt-1 text-xs text-[#7b887d]">ID {p.id.slice(0, 8)} · Seller {p.farmer_id?.slice(0, 8) ?? "—"}</p></div><div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-[#edf4e9] px-3 py-1 text-xs font-extrabold">{p.deleted_at ? "Trash" : p.status}</span><ProductRemovalControls id={p.id} slug={p.slug} trashed={Boolean(p.deleted_at)} action={manageProduct}/></div></div>
        <div className="grid min-w-0 gap-3 sm:gap-4 md:grid-cols-2 xl:grid-cols-3">
          <label className="text-sm font-bold">পণ্যের নাম<input name="name" required maxLength={160} defaultValue={p.name} className="mt-1.5 min-h-11 w-full min-w-0 rounded-xl border border-[#d9e3d5] px-3 py-2.5 font-normal"/></label>
          <label className="text-sm font-bold">Product URL Slug<input name="slug" required maxLength={90} minLength={3} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" defaultValue={p.slug ?? ""} className="mt-1.5 w-full rounded-xl border px-3 py-2.5 font-normal"/></label>
          <label className="text-sm font-bold">মূল বিক্রয়মূল্য (৳)<input name="price" type="number" min="0.01" step="0.01" required defaultValue={p.original_price && Number(p.original_price) > Number(p.price) ? p.original_price : p.price} className="mt-1.5 w-full rounded-xl border px-3 py-2.5 font-normal"/></label>
          <label className="text-sm font-bold">ফিক্সড ডিসকাউন্ট (৳)<input name="discount_amount" type="number" min="0" step="0.01" defaultValue={p.original_price && Number(p.original_price) > Number(p.price) ? Number(p.original_price) - Number(p.price) : ""} className="mt-1.5 w-full rounded-xl border px-3 py-2.5 font-normal" placeholder="ছাড় না থাকলে ০ রাখুন"/></label>
          <label className="text-sm font-bold">স্টক<input name="stock" type="number" min="0" step="1" required defaultValue={p.stock} className="mt-1.5 w-full rounded-xl border px-3 py-2.5 font-normal"/></label>
          <label className="text-sm font-bold">রিসেলার কমিশন (%)<input name="commission" type="number" min="0" max="100" step="0.01" required defaultValue={p.reseller_commission_percent} className="mt-1.5 w-full rounded-xl border px-3 py-2.5 font-normal"/></label>
          <label className="text-sm font-bold">ডেলিভারি শ্রেণি<select name="shipping_class" defaultValue={p.shipping_class ?? "packet"} className="mt-1.5 w-full rounded-xl border bg-white px-3 py-2.5 font-normal"><option value="packet">প্যাকেট (এক অর্ডারে ৳৭০; ধানের সাথে অতিরিক্ত চার্জ নেই)</option><option value="paddy">ধান (ওজনভিত্তিক)</option></select></label>
          <label className="text-sm font-bold">ধানের প্রতি ইউনিটের ওজন (গ্রাম)<input name="shipping_weight_grams" type="number" min="1" max="1000000" step="1" defaultValue={p.shipping_weight_grams ?? ""} className="mt-1.5 w-full rounded-xl border px-3 py-2.5 font-normal" placeholder="শুধু ধানের জন্য, যেমন 1000"/></label>
          <TaxonomyFields categorySlug={p.category_slug} subcategorySlug={p.subcategory_slug} legacyCategory={p.category}/>
          <label className="text-sm font-bold">অবস্থা<select name="status" defaultValue={p.status} className="mt-1.5 w-full rounded-xl border bg-white px-3 py-2.5 font-normal"><option value="draft">Draft</option><option value="active">Active</option><option value="paused">Paused</option><option value="sold_out">Sold out</option></select></label>
          <div className="flex items-end"><button className="w-full rounded-xl bg-[#17452c] px-4 py-3 text-sm font-extrabold text-white">Save changes</button></div>
          <AdminProductDescriptionEditor value={sanitizeProductDescription(p.description ?? "")} productName={p.name} />
          <AdminProductAiSeo productId={p.id} initialSeo={{ seo_title: p.seo_title || "", seo_description: p.seo_description || "", focus_keyword: p.focus_keyword || "", seo_keywords: p.seo_keywords || [], highlights: p.highlights || [], image_alt: p.image_alt || "" }}/>
          <AdminProductImages productId={p.id} initialUrls={[...(Array.isArray(p.image_urls) ? p.image_urls : []), ...(p.image_url ? [p.image_url] : [])].filter((value, index, all) => all.indexOf(value) === index).slice(0, 4)}/>
        </div>
        <p className="mt-3 text-xs text-[#7b887d]">Last updated: {new Date(p.updated_at).toLocaleDateString("en-GB")} {p.sku ? `· SKU ${p.sku}` : ""}</p>
      </form>)}
      {!products?.length && !error && <AdminEmptyState title="Database-এ এখনো কোনো পণ্য নেই" description="Sample preview products বাস্তব database পণ্য নয়।"/>}</div>
    </div>
  </AdminPageLayout>;
}
