import {
  bodyPartsToMuscleCounts,
  detailBodyPartForMuscle,
} from '@/constants/bodyPartMapping';
import { getBodyMapPeriodRange, muscleFillColor } from '@/utils/body-map';
import { Brand } from '@/constants/Colors';

describe('bodyPartsToMuscleCounts', () => {
  it('maps legs to lower-body muscles', () => {
    const muscles = bodyPartsToMuscleCounts({ legs: 2 });
    expect(muscles.quads).toBe(2);
    expect(muscles.hamstrings).toBe(2);
    expect(muscles.glutes).toBe(2);
    expect(muscles.calves).toBe(2);
    expect(muscles.chest).toBeUndefined();
  });

  it('ignores cardio for muscle fill', () => {
    const muscles = bodyPartsToMuscleCounts({ cardio: 5, chest: 1 });
    expect(muscles.chest).toBe(1);
    expect(Object.keys(muscles)).toEqual(['chest']);
  });

  it('uses max when full_body overlaps chest', () => {
    const muscles = bodyPartsToMuscleCounts({ chest: 3, full_body: 1 });
    expect(muscles.chest).toBe(3);
  });
});

describe('detailBodyPartForMuscle', () => {
  it('shows the direct body part when it has workouts', () => {
    expect(detailBodyPartForMuscle('quads', { legs: 2, full_body: 1 })).toBe('legs');
  });

  it('falls back to full body when the muscle was only trained that way', () => {
    expect(detailBodyPartForMuscle('chest', { full_body: 1 })).toBe('full_body');
  });
});

describe('getBodyMapPeriodRange', () => {
  const now = new Date('2026-09-24T15:00:00+09:00'); // Thu

  it('builds last 7 days in JST', () => {
    const { startIso, endIso } = getBodyMapPeriodRange('last7', now);
    expect(startIso).toBe(new Date('2026-09-18T00:00:00+09:00').toISOString());
    expect(endIso).toBe(new Date('2026-09-25T00:00:00+09:00').toISOString());
  });

  it('builds Mon-Sun week in JST', () => {
    const { startIso, endIso } = getBodyMapPeriodRange('week', now);
    expect(startIso).toBe(new Date('2026-09-21T00:00:00+09:00').toISOString());
    expect(endIso).toBe(new Date('2026-09-28T00:00:00+09:00').toISOString());
  });

  it('builds calendar month in JST', () => {
    const { startIso, endIso } = getBodyMapPeriodRange('month', now);
    expect(startIso).toBe(new Date('2026-09-01T00:00:00+09:00').toISOString());
    expect(endIso).toBe(new Date('2026-10-01T00:00:00+09:00').toISOString());
  });
});

describe('muscleFillColor', () => {
  it('returns inactive for zero', () => {
    expect(muscleFillColor(0, '#2A2A2A')).toBe('#2A2A2A');
  });

  it('returns accent rgba for positive counts', () => {
    expect(muscleFillColor(1, '#2A2A2A')).toContain('rgba');
    expect(muscleFillColor(3, '#2A2A2A')).toContain('208');
  });
});

describe('Brand accent for Body Map', () => {
  it('uses existing brand cyan', () => {
    expect(Brand.accent).toBe('#20D0DE');
  });
});
