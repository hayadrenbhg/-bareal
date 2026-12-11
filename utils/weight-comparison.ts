import { WEIGHT_COMPARISONS, type WeightComparisonId } from '@/constants/weightComparisons';

export type WeightComparisonResult = {
  id: WeightComparisonId;
  name: string;
  emoji: string;
  weightKg: number;
  unit: string;
  count: number;
};

function pickComparison(totalKg: number) {
  if (totalKg >= 80000) return WEIGHT_COMPARISONS[5];
  if (totalKg >= 45000) return WEIGHT_COMPARISONS[4];
  if (totalKg >= 25000) return WEIGHT_COMPARISONS[3];
  if (totalKg >= 4500) return WEIGHT_COMPARISONS[2];
  if (totalKg >= 1000) return WEIGHT_COMPARISONS[1];
  return WEIGHT_COMPARISONS[0];
}

/** total_volume から比較対象を求める。保存しない派生値。0以下や不正値は null。 */
export function getWeightComparison(
  totalKg: number | null | undefined,
): WeightComparisonResult | null {
  if (typeof totalKg !== 'number' || !Number.isFinite(totalKg) || totalKg <= 0) {
    return null;
  }
  const chosen = pickComparison(totalKg);
  const count = Math.round((totalKg / chosen.weightKg) * 10) / 10;
  if (!Number.isFinite(count) || count <= 0) return null;
  return {
    id: chosen.id,
    name: chosen.name,
    emoji: chosen.emoji,
    weightKg: chosen.weightKg,
    unit: chosen.unit,
    count,
  };
}

export function formatComparisonCount(count: number): string {
  return count.toFixed(1);
}

export function formatComparisonPhrase(result: WeightComparisonResult): string {
  return `${result.name} 約${formatComparisonCount(result.count)}${result.unit}分`;
}
