export const MARKETPLACE_PACKAGE_PRICES: Record<string, Record<number, number>> = {
  "black-rice-seeds": { 1: 500, 2: 800, 3: 1200, 4: 1500, 5: 1800, 10: 3200 },
  "pakistani-basmati-seed": { 1: 500, 2: 800, 3: 1200, 4: 1500, 5: 1800, 10: 3200 },
};

export const MARKETPLACE_PACKAGE_CHOICES = [1, 2, 3, 4, 5, 10] as const;

export function isPackagePricedProduct(slug: string | null | undefined): boolean {
  return Boolean(slug && MARKETPLACE_PACKAGE_PRICES[slug]);
}

export function getMarketplacePackagePrice(slug: string | null | undefined, quantity: number): number | null {
  if (!slug) return null;
  return MARKETPLACE_PACKAGE_PRICES[slug]?.[quantity] ?? null;
}

export function getAdjacentPackageQuantity(
  slug: string | null | undefined,
  quantity: number,
  direction: -1 | 1,
  maxStock: number,
): number {
  if (!isPackagePricedProduct(slug)) return quantity;
  const choices = MARKETPLACE_PACKAGE_CHOICES.filter(value => value <= maxStock);
  const index = choices.indexOf(quantity as (typeof MARKETPLACE_PACKAGE_CHOICES)[number]);
  if (index < 0) {
    if (direction === -1) return [...choices].reverse().find(value => value < quantity) ?? quantity;
    return choices.find(value => value > quantity) ?? quantity;
  }
  return choices[index + direction] ?? quantity;
}
