import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors, { Brand } from '@/constants/Colors';
import { formatBodyPartsLabel } from '@/constants/training';
import { Spacing } from '@/constants/spacing';
import { FontSize } from '@/constants/typography';
import { useAuth } from '@/hooks/useAuth';
import { deleteWorkout, fetchWorkoutSession, type WorkoutSession } from '@/services/workout-session.service';
import { jstDateKey } from '@/utils/training-calendar';
import { WeightComparison } from '@/components/workout/WeightComparison';
import { formatKg, formatSetLine } from '@/utils/workout-totals';

export default function WorkoutDetailScreen() {
  const colors = Colors[useColorScheme()];
  const { user } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [session, setSession] = useState<WorkoutSession | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    void fetchWorkoutSession(id)
      .then(setSession)
      .catch((loadError) =>
        setError(loadError instanceof Error ? loadError.message : '読み込めませんでした'),
      );
  }, [id]);

  const remove = () => {
    if (!session) return;
    Alert.alert('記録を削除', 'トレーニング履歴から消します。投稿した写真は残ります。', [
      { text: 'キャンセル', style: 'cancel' },
      {
        text: '削除',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteWorkout(session.id);
            router.back();
          } catch (deleteError) {
            Alert.alert(
              '削除できません',
              deleteError instanceof Error ? deleteError.message : '削除に失敗しました',
            );
          }
        },
      },
    ]);
  };

  if (!session) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ title: '記録' }} />
        {error ? <Text style={{ color: colors.error }}>{error}</Text> : <ActivityIndicator color={Brand.accent} />}
      </View>
    );
  }

  const [year, month, day] = jstDateKey(session.trainedAt).split('-');
  const isOwner = user?.id === session.userId;

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: '記録' }} />
      <Text style={[styles.date, { color: colors.text }]}>
        {Number(year)}年{Number(month)}月{Number(day)}日
      </Text>
      <Text style={[styles.parts, { color: Brand.accent }]}>
        {formatBodyPartsLabel(session.bodyParts) || 'トレーニング'}
      </Text>
      <Text style={[styles.meta, { color: colors.textSecondary }]}>
        {session.totalExercises}種目 · {session.totalSets}セット · {session.totalReps}レップ
      </Text>
      <Text style={[styles.volume, { color: colors.text }]}>{formatKg(session.totalVolume)} kg</Text>
      <WeightComparison totalKg={session.totalVolume} variant="detail" />
      {session.exercises.map((exercise) => (
        <View key={exercise.id} style={styles.exercise}>
          <Text style={[styles.exerciseName, { color: colors.text }]}>{exercise.name}</Text>
          {exercise.sets.length === 0 ? (
            <Text style={{ color: colors.textSecondary }}>セットの記録なし</Text>
          ) : (
            exercise.sets.map((set) => (
              <Text key={set.setNumber} style={{ color: colors.textSecondary }}>
                {formatSetLine(set.weightKg, set.reps)}
              </Text>
            ))
          )}
        </View>
      ))}
      {isOwner && session.status === 'completed' && !session.postId ? (
        <Pressable
          onPress={() => router.push({ pathname: '/workout/share', params: { workoutId: session.id } })}
          style={styles.primary}
        >
          <Text style={styles.primaryText}>このWorkoutを投稿する</Text>
        </Pressable>
      ) : null}
      {session.postId ? (
        <Pressable
          onPress={() => router.push({ pathname: '/post/[id]', params: { id: session.postId! } })}
          style={styles.secondary}
        >
          <Text style={{ color: Brand.accent, fontWeight: '700' }}>投稿を見る</Text>
        </Pressable>
      ) : null}
      {isOwner ? (
        <Pressable onPress={remove} style={styles.secondary}>
          <Text style={{ color: colors.error }}>記録を削除</Text>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: Spacing.lg, paddingBottom: Spacing.xxl },
  date: { fontSize: FontSize.title, fontWeight: '700' },
  parts: { marginTop: Spacing.sm, fontWeight: '700' },
  meta: { marginTop: Spacing.sm, lineHeight: 20 },
  volume: { marginTop: Spacing.sm, fontSize: FontSize.title, fontWeight: '700' },
  exercise: { marginTop: Spacing.lg },
  exerciseName: { fontWeight: '700', marginBottom: 2 },
  primary: {
    marginTop: Spacing.xl,
    backgroundColor: Brand.accent,
    borderRadius: 12,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { color: Brand.onAccent, fontWeight: '700' },
  secondary: { marginTop: Spacing.lg, alignItems: 'center' },
});
