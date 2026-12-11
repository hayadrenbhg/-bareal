import { AppConfig } from '@/constants/config';

export type CountedSet = {
  weightKg: number | null;
  reps: number;
};

export function setVolume(weightKg: number | null, reps: number): number {
  if (weightKg == null || reps <= 0) return 0;
  return weightKg * reps;
}

export function sumWorkout(exerciseCount: number, sets: CountedSet[]) {
  return {
    totalExercises: exerciseCount,
    totalSets: sets.length,
    totalReps: sets.reduce((sum, set) => sum + set.reps, 0),
    totalVolume: sets.reduce((sum, set) => sum + setVolume(set.weightKg, set.reps), 0),
  };
}

export function formatKg(value: number): string {
  return new Intl.NumberFormat('ja-JP', { maximumFractionDigits: 1 }).format(value);
}

export function formatSetLine(weightKg: number | null, reps: number | null): string {
  const repsLabel = reps == null ? '—' : String(reps);
  if (weightKg == null) return `自重 × ${repsLabel}`;
  return `${formatKg(weightKg)}kg × ${repsLabel}`;
}

export function parseSetField(
  weightRaw: string,
  repsRaw: string,
): { ok: true; weightKg: number | null; reps: number } | { ok: false; message: string } {
  const weightText = weightRaw.trim();
  const repsText = repsRaw.trim();
  if (!repsText) {
    return { ok: false, message: '回数を入力してください' };
  }
  if (!/^\d+$/.test(repsText)) {
    return { ok: false, message: '回数は0以上の整数にしてください' };
  }
  const reps = Number(repsText);
  if (reps > AppConfig.workout.maxReps) {
    return { ok: false, message: `回数は${AppConfig.workout.maxReps}までです` };
  }

  if (!weightText) {
    return { ok: true, weightKg: null, reps };
  }
  if (!/^\d+(\.\d+)?$/.test(weightText)) {
    return { ok: false, message: '重量は0以上の数値にしてください' };
  }
  const weightKg = Number(weightText);
  if (weightKg > AppConfig.workout.maxWeightKg) {
    return { ok: false, message: `重量は${AppConfig.workout.maxWeightKg}kgまでです` };
  }
  return { ok: true, weightKg, reps };
}
