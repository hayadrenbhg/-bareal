import { AppConfig } from '@/constants/config';
import { Brand } from '@/constants/Colors';

export type BodyMapPeriod = 'last7' | 'week' | 'month';

export const BODY_MAP_PERIODS: {
  key: BodyMapPeriod;
  label: string;
}[] = [
  { key: 'last7', label: '過去7日' },
  { key: 'week', label: '今週' },
  { key: 'month', label: '今月' },
];

function jstParts(date: Date) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: AppConfig.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
  }).formatToParts(date);

  return {
    year: Number(parts.find((p) => p.type === 'year')?.value),
    month: Number(parts.find((p) => p.type === 'month')?.value),
    day: Number(parts.find((p) => p.type === 'day')?.value),
    weekday: parts.find((p) => p.type === 'weekday')?.value ?? 'Mon',
  };
}

/** JST カレンダー日の 00:00 を、その瞬間の UTC ISO で返す */
function jstDayStartIso(year: number, month: number, day: number): string {
  // Asia/Tokyo は通年 UTC+9
  const utcMs = Date.UTC(year, month - 1, day, 0, 0, 0) - 9 * 60 * 60 * 1000;
  return new Date(utcMs).toISOString();
}

function addDays(year: number, month: number, day: number, delta: number) {
  const d = new Date(Date.UTC(year, month - 1, day + delta, 12, 0, 0));
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
  };
}

function mondayOfWeekJst(now = new Date()) {
  const { year, month, day, weekday } = jstParts(now);
  const map: Record<string, number> = {
    Mon: 0,
    Tue: 1,
    Wed: 2,
    Thu: 3,
    Fri: 4,
    Sat: 5,
    Sun: 6,
  };
  return addDays(year, month, day, -(map[weekday] ?? 0));
}

/**
 * 期間の [start, end) — end は排他。
 * trained_at フィルタ用の ISO 文字列を返す。
 */
export function getBodyMapPeriodRange(
  period: BodyMapPeriod,
  now = new Date(),
): { startIso: string; endIso: string } {
  const { year, month, day } = jstParts(now);

  if (period === 'last7') {
    const start = addDays(year, month, day, -6);
    const end = addDays(year, month, day, 1);
    return {
      startIso: jstDayStartIso(start.year, start.month, start.day),
      endIso: jstDayStartIso(end.year, end.month, end.day),
    };
  }

  if (period === 'week') {
    const monday = mondayOfWeekJst(now);
    const nextMonday = addDays(monday.year, monday.month, monday.day, 7);
    return {
      startIso: jstDayStartIso(monday.year, monday.month, monday.day),
      endIso: jstDayStartIso(nextMonday.year, nextMonday.month, nextMonday.day),
    };
  }

  // month
  const nextMonth =
    month === 12
      ? { year: year + 1, month: 1, day: 1 }
      : { year, month: month + 1, day: 1 };
  return {
    startIso: jstDayStartIso(year, month, 1),
    endIso: jstDayStartIso(nextMonth.year, nextMonth.month, nextMonth.day),
  };
}

/**
 * Workout 回数 → Brand.accent の不透明度
 * 0: 非アクティブ / 1: 弱 / 2: 中 / 3+: 強
 */
export function muscleFillColor(count: number, inactiveFill: string): string {
  if (count <= 0) return inactiveFill;
  if (count === 1) return withAlpha(Brand.accent, 0.28);
  if (count === 2) return withAlpha(Brand.accent, 0.58);
  return withAlpha(Brand.accent, 0.95);
}

export function formatTrainedDate(iso: string): string {
  return new Intl.DateTimeFormat('ja-JP', {
    timeZone: AppConfig.timezone,
    month: 'numeric',
    day: 'numeric',
  }).format(new Date(iso));
}

function withAlpha(hex: string, alpha: number): string {
  const raw = hex.replace('#', '');
  const full =
    raw.length === 3
      ? raw
          .split('')
          .map((c) => c + c)
          .join('')
      : raw;
  const r = Number.parseInt(full.slice(0, 2), 16);
  const g = Number.parseInt(full.slice(2, 4), 16);
  const b = Number.parseInt(full.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}
