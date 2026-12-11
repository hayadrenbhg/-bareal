import { AppConfig } from '@/constants/config';
import { bodyPartForExerciseName } from '@/constants/exercises';
import { type BodyPartKey } from '@/constants/training';
import { supabase } from '@/lib/supabase';
import type { CountedSet } from '@/utils/workout-totals';

export type SessionSet = {
  setNumber: number;
  weightKg: number | null;
  reps: number | null;
};

export type SessionExercise = {
  id: string;
  name: string;
  sortOrder: number;
  sets: SessionSet[];
};

export type WorkoutSession = {
  id: string;
  userId: string;
  status: 'in_progress' | 'completed';
  postId: string | null;
  startedAt: string;
  trainedAt: string;
  bodyParts: BodyPartKey[];
  exercises: SessionExercise[];
  totalExercises: number;
  totalSets: number;
  totalReps: number;
  totalVolume: number;
};

const SESSION_SELECT = `
  id,
  user_id,
  status,
  post_id,
  started_at,
  trained_at,
  total_exercises,
  total_sets,
  total_reps,
  total_volume,
  body_parts:workout_body_parts(body_part),
  exercises:workout_exercises(
    id,
    exercise_name,
    sort_order,
    set_rows:workout_sets(set_number, weight_kg, reps)
  )
`;

function asPart(value: string): BodyPartKey | null {
  const keys: BodyPartKey[] = [
    'chest', 'back', 'legs', 'shoulders', 'arms', 'abs', 'cardio', 'full_body', 'other',
  ];
  return keys.includes(value as BodyPartKey) ? (value as BodyPartKey) : null;
}

function mapSession(row: Record<string, unknown>): WorkoutSession | null {
  if (typeof row.id !== 'string' || typeof row.trained_at !== 'string') return null;
  const exercisesRaw = (row.exercises as Record<string, unknown>[] | null) ?? [];
  const exercises = exercisesRaw
    .map((exercise) => {
      const setRows = (exercise.set_rows as Record<string, unknown>[] | null) ?? [];
      const sets = setRows
        .map((set) => ({
          setNumber: Number(set.set_number),
          weightKg: set.weight_kg == null ? null : Number(set.weight_kg),
          reps: set.reps == null ? null : Number(set.reps),
        }))
        .sort((a, b) => a.setNumber - b.setNumber);
      return {
        id: String(exercise.id),
        name: String(exercise.exercise_name ?? ''),
        sortOrder: Number(exercise.sort_order ?? 0),
        sets,
      };
    })
    .filter((exercise) => exercise.name)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const parts = ((row.body_parts as { body_part: string }[] | null) ?? [])
    .map((part) => asPart(part.body_part))
    .filter((part): part is BodyPartKey => !!part);

  return {
    id: row.id,
    userId: String(row.user_id),
    status: row.status === 'in_progress' ? 'in_progress' : 'completed',
    postId: (row.post_id as string | null) ?? null,
    startedAt: (row.started_at as string | null) ?? (row.trained_at as string),
    trainedAt: row.trained_at as string,
    bodyParts: parts,
    exercises,
    totalExercises: Number(row.total_exercises ?? exercises.length),
    totalSets: Number(row.total_sets ?? 0),
    totalReps: Number(row.total_reps ?? 0),
    totalVolume: Number(row.total_volume ?? 0),
  };
}

async function loadSession(workoutId: string): Promise<WorkoutSession> {
  const { data, error } = await supabase
    .from('workouts')
    .select(SESSION_SELECT)
    .eq('id', workoutId)
    .maybeSingle();
  if (error || !data) {
    throw new Error('トレーニングを読み込めませんでした');
  }
  const session = mapSession(data as unknown as Record<string, unknown>);
  if (!session) throw new Error('トレーニングを読み込めませんでした');
  return session;
}

export async function fetchInProgressWorkout(userId: string): Promise<WorkoutSession | null> {
  const { data, error } = await supabase
    .from('workouts')
    .select('id')
    .eq('user_id', userId)
    .eq('status', 'in_progress')
    .maybeSingle();
  if (error) throw new Error('進行中のトレーニングを確認できませんでした');
  if (!data) return null;
  return loadSession(data.id);
}

export async function startWorkout(userId: string): Promise<WorkoutSession> {
  const existing = await fetchInProgressWorkout(userId);
  if (existing) return existing;

  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from('workouts')
    .insert({
      user_id: userId,
      post_id: null,
      status: 'in_progress',
      started_at: now,
      trained_at: now,
    })
    .select('id')
    .single();

  if (error) {
    const again = await fetchInProgressWorkout(userId);
    if (again) return again;
    throw new Error('トレーニングを開始できませんでした');
  }
  return loadSession(data.id);
}

export async function addExercise(input: {
  workoutId: string;
  name: string;
  bodyPart: BodyPartKey;
}): Promise<string> {
  const name = input.name.trim();
  if (!name || name.length > 80) {
    throw new Error('種目名は1〜80文字にしてください');
  }

  const { count, error: countError } = await supabase
    .from('workout_exercises')
    .select('id', { count: 'exact', head: true })
    .eq('workout_id', input.workoutId);
  if (countError) throw new Error('種目を追加できませんでした');
  if ((count ?? 0) >= AppConfig.workout.maxExercises) {
    throw new Error(`種目は${AppConfig.workout.maxExercises}つまでです`);
  }

  const { data, error } = await supabase
    .from('workout_exercises')
    .insert({
      workout_id: input.workoutId,
      exercise_name: name,
      sort_order: count ?? 0,
    })
    .select('id')
    .single();
  if (error || !data) throw new Error('種目を追加できませんでした');

  await supabase.from('workout_body_parts').upsert(
    { workout_id: input.workoutId, body_part: input.bodyPart },
    { onConflict: 'workout_id,body_part', ignoreDuplicates: true },
  );

  return data.id;
}

export async function saveExerciseSets(input: {
  exerciseId: string;
  sets: CountedSet[];
}): Promise<void> {
  if (input.sets.length === 0) {
    throw new Error('セットを1つ以上入力してください');
  }
  if (input.sets.length > AppConfig.workout.maxSets) {
    throw new Error(`セットは${AppConfig.workout.maxSets}までです`);
  }

  const { error: deleteError } = await supabase
    .from('workout_sets')
    .delete()
    .eq('workout_exercise_id', input.exerciseId);
  if (deleteError) throw new Error('セットの保存に失敗しました');

  const { error: insertError } = await supabase.from('workout_sets').insert(
    input.sets.map((set, index) => ({
      workout_exercise_id: input.exerciseId,
      set_number: index + 1,
      weight_kg: set.weightKg,
      reps: set.reps,
    })),
  );
  if (insertError) throw new Error('セットの保存に失敗しました');

  const last = input.sets[input.sets.length - 1];
  await supabase
    .from('workout_exercises')
    .update({
      sets: input.sets.length,
      reps: last?.reps ?? null,
      weight_kg: last?.weightKg ?? null,
    })
    .eq('id', input.exerciseId);
}

export async function deleteExercise(exerciseId: string): Promise<void> {
  const { error } = await supabase.from('workout_exercises').delete().eq('id', exerciseId);
  if (error) throw new Error('種目を削除できませんでした');
}

export async function completeWorkout(workoutId: string): Promise<WorkoutSession> {
  const { error } = await supabase.rpc('complete_workout', { p_workout_id: workoutId });
  if (error) {
    if (error.message.includes('workout_empty')) {
      throw new Error('種目とセットを記録してから終了してください');
    }
    throw new Error('トレーニングを終了できませんでした');
  }
  return loadSession(workoutId);
}

export async function deleteWorkout(workoutId: string): Promise<void> {
  const { error } = await supabase.from('workouts').delete().eq('id', workoutId);
  if (error) throw new Error('トレーニングを削除できませんでした');
}

export async function fetchWorkoutSession(workoutId: string): Promise<WorkoutSession> {
  return loadSession(workoutId);
}

export async function fetchCompletedBetween(
  userId: string,
  startIso: string,
  endIso: string,
): Promise<WorkoutSession[]> {
  const { data, error } = await supabase
    .from('workouts')
    .select(SESSION_SELECT)
    .eq('user_id', userId)
    .eq('status', 'completed')
    .gte('trained_at', startIso)
    .lt('trained_at', endIso)
    .order('trained_at', { ascending: false });
  if (error) throw new Error('その日の記録を読み込めませんでした');
  return (data ?? [])
    .map((row) => mapSession(row as unknown as Record<string, unknown>))
    .filter((session): session is WorkoutSession => !!session);
}

export async function fetchRecentExerciseNames(userId: string): Promise<string[]> {
  const { data: workouts, error } = await supabase
    .from('workouts')
    .select('id')
    .eq('user_id', userId)
    .eq('status', 'completed')
    .order('trained_at', { ascending: false })
    .limit(20);
  if (error || !workouts?.length) return [];

  const { data: exercises } = await supabase
    .from('workout_exercises')
    .select('exercise_name, workout_id')
    .in(
      'workout_id',
      workouts.map((workout) => workout.id),
    );

  const order = new Map(workouts.map((workout, index) => [workout.id, index]));
  const names: string[] = [];
  const seen = new Set<string>();
  const rows = [...(exercises ?? [])].sort(
    (a, b) => (order.get(a.workout_id) ?? 99) - (order.get(b.workout_id) ?? 99),
  );
  rows.forEach((row) => {
    const name = row.exercise_name.trim();
    if (!name || seen.has(name)) return;
    seen.add(name);
    names.push(name);
  });
  return names.slice(0, 8);
}

export async function fetchPreviousSets(
  userId: string,
  exerciseName: string,
): Promise<SessionSet[]> {
  const { data: workouts, error } = await supabase
    .from('workouts')
    .select('id, trained_at')
    .eq('user_id', userId)
    .eq('status', 'completed')
    .order('trained_at', { ascending: false })
    .limit(30);
  if (error || !workouts?.length) return [];

  const { data: exercises } = await supabase
    .from('workout_exercises')
    .select('workout_id, set_rows:workout_sets(set_number, weight_kg, reps)')
    .eq('exercise_name', exerciseName)
    .in(
      'workout_id',
      workouts.map((workout) => workout.id),
    );
  if (!exercises?.length) return [];

  const trainedAt = new Map(workouts.map((workout) => [workout.id, workout.trained_at]));
  const latest = [...exercises].sort(
    (a, b) => (trainedAt.get(b.workout_id) ?? '').localeCompare(trainedAt.get(a.workout_id) ?? ''),
  )[0];
  const rows =
    (latest?.set_rows as unknown as {
      set_number: number;
      weight_kg: number | null;
      reps: number | null;
    }[]) ?? [];
  return rows
    .map((set) => ({
      setNumber: set.set_number,
      weightKg: set.weight_kg == null ? null : Number(set.weight_kg),
      reps: set.reps,
    }))
    .sort((a, b) => a.setNumber - b.setNumber);
}

export function suggestedBodyPart(name: string): BodyPartKey {
  return bodyPartForExerciseName(name) ?? 'other';
}
