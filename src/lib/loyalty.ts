export const LOYALTY_TOMAN_PER_POINT = 10_000;

export const LOYALTY_TIERS = [
  { name: "عضو پایه", minimum: 0, color: "from-rose-700 to-fuchsia-800" },
  { name: "برنزی", minimum: 500_000, color: "from-orange-700 to-amber-900" },
  { name: "نقره‌ای", minimum: 2_000_000, color: "from-slate-600 to-slate-800" },
  { name: "طلایی", minimum: 5_000_000, color: "from-amber-700 to-yellow-900" },
] as const;

export function getLoyaltyStatus(totalPaid: number) {
  const total = Number.isFinite(totalPaid) ? Math.max(0, totalPaid) : 0;
  const index = LOYALTY_TIERS.reduce((level, tier, i) => total >= tier.minimum ? i : level, 0);
  const tier = LOYALTY_TIERS[index];
  const nextTier = LOYALTY_TIERS[index + 1];
  return {
    ...tier,
    points: Math.floor(total / LOYALTY_TOMAN_PER_POINT),
    next: nextTier?.minimum ?? null,
    nextName: nextTier?.name,
    progress: nextTier ? (total - tier.minimum) / (nextTier.minimum - tier.minimum) * 100 : 100,
  };
}
