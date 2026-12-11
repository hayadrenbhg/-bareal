import { StyleSheet, Text, View } from 'react-native';

import { Brand } from '@/constants/Colors';
import { Spacing } from '@/constants/spacing';
import { FontSize } from '@/constants/typography';
import type { WeeklyWorkoutSummary } from '@/utils/weekly-workout';
import { remainingToGoal } from '@/services/workouts.service';

type WeeklyWorkoutChartProps = {
  summary: WeeklyWorkoutSummary;
  monthlyCount?: number;
  weeklyStreak?: number;
};

/** 週の回数と目標。部位の可視化は Body Map に任せる */
export function WeeklyWorkoutChart({
  summary,
  monthlyCount,
  weeklyStreak = 0,
}: WeeklyWorkoutChartProps) {
  const goalText =
    summary.goal != null ? `${summary.count} / ${summary.goal}` : `${summary.count} 回`;
  const remain = remainingToGoal(summary.count, summary.goal);

  const monthLabel = new Intl.DateTimeFormat('en-US', {
    month: 'long',
    timeZone: 'Asia/Tokyo',
  }).format(new Date());

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <Text style={styles.title}>今週のトレーニング</Text>
        <Text style={styles.count}>{goalText}</Text>
      </View>
      {remain ? <Text style={styles.remain}>{remain}</Text> : null}

      <View style={styles.bars}>
        {summary.days.map((day) => (
          <View key={day.key} style={styles.barCol}>
            <View style={styles.barTrack}>
              <View
                style={[
                  styles.barFill,
                  {
                    height: day.workout ? '100%' : 2,
                    backgroundColor: day.workout ? '#FFFFFF' : 'rgba(255,255,255,0.35)',
                  },
                ]}
              />
            </View>
            <Text style={styles.dayLabel}>{day.label}</Text>
          </View>
        ))}
      </View>

      <View style={styles.metaRow}>
        {weeklyStreak > 0 ? (
          <Text style={styles.metaText}>🔥 {weeklyStreak}週間連続達成</Text>
        ) : (
          <Text style={styles.metaText}>週目標を達成するとStreakが伸びます</Text>
        )}
        {monthlyCount != null ? (
          <Text style={styles.metaText}>
            {monthLabel} {monthlyCount}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.md,
    backgroundColor: Brand.accent,
    borderRadius: 18,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: Spacing.xs,
  },
  title: {
    color: '#FFFFFF',
    fontSize: FontSize.section,
    fontWeight: '700',
  },
  count: {
    color: '#FFFFFF',
    fontSize: FontSize.body,
    fontWeight: '700',
  },
  remain: {
    color: '#FFFFFF',
    fontSize: FontSize.caption,
    fontWeight: '600',
    marginBottom: Spacing.sm,
  },
  bars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 72,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.xs,
  },
  barTrack: {
    width: 14,
    height: 48,
    justifyContent: 'flex-end',
    borderRadius: 3,
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: 3,
  },
  dayLabel: {
    color: '#FFFFFF',
    fontSize: FontSize.caption,
  },
  metaRow: {
    marginTop: Spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  metaText: {
    color: '#FFFFFF',
    fontSize: FontSize.caption,
    fontWeight: '600',
  },
});
