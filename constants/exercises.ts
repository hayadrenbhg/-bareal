import {
  BODY_PARTS,
  EXERCISE_SUGGESTIONS,
  type BodyPartKey,
} from '@/constants/training';

export type CatalogExercise = {
  name: string;
  bodyPart: BodyPartKey;
};

export const EXERCISE_CATALOG: CatalogExercise[] = BODY_PARTS.flatMap((part) =>
  (EXERCISE_SUGGESTIONS[part.key] ?? []).map((name) => ({
    name,
    bodyPart: part.key,
  })),
);

export function bodyPartForExerciseName(name: string): BodyPartKey | null {
  const found = EXERCISE_CATALOG.find((item) => item.name === name.trim());
  return found?.bodyPart ?? null;
}

export function exercisesForBodyPart(bodyPart: BodyPartKey): CatalogExercise[] {
  return EXERCISE_CATALOG.filter((item) => item.bodyPart === bodyPart);
}
