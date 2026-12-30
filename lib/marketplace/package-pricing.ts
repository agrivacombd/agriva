export const MARKETPLACE_PACKAGE_PRICES: Record<string, Record<number, number>> = {
  "agriva-black-rice-kalo-chala-1-keji": { 1: 350, 2: 650, 5: 1550, 10: 2800 },
  "black-rice-seeds": { 1: 350, 2: 650, 5: 1550, 10: 2800 },
  "pakistani-basmati-seed": { 1: 350, 2: 650, 5: 1550, 10: 2800 },
};

export const MARKETPLACE_PACKAGE_CHOICES = [1, 2, 5, 10] as const;

export function isPackagePricedProduct(slug: string | null | undefined): boolean {
  return Boolean(slug && MARKETPLACE_PACKAGE_PRICES[slug]);
}

export function getMarketplacePackagePrice(slug: string | null | undefined, quantity: number): number | null {
  if (!slug || !Number.isSafeInteger(quantity) || quantity < 1) return null;
  if (!MARKETPLACE_PACKAGE_PRICES[slug]) return null;
  if (quantity === 1) return 350;
  if (quantity <= 4) return quantity * 325;
  if (quantity <= 9) return quantity * 310;
  return quantity * 280;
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
