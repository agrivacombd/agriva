const SEARCH_SYNONYM_GROUPS = [
  ["ধানের বীজ", "ধান বীজ", "ধান বীজ", "rice seed", "rice seeds", "paddy seed", "paddy seeds"],
  ["কালো ধানের বীজ", "কালো ধান", "কালো চাল", "black rice seed", "black rice seeds", "black rice", "kalo dhan", "kalo chala"],
  ["সবজির বীজ", "সবজি বীজ", "vegetable seed", "vegetable seeds"],
  ["জৈব সার", "জৈবসার", "organic fertilizer", "organic fertiliser", "compost"],
  ["কৃষিযন্ত্র", "কৃষি যন্ত্র", "কৃষি সরঞ্জাম", "agricultural tools", "farm tools", "farm equipment"],
];

export function normalizeMarketplaceSearchText(value: string | null | undefined) {
  return (value || "")
    .normalize("NFKC")
    .trim()
    .toLocaleLowerCase()
    .replace(/[-_]+/g, " ")
    .replace(/\\s+/g, " ");
}

export function getMarketplaceSearchTerms(query: string) {
  const normalized = normalizeMarketplaceSearchText(query);
  if (!normalized) return [];
  const group = SEARCH_SYNONYM_GROUPS.find((terms) =>
    terms.some((term) => normalizeMarketplaceSearchText(term) === normalized)
  );
  return [...new Set([normalized, ...(group || []).map(normalizeMarketplaceSearchText)])];
}

export function matchesMarketplaceSearch(query: string, fields: Array<string | null | undefined>) {
  const terms = getMarketplaceSearchTerms(query);
  if (!terms.length) return true;
  const searchableText = fields.map(normalizeMarketplaceSearchText).filter(Boolean);
  return terms.some((term) => searchableText.some((field) => field.includes(term)));
}
