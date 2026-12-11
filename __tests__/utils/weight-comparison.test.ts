import { formatComparisonPhrase, getWeightComparison } from '@/utils/weight-comparison';

describe('getWeightComparison', () => {
  it('maps sample volumes to the reference objects', () => {
    const cases = [
      [500, 'motorcycle', 'バイク 約5.0台分'],
      [1000, 'car', '乗用車 約1.0台分'],
      [8420, 'small_truck', '小型トラック 約1.9台分'],
      [32000, 'large_truck', '大型トラック 約1.3台分'],
      [50000, 'small_airplane', '小型旅客機 約1.1機分'],
      [100000, 'airplane', '旅客機 約1.3機分'],
    ] as const;

    cases.forEach(([volume, id, phrase]) => {
      const result = getWeightComparison(volume);
      expect(result?.id).toBe(id);
      expect(result ? formatComparisonPhrase(result) : '').toBe(phrase);
    });
  });

  it('uses the upper edge of each band', () => {
    expect(getWeightComparison(999)?.id).toBe('motorcycle');
    expect(getWeightComparison(4499)?.id).toBe('car');
    expect(getWeightComparison(24999)?.id).toBe('small_truck');
    expect(getWeightComparison(44999)?.id).toBe('large_truck');
    expect(getWeightComparison(79999)?.id).toBe('small_airplane');
    expect(getWeightComparison(80000)?.id).toBe('airplane');
  });

  it('hides a comparison for zero and invalid values', () => {
    expect(getWeightComparison(0)).toBeNull();
    expect(getWeightComparison(-10)).toBeNull();
    expect(getWeightComparison(Number.NaN)).toBeNull();
    expect(getWeightComparison(Number.POSITIVE_INFINITY)).toBeNull();
    expect(getWeightComparison(undefined)).toBeNull();
    expect(getWeightComparison(null)).toBeNull();
  });
});
