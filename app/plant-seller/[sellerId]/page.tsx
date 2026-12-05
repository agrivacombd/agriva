import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import PlantMarketMobileNav from "@/components/plant-market/PlantMarketMobileNav";
import OptimizedImage from "@/components/ui/OptimizedImage";

type Props = { params: Promise<{ sellerId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { sellerId } = await params;
  return {
    title: "Plant Seller Profile | AGRIVA Plant Market",
    description: "AGRIVA Plant Market-এর বিক্রেতার প্রকাশিত গাছ ও বাগান পণ্য দেখুন।",
    alternates: { canonical: `/plant-seller/${encodeURIComponent(sellerId)}` },
  };
}

const isUuid = (value: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

type PublicProduct = {
  id: string;
  name: string;
  slug: string;
  category: string;
  price: number | string;
  stock: number | string;
  unit: string | null;
  image_url: string | null;
};

export default async function PlantSellerPublicProfilePage({ params }: Props) {
  const { sellerId } = await params;
  if (!isUuid(sellerId)) notFound();

  const supabase = await createSupabaseServerClient();
  const [{ data: products, error: productsError }, { data: gardenerProfile }, { data: publicProfile }] = await Promise.all([
    supabase.from("plant_market_products")
      .select("id,name,slug,category,price,stock,unit,image_url")
      .eq("seller_id", sellerId)
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(60),
    supabase.rpc("get_public_plant_seller_verified", { p_seller_id: sellerId }),\n    supabase.from("plant_market_seller_public_profiles").select("display_name,bio").eq("seller_id", sellerId).maybeSingle(),
  ]);

  if (productsError || !products?.length) notFound();

  const sellerVerified = gardenerProfile === true;
  const publicProducts = products as PublicProduct[];

  return (
    <main className="min-h-screen bg-[#f5f8f1] px-4 pb-28 py-8 text-[#17351f] sm:px-6 sm:py-12">
      <div className="mx-auto max-w-5xl">
        <Link href="/plant-market" className="font-bold text-emerald-800 underline">← Plant Market</Link>
        <header className="mt-5 rounded-3xl bg-[#123b27] p-6 text-white sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[.16em] text-emerald-100">AGRIVA Plant Market</p>
          <h1 className="mt-3 text-2xl font-black sm:text-3xl">{publicProfile?.display_name || "Plant Seller"}</h1>\n          {publicProfile?.bio ? <p className="mt-3 max-w-2xl whitespace-pre-wrap text-sm leading-7 text-emerald-50">{publicProfile.bio}</p> : <p className="mt-2 max-w-2xl text-sm leading-7 text-emerald-50">এই বিক্রেতার প্রকাশিত পণ্যগুলো দেখুন।</p>}
          <p className="mt-2 max-w-2xl text-sm leading-7 text-emerald-50">
            এই বিক্রেতার বর্তমানে প্রকাশিত ও সক্রিয় গাছ এবং বাগান-সম্পর্কিত পণ্যগুলো দেখুন।
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <span className={sellerVerified
              ? "rounded-full bg-lime-200 px-3 py-1.5 text-xs font-extrabold text-emerald-950"
              : "rounded-full bg-amber-100 px-3 py-1.5 text-xs font-extrabold text-amber-950"}>
              {sellerVerified ? "AGRIVA-তে যাচাইকৃত বিক্রেতা" : "যাচাইকরণ নিশ্চিত নয়"}
            </span>
            <span className="text-sm text-emerald-100">{publicProducts.length}টি প্রকাশিত পণ্য</span>
          </div>
        </header>

        <section className="mt-8" aria-labelledby="seller-products-heading">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="seller-products-heading" className="text-xl font-black sm:text-2xl">বিক্রেতার পণ্য</h2>
              <p className="mt-1 text-sm text-slate-600">শুধু active এবং public catalogue-এ থাকা পণ্য দেখানো হচ্ছে।</p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {publicProducts.map(product => (
              <article key={product.id} className="overflow-hidden rounded-2xl border border-emerald-950/10 bg-white shadow-sm">
                {product.image_url ? (
                  // The image URL is supplied by the public product catalogue.
                  <OptimizedImage src={product.image_url} alt={product.name} width={800} height={500} sizes="(max-width: 640px) 100vw, 33vw" className="h-44 w-full object-cover" />
                ) : (
                  <div className="flex h-44 items-center justify-center bg-emerald-50 text-sm font-semibold text-emerald-800">AGRIVA Plant Market</div>
                )}
                <div className="p-4">
                  <p className="text-xs font-semibold text-emerald-800">{product.category}</p>
                  <h3 className="mt-2 text-lg font-extrabold">{product.name}</h3>
                  <p className="mt-2 font-black text-emerald-950">৳{Number(product.price).toLocaleString("bn-BD")} <span className="text-xs font-medium text-slate-500">/ {product.unit || "পিস"}</span></p>
                  <p className="mt-1 text-xs text-slate-500">{Number(product.stock) > 0 ? "স্টকে আছে" : "স্টক নেই"}</p>
                  <Link href={`/plant-market/${encodeURIComponent(product.slug)}`} className="mt-4 inline-flex min-h-10 items-center rounded-lg border border-emerald-800 px-4 py-2 text-sm font-bold text-emerald-900 hover:bg-emerald-50">
                    পণ্যের বিস্তারিত
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
        <p className="mt-8 rounded-xl border border-slate-200 bg-white p-4 text-xs leading-6 text-slate-600">
          গোপনীয়তা: এই public profile-এ ব্যক্তিগত ফোন নম্বর, ইমেইল, বাড়ির ঠিকানা বা verification evidence প্রকাশ করা হয় না। যাচাইকরণের ব্যাজ শুধু AGRIVA-র বর্তমান verification status থেকে দেখানো হয়।
        </p>
      </div>
      <PlantMarketMobileNav />
    </main>
  );
}
