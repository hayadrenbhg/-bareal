import { buildMonthGrid, jstDateKey, monthRangeIso, shiftMonth } from '@/utils/training-calendar';

describe('buildMonthGrid', () => {
  it('starts weeks on Monday', () => {
    const cells = buildMonthGrid(2026, 9);
    expect(cells[0]?.day).toBeNull();
    expect(cells[1]?.day).toBe(1);
    expect(cells[1]?.dateKey).toBe('2026-09-01');
    expect(cells.filter((cell) => cell.day != null)).toHaveLength(30);
    expect(cells.length % 7).toBe(0);
  });
});

describe('monthRangeIso', () => {
  it('covers a JST calendar month', () => {
    const { startIso, endIso } = monthRangeIso(2026, 9);
    expect(startIso).toBe(new Date('2026-09-01T00:00:00+09:00').toISOString());
    expect(endIso).toBe(new Date('2026-10-01T00:00:00+09:00').toISOString());
  });
});

describe('jstDateKey', () => {
  it('uses the Japan calendar date', () => {
    expect(jstDateKey('2026-09-24T15:00:00Z')).toBe('2026-09-25');
  });
});

describe('shiftMonth', () => {
  it('rolls across the year', () => {
    expect(shiftMonth(2026, 12, 1)).toEqual({ year: 2027, month: 1 });
    expect(shiftMonth(2026, 1, -1)).toEqual({ year: 2025, month: 12 });
  });
});
