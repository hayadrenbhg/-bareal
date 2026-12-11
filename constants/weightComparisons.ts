export const WEIGHT_COMPARISONS = [
  { id: 'motorcycle', name: 'バイク', weightKg: 100, emoji: '🏍️', unit: '台' },
  { id: 'car', name: '乗用車', weightKg: 1000, emoji: '🚗', unit: '台' },
  { id: 'small_truck', name: '小型トラック', weightKg: 4500, emoji: '🚚', unit: '台' },
  { id: 'large_truck', name: '大型トラック', weightKg: 25000, emoji: '🚛', unit: '台' },
  { id: 'small_airplane', name: '小型旅客機', weightKg: 45000, emoji: '✈️', unit: '機' },
  { id: 'airplane', name: '旅客機', weightKg: 80000, emoji: '✈️', unit: '機' },
] as const;

export type WeightComparisonId = (typeof WEIGHT_COMPARISONS)[number]['id'];

export const WEIGHT_COMPARISON_NOTE =
  '重量換算はトレーニング総負荷量をもとにした目安です';
