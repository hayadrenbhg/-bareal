import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import { BODY_PARTS, type BodyPartKey } from '@/constants/training';
import { EXERCISE_CATALOG, exercisesForBodyPart } from '@/constants/exercises';
import Colors, { Brand } from '@/constants/Colors';
import { Spacing } from '@/constants/spacing';
import { FontSize } from '@/constants/typography';
import { useAuth } from '@/hooks/useAuth';
import {
  addExercise,
  fetchRecentExerciseNames,
  suggestedBodyPart,
} from '@/services/workout-session.service';

export default function ExercisePickerScreen() {
  const colors = Colors[useColorScheme()];
  const { user } = useAuth();
  const { workoutId } = useLocalSearchParams<{ workoutId: string }>();
  const [query, setQuery] = useState('');
  const [recent, setRecent] = useState<string[]>([]);
  const [customName, setCustomName] = useState('');
  const [customPart, setCustomPart] = useState<BodyPartKey>('other');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    void fetchRecentExerciseNames(user.id).then(setRecent).catch(() => setRecent([]));
  }, [user]);

  const filtered = useMemo(() => {
    const text = query.trim();
    if (!text) return null;
    return EXERCISE_CATALOG.filter((item) => item.name.includes(text));
  }, [query]);

  const choose = async (name: string, bodyPart: BodyPartKey) => {
    if (!workoutId || saving) return;
    setSaving(true);
    setError(null);
    try {
      const exerciseId = await addExercise({ workoutId, name, bodyPart });
      router.replace({
        pathname: '/workout/sets',
        params: { workoutId, exerciseId, name },
      });
    } catch (chooseError) {
      setError(chooseError instanceof Error ? chooseError.message : '追加できませんでした');
      setSaving(false);
    }
  };

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Stack.Screen options={{ title: '種目を追加' }} />
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="種目を検索"
        placeholderTextColor={colors.textSecondary}
        style={[styles.search, { color: colors.text, borderColor: colors.border }]}
      />
      {error ? <Text style={[styles.error, { color: colors.error }]}>{error}</Text> : null}
      {saving ? <ActivityIndicator color={Brand.accent} style={{ marginTop: Spacing.md }} /> : null}

      {filtered ? (
        filtered.map((item) => (
          <Pressable key={item.name} onPress={() => choose(item.name, item.bodyPart)} style={styles.row}>
            <Text style={[styles.name, { color: colors.text }]}>{item.name}</Text>
          </Pressable>
        ))
      ) : (
        <>
          {recent.length > 0 ? (
            <View style={styles.section}>
              <Text style={[styles.heading, { color: colors.textSecondary }]}>最近</Text>
              {recent.map((name) => (
                <Pressable
                  key={name}
                  onPress={() => choose(name, suggestedBodyPart(name))}
                  style={styles.row}
                >
                  <Text style={[styles.name, { color: colors.text }]}>{name}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
          {BODY_PARTS.map((part) => {
            const items = exercisesForBodyPart(part.key);
            if (items.length === 0) return null;
            return (
              <View key={part.key} style={styles.section}>
                <Text style={[styles.heading, { color: colors.textSecondary }]}>{part.label}</Text>
                {items.map((item) => (
                  <Pressable
                    key={item.name}
                    onPress={() => choose(item.name, item.bodyPart)}
                    style={styles.row}
                  >
                    <Text style={[styles.name, { color: colors.text }]}>{item.name}</Text>
                  </Pressable>
                ))}
              </View>
            );
          })}
        </>
      )}

      <Text style={[styles.heading, { color: colors.textSecondary, marginTop: Spacing.xl }]}>
        一覧にない種目
      </Text>
      <TextInput
        value={customName}
        onChangeText={setCustomName}
        placeholder="種目名"
        placeholderTextColor={colors.textSecondary}
        style={[styles.search, { color: colors.text, borderColor: colors.border }]}
      />
      <View style={styles.parts}>
        {BODY_PARTS.map((part) => {
          const selected = customPart === part.key;
          return (
            <Pressable
              key={part.key}
              onPress={() => setCustomPart(part.key)}
              style={[styles.chip, { borderColor: selected ? Brand.accent : colors.border }]}
            >
              <Text style={{ color: selected ? Brand.accent : colors.text }}>{part.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <Pressable
        onPress={() => choose(customName, customPart)}
        disabled={!customName.trim() || saving}
        style={[styles.primary, (!customName.trim() || saving) && styles.disabled]}
      >
        <Text style={styles.primaryText}>この種目を追加</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.lg, paddingBottom: Spacing.xxl },
  search: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    fontSize: FontSize.body,
  },
  section: { marginTop: Spacing.lg },
  heading: { fontSize: FontSize.caption, fontWeight: '700', marginBottom: Spacing.xs },
  row: { paddingVertical: Spacing.md },
  name: { fontSize: FontSize.body },
  parts: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginTop: Spacing.md },
  chip: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  primary: {
    marginTop: Spacing.lg,
    backgroundColor: Brand.accent,
    borderRadius: 12,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { color: Brand.onAccent, fontWeight: '700' },
  disabled: { opacity: 0.45 },
  error: { marginTop: Spacing.md },
});
