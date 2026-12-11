import { AppConfig } from '@/constants/config';

export type CalendarCell = {
  day: number | null;
  dateKey: string | null;
};

const WEEKDAY_LABELS = ['月', '火', '水', '木', '金', '土', '日'] as const;

export function weekdayLabels(): readonly string[] {
  return WEEKDAY_LABELS;
}

export function jstYearMonth(now = new Date()): { year: number; month: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: AppConfig.timezone,
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(now);
  return {
    year: Number(parts.find((p) => p.type === 'year')?.value),
    month: Number(parts.find((p) => p.type === 'month')?.value),
  };
}

export function jstDateKey(iso: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: AppConfig.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(iso));
}

export function todayJstDateKey(now = new Date()): string {
  return jstDateKey(now.toISOString());
}

/** 表示月の [start, end)。Asia/Tokyo の日付境界 */
export function monthRangeIso(year: number, month: number): { startIso: string; endIso: string } {
  const next = month === 12 ? { year: year + 1, month: 1 } : { year, month: month + 1 };
  return {
    startIso: jstMidnightIso(year, month, 1),
    endIso: jstMidnightIso(next.year, next.month, 1),
  };
}

export function dayRangeIso(dateKey: string): { startIso: string; endIso: string } {
  const [year, month, day] = dateKey.split('-').map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + 1));
  return {
    startIso: jstMidnightIso(year, month, day),
    endIso: jstMidnightIso(next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate()),
  };
}

function jstMidnightIso(year: number, month: number, day: number): string {
  const utcMs = Date.UTC(year, month - 1, day, 0, 0, 0) - 9 * 60 * 60 * 1000;
  return new Date(utcMs).toISOString();
}

/** 月曜始まりの月グリッド */
export function buildMonthGrid(year: number, month: number): CalendarCell[] {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const lead = (first.getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells: CalendarCell[] = [];

  for (let i = 0; i < lead; i += 1) {
    cells.push({ day: null, dateKey: null });
  }
  for (let day = 1; day <= days; day += 1) {
    cells.push({
      day,
      dateKey: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
    });
  }
  while (cells.length % 7 !== 0) {
    cells.push({ day: null, dateKey: null });
  }
  return cells;
}

export function shiftMonth(year: number, month: number, delta: number): { year: number; month: number } {
  const cursor = new Date(Date.UTC(year, month - 1 + delta, 1));
  return { year: cursor.getUTCFullYear(), month: cursor.getUTCMonth() + 1 };
}
