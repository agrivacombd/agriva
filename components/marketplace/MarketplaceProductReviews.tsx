import { createSupabaseServerClient } from "@/lib/supabase/server";

type ReviewRow = {
  id: string;
  rating: number;
  review: string;
  created_at: string;
};

export default async function MarketplaceProductReviews({ productId }: { productId: string }) {
  const supabase = await createSupabaseServerClient();
  const { data, count, error } = await supabase
    .from("marketplace_product_reviews")
    .select("id,rating,review,created_at", { count: "exact" })
    .eq("product_id", productId)
    .order("created_at", { ascending: false })
    .limit(8);

  if (error) {
    return null;
  }

  const reviews = (data ?? []) as ReviewRow[];
  return (
    <section aria-labelledby="marketplace-reviews-heading" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Verified buyer feedback</p>
          <h2 id="marketplace-reviews-heading" className="mt-1 text-xl font-extrabold text-slate-950 sm:text-2xl">ক্রেতার রিভিউ</h2>
        </div>
        <p className="text-sm font-semibold text-slate-600">{(count ?? 0).toLocaleString("bn-BD")}টি রিভিউ</p>
      </div>

      {reviews.length === 0 ? (
        <p className="mt-4 rounded-xl bg-slate-50 px-4 py-5 text-sm leading-6 text-slate-600">
          এই পণ্যের কোনো যাচাইকৃত ক্রেতার রিভিউ এখনো জমা হয়নি।
        </p>
      ) : (
        <div className="mt-4 divide-y divide-slate-100">
          {reviews.map((item) => (
            <article key={item.id} className="py-4 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span aria-label={`${item.rating} এর মধ্যে ৫ স্টার`} className="tracking-wide text-amber-500">
                    {"★".repeat(Math.max(0, Math.min(5, item.rating)))}
                    <span className="text-slate-200">{"★".repeat(5 - Math.max(0, Math.min(5, item.rating)))}</span>
                  </span>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800">যাচাইকৃত ক্রয়</span>
                </div>
                <time dateTime={item.created_at} className="text-xs text-slate-500">
                  {new Date(item.created_at).toLocaleDateString("bn-BD", { year: "numeric", month: "short", day: "numeric" })}
                </time>
              </div>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">{item.review}</p>
            </article>
          ))}
        </div>
      )}
      {(count ?? 0) > reviews.length && (
        <p className="mt-4 text-xs text-slate-500">সাম্প্রতিক ৮টি রিভিউ দেখানো হচ্ছে।</p>
      )}
    </section>
  );
}
