import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { findMarketplaceOrganizationWithAccess, hasPersonalMarketplaceSellerAccess } from "@/lib/authz/module-access";
import SellerProductEditForm from "@/components/seller/SellerProductEditForm";

export const metadata: Metadata = {
  title: "Edit Marketplace Product | AGRIVA",
  robots: { index: false, follow: false },
};

export default async function EditSellerProductPage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const { productId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(productId)) redirect("/seller/products?notice=not_found");

  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login?next=/seller/products");

  const [organizationAccess, personalSellerAccess] = await Promise.all([
    findMarketplaceOrganizationWithAccess("update"),
    hasPersonalMarketplaceSellerAccess(user.id),
  ]);
  if (!organizationAccess.allowed && !personalSellerAccess) redirect("/seller/products?notice=edit_forbidden");

  const ownershipFilters = [
    ...(organizationAccess.allowed ? [`organization_id.eq.${organizationAccess.organizationId}`] : []),
    ...(personalSellerAccess ? [`and(organization_id.is.null,farmer_id.eq.${user.id})`] : []),
  ];
  const { data: product, error } = await supabase.from("products")
    .select("id,name,slug,category_slug,subcategory_slug,price,stock,unit,description,seo_title,seo_description,focus_keyword,seo_keywords,status")
    .eq("id", productId)
    .eq("marketplace_channel", "marketplace")
    .or(ownershipFilters.join(","))
    .maybeSingle();

  if (error) redirect("/seller/products?notice=load_failed");
  if (!product) redirect("/seller/products?notice=not_found");

  return (
    <main className="min-h-screen bg-[#f5f8f1] px-4 py-8 text-[#17351f] sm:px-6">
      <div className="mx-auto max-w-4xl">
        <Link href="/seller/products" className="text-sm font-bold text-emerald-800 hover:underline">← পণ্যের তালিকায় ফিরুন</Link>
        <header className="mt-5 rounded-2xl bg-[#123b27] p-6 text-white">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-100">AGRIVA Organization Catalogue</p>
          <h1 className="mt-2 text-3xl font-black">পণ্যের তথ্য সম্পাদনা</h1>
          <p className="mt-2 text-sm text-emerald-50/90">নিজের পণ্য অথবা প্রতিষ্ঠানের অনুমোদিত catalog manager বা manager হিসেবে আপনার অনুমোদিত পণ্য সম্পাদনা করুন।</p>
        </header>
        <SellerProductEditForm product={product} />
      </div>
    </main>
  );
}
