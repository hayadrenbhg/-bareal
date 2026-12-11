import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors, { Brand } from '@/constants/Colors';
import { formatBodyPartsLabel } from '@/constants/training';
import { Spacing } from '@/constants/spacing';
import { FontSize } from '@/constants/typography';
import { fetchCompletedBetween, type WorkoutSession } from '@/services/workout-session.service';
import { dayRangeIso } from '@/utils/training-calendar';
import { WeightComparison } from '@/components/workout/WeightComparison';
import { formatKg, formatSetLine } from '@/utils/workout-totals';

export default function WorkoutDayScreen() {
  const colors = Colors[useColorScheme()];
  const { userId, date } = useLocalSearchParams<{ userId: string; date: string }>();
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId || !date) return;
    const range = dayRangeIso(date);
    void fetchCompletedBetween(userId, range.startIso, range.endIso)
      .then(setSessions)
      .catch((loadError) =>
        setError(loadError instanceof Error ? loadError.message : '読み込めませんでした'),
      )
      .finally(() => setLoading(false));
  }, [userId, date]);

  const [year, month, day] = (date ?? '').split('-');

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <Stack.Screen
        options={{
          title: date ? `${Number(year)}年${Number(month)}月${Number(day)}日` : '記録',
        }}
      />
      {loading ? <ActivityIndicator color={Brand.accent} /> : null}
      {error ? <Text style={{ color: colors.error }}>{error}</Text> : null}
      {!loading && sessions.length === 0 ? (
        <Text style={{ color: colors.textSecondary }}>この日の記録はありません</Text>
      ) : null}
      {sessions.map((session) => (
        <Pressable
          key={session.id}
          onPress={() => router.push({ pathname: '/workout/[id]', params: { id: session.id } })}
          style={styles.card}
        >
          <Text style={[styles.parts, { color: Brand.accent }]}>
            {formatBodyPartsLabel(session.bodyParts) || 'トレーニング'}
          </Text>
          <Text style={[styles.meta, { color: colors.textSecondary }]}>
            {session.totalExercises}種目 · {session.totalSets}セット · {session.totalReps}レップ ·{' '}
            {formatKg(session.totalVolume)}kg
          </Text>
          <WeightComparison totalKg={session.totalVolume} variant="compact" />
          {session.exercises.map((exercise) => (
            <View key={exercise.id} style={styles.exercise}>
              <Text style={[styles.name, { color: colors.text }]}>{exercise.name}</Text>
              {exercise.sets.map((set) => (
                <Text key={set.setNumber} style={{ color: colors.textSecondary, fontSize: FontSize.caption }}>
                  {formatSetLine(set.weightKg, set.reps)}
                </Text>
              ))}
            </View>
          ))}
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.lg, paddingBottom: Spacing.xxl },
  card: { marginBottom: Spacing.xl },
  parts: { fontWeight: '700' },
  meta: { marginTop: Spacing.xs, lineHeight: 20 },
  exercise: { marginTop: Spacing.md },
  name: { fontWeight: '700' },
});