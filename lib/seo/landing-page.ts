export type LandingFaqItem = { question: string; answer: string };

export type LandingPageSeoInput = {
  slug: string;
  title: string;
  metaTitle?: string | null;
  metaDescription?: string | null;
  heroDescription?: string | null;
  canonicalUrl?: string | null;
  noindex?: boolean | null;
  faq?: unknown;
  datePublished?: string | null;
  dateModified?: string | null;
  pageType?: string | null;
  locale?: string | null;
  primaryKeyword?: string | null;
  authorName?: string | null;
  heroImageUrl?: string | null;
};

function siteOrigin(siteUrl: string): URL {
  const parsed = new URL(siteUrl);
  if (parsed.protocol !== "https:" && parsed.hostname !== "localhost") {
    throw new Error("AGRIVA site URL must use HTTPS");
  }
  return parsed;
}

/**
 * Canonical URLs are restricted to AGRIVA's own origin. CMS values are data,
 * not trusted routing instructions; malformed or off-site values fall back
 * to the stable landing-page URL.
 */
export function resolveLandingCanonical(
  slug: string,
  candidate: string | null | undefined,
  siteUrl = "https://agriva.com.bd",
): string {
  const site = siteOrigin(siteUrl);
  const fallback = new URL(`/landing/${encodeURIComponent(slug)}`, site);
  if (!candidate?.trim()) return fallback.toString();

  try {
    const parsed = new URL(candidate, site);
    if (
      parsed.origin !== site.origin ||
      parsed.username ||
      parsed.password ||
      parsed.search ||
      parsed.hash ||
      !parsed.pathname.startsWith("/") ||
      parsed.pathname.startsWith("//")
    ) return fallback.toString();
    return new URL(parsed.pathname, site).toString();
  } catch {
    return fallback.toString();
  }
}

export function isSafeLandingCanonical(value: string | null | undefined, siteUrl = "https://agriva.com.bd"): boolean {
  if (!value?.trim()) return true;
  try {
    const site = siteOrigin(siteUrl);
    const parsed = new URL(value, site);
    return parsed.origin === site.origin &&
      !parsed.username &&
      !parsed.password &&
      !parsed.search &&
      !parsed.hash &&
      parsed.pathname.startsWith("/") &&
      !parsed.pathname.startsWith("//");
  } catch {
    return false;
  }
}

export function isSafeLandingCtaUrl(value: string | null | undefined): boolean {
  if (!value?.trim()) return false;
  if (value.startsWith("/") && !value.startsWith("//") && !value.includes("\\")) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function normalizeLandingFaq(value: unknown): LandingFaqItem[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const record = item as Record<string, unknown>;
    const question = typeof record.question === "string" ? record.question.trim().slice(0, 300) : "";
    const answer = typeof record.answer === "string" ? record.answer.trim().slice(0, 3000) : "";
    return question && answer ? [{ question, answer }] : [];
  }).slice(0, 20);
}

export function buildLandingPageStructuredData(input: LandingPageSeoInput, siteUrl = "https://agriva.com.bd") {
  const site = siteOrigin(siteUrl);
  const canonical = resolveLandingCanonical(input.slug, input.canonicalUrl, site.toString());
  const description = (input.metaDescription || input.heroDescription || "").trim();
  const english = input.locale === "en-BD";
  const pageId = canonical + "#webpage";
  const graph: Record<string, unknown>[] = [
    {
      "@type": "WebPage",
      "@id": pageId,
      url: canonical,
      name: input.metaTitle || input.title,
      description,
      ...(input.datePublished ? { datePublished: input.datePublished } : {}),
      ...(input.dateModified ? { dateModified: input.dateModified } : {}),
      inLanguage: input.locale || "bn-BD",
      ...(input.primaryKeyword ? { about: { "@type": "Thing", name: input.primaryKeyword } } : {}),
      ...(input.heroImageUrl ? { image: input.heroImageUrl } : {}),
      isPartOf: { "@id": site.origin + "/#website" },
      publisher: { "@id": site.origin + "/#organization" },
    },
    {
      "@type": "BreadcrumbList",
      "@id": canonical + "#breadcrumb",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: english ? "Home" : "হোম", item: site.origin + "/" },
        { "@type": "ListItem", position: 2, name: english ? "Agriculture Knowledge" : "কৃষি জ্ঞান", item: site.origin + (english ? "/en/blog" : "/blog") },
        { "@type": "ListItem", position: 3, name: input.title, item: canonical },
      ],
    },
  ];
  if (input.pageType === "guide" && input.authorName?.trim()) {
    graph.push({
      "@type": "Article",
      "@id": canonical + "#article",
      headline: input.metaTitle || input.title,
      mainEntityOfPage: { "@id": pageId },
      author: { "@type": "Person", name: input.authorName.trim() },
      publisher: { "@id": site.origin + "/#organization" },
      ...(input.datePublished ? { datePublished: input.datePublished } : {}),
      ...(input.dateModified ? { dateModified: input.dateModified } : {}),
      ...(input.heroImageUrl ? { image: input.heroImageUrl } : {}),
      inLanguage: input.locale || "bn-BD",
    });
  }
  const faq = normalizeLandingFaq(input.faq);
  if (faq.length) {
    graph.push({
      "@type": "FAQPage",
      "@id": canonical + "#faq",
      url: canonical,
      mainEntity: faq.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: { "@type": "Answer", text: item.answer },
      })),
    });
  }
  return { "@context": "https://schema.org", "@graph": graph };
}
