import type { BodyPartKey } from '@/constants/training';

/** Body Map 上の筋肉セグメント（独自シルエット用） */
export type MuscleKey =
  | 'chest'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'abs'
  | 'upper_back'
  | 'lower_back'
  | 'glutes'
  | 'quads'
  | 'hamstrings'
  | 'calves';

/**
 * 投稿で選ぶ部位 → Body Map 筋肉への展開。
 * cardio / other は塗りに使わない。
 */
export const BODY_PART_TO_MUSCLES: Record<BodyPartKey, readonly MuscleKey[]> = {
  chest: ['chest'],
  back: ['upper_back', 'lower_back'],
  legs: ['quads', 'hamstrings', 'glutes', 'calves'],
  shoulders: ['shoulders'],
  arms: ['biceps', 'triceps', 'forearms'],
  abs: ['abs'],
  full_body: [
    'chest',
    'shoulders',
    'biceps',
    'triceps',
    'forearms',
    'abs',
    'upper_back',
    'lower_back',
    'glutes',
    'quads',
    'hamstrings',
    'calves',
  ],
  cardio: [],
  other: [],
};

export const FRONT_MUSCLES: readonly MuscleKey[] = [
  'shoulders',
  'chest',
  'biceps',
  'forearms',
  'abs',
  'quads',
  'calves',
];

export const BACK_MUSCLES: readonly MuscleKey[] = [
  'shoulders',
  'upper_back',
  'triceps',
  'lower_back',
  'glutes',
  'hamstrings',
  'calves',
];

/** タップした筋肉 → ユーザーが選ぶ部位 */
export const MUSCLE_TO_BODY_PART: Record<MuscleKey, BodyPartKey> = {
  chest: 'chest',
  shoulders: 'shoulders',
  biceps: 'arms',
  triceps: 'arms',
  forearms: 'arms',
  abs: 'abs',
  upper_back: 'back',
  lower_back: 'back',
  glutes: 'legs',
  quads: 'legs',
  hamstrings: 'legs',
  calves: 'legs',
};

/** 表示する部位。直接の記録がなければ全身にフォールバック */
export function detailBodyPartForMuscle(
  muscle: MuscleKey,
  counts: Partial<Record<BodyPartKey, number>>,
): BodyPartKey {
  const primary = MUSCLE_TO_BODY_PART[muscle];
  if ((counts[primary] ?? 0) > 0) return primary;
  if ((counts.full_body ?? 0) > 0) return 'full_body';
  return primary;
}

export const FRONT_PATH_MUSCLE: Record<string, MuscleKey | null> = {
  base_body_front: null,
  shoulder_right: 'shoulders',
  shoulder_left: 'shoulders',
  chest_right: 'chest',
  chest_left: 'chest',
  biceps_right: 'biceps',
  biceps_left: 'biceps',
  forearm_right: 'forearms',
  forearm_left: 'forearms',
  abs: 'abs',
  quad_right: 'quads',
  quad_left: 'quads',
  calf_right: 'calves',
  calf_left: 'calves',
};

export const BACK_PATH_MUSCLE: Record<string, MuscleKey | null> = {
  base_body_back: null,
  shoulder_back_left: 'shoulders',
  shoulder_back_right: 'shoulders',
  upper_back_left: 'upper_back',
  upper_back_right: 'upper_back',
  lower_back: 'lower_back',
  triceps_left: 'triceps',
  triceps_right: 'triceps',
  glute_left: 'glutes',
  glute_right: 'glutes',
  hamstring_left: 'hamstrings',
  hamstring_right: 'hamstrings',
  calf_back_left: 'calves',
  calf_back_right: 'calves',
};

/** BodyPartKey 回数 → 筋肉ごとの表示回数（複数部位が重なる場合は max） */
export function bodyPartsToMuscleCounts(
  bodyPartCounts: Partial<Record<BodyPartKey, number>>,
): Partial<Record<MuscleKey, number>> {
  const result: Partial<Record<MuscleKey, number>> = {};

  (Object.keys(bodyPartCounts) as BodyPartKey[]).forEach((part) => {
    const count = bodyPartCounts[part] ?? 0;
    if (count <= 0) return;
    BODY_PART_TO_MUSCLES[part].forEach((muscle) => {
      result[muscle] = Math.max(result[muscle] ?? 0, count);
    });
  });

  return result;
}
