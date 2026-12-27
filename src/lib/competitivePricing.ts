export interface MarketQuote {
  price: number;
  source: string;
  verified: boolean;
}

export interface PricingPolicy {
  floor: number;
  discountPercent: number;
  maxChangePercent: number;
  locked: boolean;
}

export function suggestCompetitivePrice(
  current: number,
  quotes: readonly MarketQuote[],
  policy: PricingPolicy,
): number {
  const { floor, discountPercent, maxChangePercent, locked } = policy;
  if (locked || !Number.isSafeInteger(current) || current <= 0 ||
      !Number.isSafeInteger(floor) || floor <= 0 ||
      !(discountPercent >= 5 && discountPercent <= 10) ||
      !(maxChangePercent > 0 && maxChangePercent <= 100)) return current;

  const bySource = new Map<string, number>();
  for (const quote of quotes) {
    const source = quote.source.trim().toLowerCase();
    if (!source || !quote.verified || !Number.isSafeInteger(quote.price) || quote.price <= 0) continue;
    bySource.set(source, Math.min(bySource.get(source) ?? quote.price, quote.price));
  }
  if (bySource.size < 2) return current;

  const prices = [...bySource.values()].sort((a, b) => a - b);
  const middle = Math.floor(prices.length / 2);
  const benchmark = prices.length % 2 ? prices[middle] : (prices[middle - 1] + prices[middle]) / 2;
  const target = Math.floor(benchmark * (1 - discountPercent / 100));
  const minimum = Math.max(floor, Math.ceil(current * (1 - maxChangePercent / 100)), Math.ceil(benchmark * 0.9));
  const maximum = Math.min(Math.floor(current * (1 + maxChangePercent / 100)), Math.floor(benchmark * 0.95));
  return minimum <= maximum ? Math.min(maximum, Math.max(minimum, target)) : current;
}
