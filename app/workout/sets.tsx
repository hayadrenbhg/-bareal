import AsyncStorage from '@react-native-async-storage/async-storage';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors, { Brand } from '@/constants/Colors';
import { AppConfig } from '@/constants/config';
import { Spacing } from '@/constants/spacing';
import { FontSize } from '@/constants/typography';
import { useAuth } from '@/hooks/useAuth';
import {
  deleteExercise,
  fetchPreviousSets,
  fetchWorkoutSession,
  saveExerciseSets,
} from '@/services/workout-session.service';
import { formatSetLine, parseSetField } from '@/utils/workout-totals';

type DraftSet = { weight: string; reps: string };

function draftKey(exerciseId: string) {
  return `forme-set-draft:${exerciseId}`;
}

function blankSet(previous?: DraftSet): DraftSet {
  return { weight: previous?.weight ?? '', reps: previous?.reps ?? '' };
}

export default function SetEntryScreen() {
  const colors = Colors[useColorScheme()];
  const { user } = useAuth();
  const params = useLocalSearchParams<{ workoutId: string; exerciseId: string; name: string }>();
  const exerciseId = params.exerciseId ?? '';
  const name = params.name ?? '';
  const [rows, setRows] = useState<DraftSet[]>([blankSet()]);
  const [previous, setPrevious] = useState<DraftSet[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!exerciseId) return;
    let cancelled = false;
    const load = async () => {
      const stored = await AsyncStorage.getItem(draftKey(exerciseId));
      if (cancelled) return;
      if (stored) {
        const parsed = JSON.parse(stored) as DraftSet[];
        if (parsed.length > 0) {
          setRows(parsed);
          return;
        }
      }
      if (!params.workoutId) return;
      const session = await fetchWorkoutSession(params.workoutId);
      const exercise = session.exercises.find((item) => item.id === exerciseId);
      if (!exercise || exercise.sets.length === 0 || cancelled) return;
      setRows(
        exercise.sets.map((set) => ({
          weight: set.weightKg == null ? '' : String(set.weightKg),
          reps: set.reps == null ? '' : String(set.reps),
        })),
      );
    };
    void load().catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [exerciseId, params.workoutId]);

  useEffect(() => {
    if (!user || !name) return;
    void fetchPreviousSets(user.id, name)
      .then((sets) =>
        setPrevious(
          sets.map((set) => ({
            weight: set.weightKg == null ? '' : String(set.weightKg),
            reps: set.reps == null ? '' : String(set.reps),
          })),
        ),
      )
      .catch(() => setPrevious([]));
  }, [user, name]);

  useEffect(() => {
    if (!exerciseId) return;
    void AsyncStorage.setItem(draftKey(exerciseId), JSON.stringify(rows));
  }, [exerciseId, rows]);

  const update = (index: number, field: keyof DraftSet, value: string) => {
    const cleaned = value.replace(field === 'weight' ? /[^0-9.]/g : /[^0-9]/g, '');
    setRows((current) =>
      current.map((row, rowIndex) => (rowIndex === index ? { ...row, [field]: cleaned } : row)),
    );
  };

  const addSet = () => {
    if (rows.length >= AppConfig.workout.maxSets) return;
    setRows((current) => [...current, blankSet(current[current.length - 1])]);
  };

  const usePrevious = () => {
    if (previous.length === 0) return;
    setRows(previous.map((row) => ({ ...row })));
  };

  const save = async () => {
    if (saving) return;
    const parsed = [];
    for (const row of rows) {
      if (!row.weight.trim() && !row.reps.trim()) continue;
      const result = parseSetField(row.weight, row.reps);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      parsed.push({ weightKg: result.weightKg, reps: result.reps });
    }
    if (parsed.length === 0) {
      setError('セットを1つ以上入力してください');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await saveExerciseSets({ exerciseId, sets: parsed });
      await AsyncStorage.removeItem(draftKey(exerciseId));
      router.back();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : '保存に失敗しました');
      setSaving(false);
    }
  };

  const remove = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await deleteExercise(exerciseId);
      await AsyncStorage.removeItem(draftKey(exerciseId));
      router.back();
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : '削除に失敗しました');
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Stack.Screen options={{ title: name || 'セット' }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {previous.length > 0 ? (
          <View style={styles.previous}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>前回</Text>
            {previous.map((row, index) => (
              <Text key={`${row.weight}-${row.reps}-${index}`} style={{ color: colors.text }}>
                {formatSetLine(row.weight ? Number(row.weight) : null, row.reps ? Number(row.reps) : null)}
              </Text>
            ))}
            <Pressable onPress={usePrevious} style={styles.linkButton}>
              <Text style={{ color: Brand.accent, fontWeight: '700' }}>前回の内容を使う</Text>
            </Pressable>
          </View>
        ) : null}

        <View style={styles.headerRow}>
          <Text style={[styles.setNumber, { color: colors.textSecondary }]}>SET</Text>
          <Text style={[styles.colLabel, { color: colors.textSecondary }]}>KG</Text>
          <Text style={[styles.colLabel, { color: colors.textSecondary }]}>REPS</Text>
        </View>
        {rows.map((row, index) => (
          <View key={index} style={styles.setRow}>
            <Text style={[styles.setNumber, { color: colors.text }]}>{index + 1}</Text>
            <TextInput
              value={row.weight}
              onChangeText={(value) => update(index, 'weight', value)}
              keyboardType="decimal-pad"
              placeholder="自重"
              placeholderTextColor={colors.textSecondary}
              style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            />
            <TextInput
              value={row.reps}
              onChangeText={(value) => update(index, 'reps', value)}
              keyboardType="number-pad"
              placeholder="0"
              placeholderTextColor={colors.textSecondary}
              style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            />
          </View>
        ))}

        <Pressable onPress={addSet} style={styles.linkButton}>
          <Text style={{ color: Brand.accent, fontWeight: '700' }}>＋ SET</Text>
        </Pressable>
        {error ? <Text style={[styles.error, { color: colors.error }]}>{error}</Text> : null}
        <Pressable onPress={save} disabled={saving} style={[styles.primary, saving && styles.disabled]}>
          <Text style={styles.primaryText}>{saving ? '保存しています' : '完了'}</Text>
        </Pressable>
        <Pressable onPress={remove} disabled={saving} style={styles.linkButton}>
          <Text style={{ color: colors.error }}>この種目を削除</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.lg, paddingBottom: 120 },
  previous: { marginBottom: Spacing.lg },
  label: { fontSize: FontSize.caption, marginBottom: Spacing.xs },
  headerRow: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.sm },
  colLabel: { flex: 1, fontSize: FontSize.caption, fontWeight: '700' },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginBottom: Spacing.sm },
  setNumber: { width: 28, fontSize: FontSize.body, fontWeight: '700' },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    minHeight: 48,
    paddingHorizontal: Spacing.md,
    fontSize: FontSize.body,
  },
  linkButton: { paddingVertical: Spacing.md },
  primary: {
    marginTop: Spacing.md,
    backgroundColor: Brand.accent,
    borderRadius: 12,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { color: Brand.onAccent, fontWeight: '700', fontSize: FontSize.body },
  disabled: { opacity: 0.5 },
  error: { marginTop: Spacing.sm },
});
