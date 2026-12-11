import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors, { Brand } from '@/constants/Colors';
import { formatBodyPartsLabel } from '@/constants/training';
import { Spacing } from '@/constants/spacing';
import { FontSize } from '@/constants/typography';
import { fetchWorkoutSession, type WorkoutSession } from '@/services/workout-session.service';
import { jstDateKey } from '@/utils/training-calendar';
import { WeightComparison } from '@/components/workout/WeightComparison';
import { formatKg, formatSetLine } from '@/utils/workout-totals';

export default function WorkoutSummaryScreen() {
  const colors = Colors[useColorScheme()];
  const { workoutId } = useLocalSearchParams<{ workoutId: string }>();
  const [session, setSession] = useState<WorkoutSession | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!workoutId) return;
    void fetchWorkoutSession(workoutId)
      .then(setSession)
      .catch((loadError) =>
        setError(loadError instanceof Error ? loadError.message : '読み込めませんでした'),
      );
  }, [workoutId]);

  if (!session) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ title: '記録' }} />
        {error ? (
          <Text style={{ color: colors.error }}>{error}</Text>
        ) : (
          <ActivityIndicator color={Brand.accent} />
        )}
      </View>
    );
  }

  const [year, month, day] = jstDateKey(session.trainedAt).split('-');

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
    >
      <Stack.Screen options={{ title: '記録', headerBackVisible: false }} />
      <Text style={[styles.kicker, { color: colors.textSecondary }]}>TODAY'S WORKOUT</Text>
      <Text style={[styles.date, { color: colors.text }]}>
        {Number(year)}年{Number(month)}月{Number(day)}日
      </Text>
      <Text style={[styles.parts, { color: Brand.accent }]}>
        {formatBodyPartsLabel(session.bodyParts)}
      </Text>
      <Text style={[styles.stat, { color: colors.text }]}>{session.totalExercises} 種目</Text>
      <Text style={[styles.stat, { color: colors.text }]}>{session.totalSets} セット</Text>
      <Text style={[styles.stat, { color: colors.text }]}>{session.totalReps} レップ</Text>
      <Text style={[styles.kicker, { color: colors.textSecondary, marginTop: Spacing.lg }]}>
        TOTAL VOLUME
      </Text>
      <Text style={[styles.volume, { color: colors.text }]}>{formatKg(session.totalVolume)} kg</Text>
      <Text style={[styles.note, { color: colors.textSecondary }]}>
        扱った重量の合計です。一度にその重さの物を持ち上げた意味ではありません。
      </Text>
      <WeightComparison totalKg={session.totalVolume} variant="summary" />

      {session.exercises.map((exercise) => (
        <View key={exercise.id} style={styles.exercise}>
          <Text style={[styles.exerciseName, { color: colors.text }]}>{exercise.name}</Text>
          {exercise.sets.map((set) => (
            <Text key={set.setNumber} style={{ color: colors.textSecondary }}>
              {formatSetLine(set.weightKg, set.reps)}
            </Text>
          ))}
        </View>
      ))}

      <Pressable
        onPress={() =>
          router.push({ pathname: '/workout/share', params: { workoutId: session.id } })
        }
        style={styles.primary}
      >
        <Text style={styles.primaryText}>このWorkoutを投稿する</Text>
      </Pressable>
      <Pressable onPress={() => router.replace('/(tabs)')} style={styles.secondary}>
        <Text style={{ color: colors.text, fontWeight: '700' }}>今回は投稿しない</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: Spacing.lg, paddingBottom: Spacing.xxl },
  kicker: { fontSize: FontSize.caption, letterSpacing: 0.6 },
  date: { fontSize: FontSize.title, fontWeight: '700', marginTop: Spacing.xs },
  parts: { marginTop: Spacing.sm, fontWeight: '700' },
  stat: { marginTop: Spacing.sm, fontSize: FontSize.bodyLarge },
  volume: { marginTop: Spacing.md, fontSize: 32, fontWeight: '700' },
  note: { marginTop: Spacing.xs, fontSize: FontSize.caption, lineHeight: 18 },
  exercise: { marginTop: Spacing.lg },
  exerciseName: { fontWeight: '700', marginBottom: 2 },
  primary: {
    marginTop: Spacing.xl,
    backgroundColor: Brand.accent,
    borderRadius: 12,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { color: Brand.onAccent, fontWeight: '700' },
  secondary: { marginTop: Spacing.md, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
});
