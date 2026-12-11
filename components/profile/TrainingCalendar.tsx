import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors, { Brand } from '@/constants/Colors';
import { Spacing } from '@/constants/spacing';
import { FontSize } from '@/constants/typography';
import { fetchTrainedAtsInRange } from '@/services/workouts.service';
import {
  buildMonthGrid,
  jstDateKey,
  jstYearMonth,
  monthRangeIso,
  shiftMonth,
  todayJstDateKey,
  weekdayLabels,
} from '@/utils/training-calendar';

type TrainingCalendarProps = {
  userId: string;
};

export function TrainingCalendar({ userId }: TrainingCalendarProps) {
  const colors = Colors[useColorScheme()];
  const initial = jstYearMonth();
  const [year, setYear] = useState(initial.year);
  const [month, setMonth] = useState(initial.month);
  const [trainedKeys, setTrainedKeys] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const todayKey = todayJstDateKey();
  const cells = useMemo(() => buildMonthGrid(year, month), [year, month]);
  const trainedCount = useMemo(
    () => cells.filter((cell) => cell.dateKey && trainedKeys.has(cell.dateKey)).length,
    [cells, trainedKeys],
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const { startIso, endIso } = monthRangeIso(year, month);
      const ats = await fetchTrainedAtsInRange(userId, startIso, endIso);
      setTrainedKeys(new Set(ats.map((iso) => jstDateKey(iso))));
    } catch {
      setTrainedKeys(new Set());
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [userId, year, month]);

  useEffect(() => {
    void load();
  }, [load]);

  const move = (delta: number) => {
    const next = shiftMonth(year, month, delta);
    setYear(next.year);
    setMonth(next.month);
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>トレーニングカレンダー</Text>
        <Text style={[styles.count, { color: colors.textSecondary }]}>{trainedCount}日</Text>
      </View>

      <View style={styles.monthRow}>
        <Pressable onPress={() => move(-1)} hitSlop={8} style={styles.nav}>
          <Text style={[styles.navText, { color: Brand.accent }]}>〈</Text>
        </Pressable>
        <Text style={[styles.monthLabel, { color: colors.text }]}>
          {year}年{month}月
        </Text>
        <Pressable onPress={() => move(1)} hitSlop={8} style={styles.nav}>
          <Text style={[styles.navText, { color: Brand.accent }]}>〉</Text>
        </Pressable>
      </View>

      <View style={styles.weekRow}>
        {weekdayLabels().map((label) => (
          <Text key={label} style={[styles.weekday, { color: colors.textSecondary }]}>
            {label}
          </Text>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator color={colors.tint} style={styles.loader} />
      ) : error ? (
        <Text style={[styles.hint, { color: colors.textSecondary }]}>
          カレンダーを読み込めませんでした
        </Text>
      ) : (
        <View style={styles.grid}>
          {cells.map((cell, index) => {
            if (!cell.day || !cell.dateKey) {
              return <View key={`empty-${index}`} style={styles.cell} />;
            }
            const trained = trainedKeys.has(cell.dateKey);
            const isToday = cell.dateKey === todayKey;
            return (
              <Pressable
                key={cell.dateKey}
                style={styles.cell}
                onPress={() =>
                  router.push({
                    pathname: '/workout/day',
                    params: { userId, date: cell.dateKey! },
                  })
                }
              >
                <View
                  style={[
                    styles.day,
                    trained && { backgroundColor: Brand.accent },
                    isToday && !trained && { borderColor: Brand.accent, borderWidth: 1 },
                  ]}
                >
                  <Text
                    style={[
                      styles.dayText,
                      { color: trained ? Brand.onAccent : colors.text },
                    ]}
                  >
                    {cell.day}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: FontSize.section,
    fontWeight: '700',
  },
  count: {
    fontSize: FontSize.caption,
    fontWeight: '600',
  },
  monthRow: {
    marginTop: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  nav: {
    minWidth: 36,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navText: {
    fontSize: 18,
    fontWeight: '700',
  },
  monthLabel: {
    fontSize: FontSize.body,
    fontWeight: '700',
  },
  weekRow: {
    marginTop: Spacing.sm,
    flexDirection: 'row',
  },
  weekday: {
    flex: 1,
    textAlign: 'center',
    fontSize: FontSize.caption,
    fontWeight: '600',
  },
  loader: {
    marginVertical: Spacing.xl,
  },
  hint: {
    marginVertical: Spacing.lg,
    textAlign: 'center',
    fontSize: FontSize.caption,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: Spacing.sm,
  },
  cell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  day: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: {
    fontSize: FontSize.caption,
    fontWeight: '700',
  },
});
