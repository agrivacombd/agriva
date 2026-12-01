export type LandingPageQualityInput = {
  title?: unknown;
  slug?: unknown;
  meta_title?: unknown;
  meta_description?: unknown;
  hero_description?: unknown;
  body_markdown?: unknown;
  noindex?: unknown;
};

export type LandingPageQualityCheck = {
  key: string;
  label: string;
  passed: boolean;
};

const asText = (value: unknown) => typeof value === "string" ? value.trim() : "";
const wordCount = (value: string) => value.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").split(/\s+/).filter(Boolean).length;

export function getLandingPageQualityChecks(input: LandingPageQualityInput): LandingPageQualityCheck[] {
  const title = asText(input.title);
  const slug = asText(input.slug);
  const metaTitle = asText(input.meta_title);
  const metaDescription = asText(input.meta_description);
  const heroDescription = asText(input.hero_description);
  const body = asText(input.body_markdown);
  const indexable = input.noindex !== true;
  const headings = (body.match(/^##\s+\S/gm) || []).length;
  const externalSources = (body.match(/\[[^\]]+\]\(https:\/\/[^)]+\)/g) || []).length;
  const internalLinks = (body.match(/\[[^\]]+\]\(\/(?!\/)[^)]+\)/g) || []).length;

  const checks: LandingPageQualityCheck[] = [
    { key: "title", label: "একটি পরিষ্কার Page Title (কমপক্ষে ৮ অক্ষর)", passed: title.length >= 8 && title.length <= 160 },
    { key: "slug", label: "ছোট, পরিষ্কার ও বৈধ URL Slug", passed: /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length <= 180 },
    { key: "body", label: "ব্যবহারকারীর কাজে লাগে এমন মূল লেখা (কমপক্ষে ৮০টি শব্দ)", passed: wordCount(body) >= (indexable ? 80 : 30) },
  ];

  if (indexable) {
    checks.push(
      { key: "meta_title", label: "Meta Title ২০–৭০ অক্ষরের মধ্যে", passed: metaTitle.length >= 20 && metaTitle.length <= 70 },
      { key: "meta_description", label: "Meta Description ৭০–২০০ অক্ষরের মধ্যে", passed: metaDescription.length >= 70 && metaDescription.length <= 200 },
      { key: "direct_answer", label: "শুরুতে সরাসরি উত্তর / সংক্ষিপ্ত পরিচিতি", passed: heroDescription.length >= 50 },
      { key: "headings", label: "কমপক্ষে ২টি অর্থবহ H2 Section", passed: headings >= 2 },
      { key: "source", label: "কমপক্ষে ১টি নির্ভরযোগ্য HTTPS তথ্যসূত্র", passed: externalSources >= 1 },
      { key: "internal_link", label: "AGRIVA-এর প্রাসঙ্গিক পেজে কমপক্ষে ১টি Internal Link", passed: internalLinks >= 1 },
    );
  }

  return checks;
}

export function landingPageReadyForReview(input: LandingPageQualityInput): boolean {
  return getLandingPageQualityChecks(input).every((check) => check.passed);
}
