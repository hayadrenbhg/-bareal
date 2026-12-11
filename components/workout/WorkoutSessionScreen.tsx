import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors, { Brand } from '@/constants/Colors';
import { formatBodyPartsLabel } from '@/constants/training';
import { Spacing } from '@/constants/spacing';
import { FontSize } from '@/constants/typography';
import { useAuth } from '@/hooks/useAuth';
import {
  completeWorkout,
  fetchInProgressWorkout,
  startWorkout,
  type WorkoutSession,
} from '@/services/workout-session.service';
import { todayJstDateKey } from '@/utils/training-calendar';
import { WeightComparison } from '@/components/workout/WeightComparison';
import { formatKg, formatSetLine, setVolume } from '@/utils/workout-totals';

function todayLabel(): string {
  const [year, month, day] = todayJstDateKey().split('-');
  return `${Number(year)}年${Number(month)}月${Number(day)}日`;
}

export function WorkoutSessionScreen() {
  const colors = Colors[useColorScheme()];
  const { user } = useAuth();
  const [session, setSession] = useState<WorkoutSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setError(null);
    try {
      const current = await fetchInProgressWorkout(user.id);
      setSession(current);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : '読み込めませんでした');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void load();
    }, [load]),
  );

  const begin = async () => {
    if (!user || busy) return;
    setBusy(true);
    setError(null);
    try {
      const created = await startWorkout(user.id);
      setSession(created);
    } catch (startError) {
      setError(startError instanceof Error ? startError.message : '開始できませんでした');
    } finally {
      setBusy(false);
    }
  };

  const finish = async () => {
    if (!session || busy) return;
    setBusy(true);
    setError(null);
    try {
      const completed = await completeWorkout(session.id);
      router.push({ pathname: '/workout/summary', params: { workoutId: completed.id } });
    } catch (finishError) {
      setError(finishError instanceof Error ? finishError.message : '終了できませんでした');
      Alert.alert(
        '終了できません',
        finishError instanceof Error ? finishError.message : '終了できませんでした',
      );
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={Brand.accent} />
      </View>
    );
  }

  const liveVolume = session
    ? session.exercises.reduce(
        (sum, exercise) =>
          sum +
          exercise.sets.reduce(
            (setSum, set) => setSum + setVolume(set.weightKg, set.reps ?? 0),
            0,
          ),
        0,
      )
    : 0;

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
    >
      <Text style={[styles.kicker, { color: colors.textSecondary }]}>今日のトレーニング</Text>
      <Text style={[styles.date, { color: colors.text }]}>{todayLabel()}</Text>
      {session ? (
        <Text style={[styles.parts, { color: Brand.accent }]}>
          {formatBodyPartsLabel(session.bodyParts) || '種目を追加'}
        </Text>
      ) : null}

      {error ? <Text style={[styles.error, { color: colors.error }]}>{error}</Text> : null}

      {!session ? (
        <Pressable
          onPress={begin}
          disabled={busy}
          style={[styles.primary, busy && styles.disabled]}
        >
          <Text style={styles.primaryText}>{busy ? '開始しています' : 'トレーニング開始'}</Text>
        </Pressable>
      ) : (
        <>
          {session.exercises.length === 0 ? (
            <Text style={[styles.empty, { color: colors.textSecondary }]}>まだ種目はありません</Text>
          ) : (
            session.exercises.map((exercise) => (
              <Pressable
                key={exercise.id}
                onPress={() =>
                  router.push({
                    pathname: '/workout/sets',
                    params: {
                      workoutId: session.id,
                      exerciseId: exercise.id,
                      name: exercise.name,
                    },
                  })
                }
                style={styles.exercise}
              >
                <Text style={[styles.exerciseName, { color: colors.text }]}>{exercise.name}</Text>
                {exercise.sets.length === 0 ? (
                  <Text style={[styles.setLine, { color: colors.textSecondary }]}>セット未入力</Text>
                ) : (
                  exercise.sets.map((set) => (
                    <Text key={set.setNumber} style={[styles.setLine, { color: colors.textSecondary }]}>
                      {formatSetLine(set.weightKg, set.reps)}
                    </Text>
                  ))
                )}
              </Pressable>
            ))
          )}

          <Pressable
            onPress={() =>
              router.push({ pathname: '/workout/exercises', params: { workoutId: session.id } })
            }
            style={styles.add}
          >
            <Text style={[styles.addText, { color: Brand.accent }]}>＋ 種目を追加</Text>
          </Pressable>

          <Pressable
            onPress={finish}
            disabled={busy}
            style={[styles.primary, busy && styles.disabled]}
          >
            <Text style={styles.primaryText}>{busy ? '保存しています' : 'トレーニング終了'}</Text>
          </Pressable>
          {session.exercises.some((exercise) => exercise.sets.length > 0) ? (
            <View>
              <Text style={[styles.volume, { color: colors.textSecondary }]}>
                ここまで {formatKg(liveVolume)} kg
              </Text>
              <WeightComparison totalKg={liveVolume} variant="compact" />
            </View>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: Spacing.lg, paddingBottom: Spacing.xxl },
  kicker: { fontSize: FontSize.caption, letterSpacing: 0.4 },
  date: { fontSize: FontSize.title, fontWeight: '700', marginTop: Spacing.xs },
  parts: { marginTop: Spacing.sm, fontSize: FontSize.body, fontWeight: '600' },
  empty: { marginTop: Spacing.xl, fontSize: FontSize.body },
  exercise: { marginTop: Spacing.lg },
  exerciseName: { fontSize: FontSize.bodyLarge, fontWeight: '700' },
  setLine: { marginTop: 2, fontSize: FontSize.body },
  add: { marginTop: Spacing.xl, paddingVertical: Spacing.sm },
  addText: { fontSize: FontSize.body, fontWeight: '700' },
  primary: {
    marginTop: Spacing.xl,
    backgroundColor: Brand.accent,
    borderRadius: 12,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { color: Brand.onAccent, fontSize: FontSize.body, fontWeight: '700' },
  disabled: { opacity: 0.5 },
  error: { marginTop: Spacing.md, fontSize: FontSize.body },
  volume: { marginTop: Spacing.md, textAlign: 'center', fontSize: FontSize.caption },
});
