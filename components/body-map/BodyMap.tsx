import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { BodyMapBack } from '@/components/body-map/BodyMapBack';
import { BodyMapFront } from '@/components/body-map/BodyMapFront';
import { useColorScheme } from '@/components/useColorScheme';
import {
  bodyPartsToMuscleCounts,
  detailBodyPartForMuscle,
  type MuscleKey,
} from '@/constants/bodyPartMapping';
import Colors, { Brand } from '@/constants/Colors';
import { BODY_PART_LABEL, type BodyPartKey } from '@/constants/training';
import { Spacing } from '@/constants/spacing';
import { FontSize } from '@/constants/typography';
import {
  BODY_MAP_PERIODS,
  formatTrainedDate,
  type BodyMapPeriod,
} from '@/utils/body-map';

type BodyMapProps = {
  bodyPartCounts: Partial<Record<BodyPartKey, number>>;
  lastTrainedAt?: Partial<Record<BodyPartKey, string>>;
  period: BodyMapPeriod;
  onPeriodChange: (period: BodyMapPeriod) => void;
  loading?: boolean;
  error?: boolean;
};

export function BodyMap({
  bodyPartCounts,
  lastTrainedAt = {},
  period,
  onPeriodChange,
  loading = false,
  error = false,
}: BodyMapProps) {
  const colors = Colors[useColorScheme()];
  const [selected, setSelected] = useState<MuscleKey | null>(null);
  const muscleCounts = useMemo(
    () => bodyPartsToMuscleCounts(bodyPartCounts),
    [bodyPartCounts],
  );

  useEffect(() => {
    setSelected(null);
  }, [period]);

  const periodLabel =
    BODY_MAP_PERIODS.find((item) => item.key === period)?.label ?? '';

  const detail = useMemo(() => {
    if (!selected) return null;
    const part = detailBodyPartForMuscle(selected, bodyPartCounts);
    return {
      label: BODY_PART_LABEL[part],
      count: bodyPartCounts[part] ?? 0,
      last: lastTrainedAt[part] ?? null,
    };
  }, [selected, bodyPartCounts, lastTrainedAt]);

  const toggleMuscle = (muscle: MuscleKey) => {
    setSelected((current) => (current === muscle ? null : muscle));
  };

  const stats = useMemo(() => {
    return (Object.keys(bodyPartCounts) as BodyPartKey[])
      .map((key) => ({
        key,
        label: BODY_PART_LABEL[key],
        count: bodyPartCounts[key] ?? 0,
      }))
      .filter((e) => e.count > 0 && e.key !== 'other')
      .sort((a, b) => b.count - a.count);
  }, [bodyPartCounts]);

  const maxCount = Math.max(1, ...stats.map((s) => s.count));
  const hasAny = stats.length > 0;

  return (
    <View style={styles.wrap}>
      <Text style={[styles.title, { color: colors.text }]}>Body Map</Text>
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
        最近鍛えた部位
      </Text>

      <View style={styles.periodRow}>
        {BODY_MAP_PERIODS.map((item) => {
          const selected = period === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => onPeriodChange(item.key)}
              style={[
                styles.periodChip,
                {
                  borderColor: selected ? Brand.accent : colors.border,
                  backgroundColor: selected ? Brand.accent : 'transparent',
                },
              ]}
            >
              <Text
                style={{
                  color: selected ? Brand.onAccent : colors.textSecondary,
                  fontSize: FontSize.caption,
                  fontWeight: '700',
                }}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator color={colors.tint} />
        </View>
      ) : error ? (
        <Text style={[styles.hint, { color: colors.textSecondary }]}>
          記録を読み込めませんでした
        </Text>
      ) : (
        <>
          <View style={styles.mapsRow}>
            <View style={styles.mapCol}>
              <Text style={[styles.mapLabel, { color: colors.textSecondary }]}>
                FRONT
              </Text>
              <BodyMapFront
                muscleCounts={muscleCounts}
                inactiveFill={colors.border}
                baseFill={colors.surface}
                selected={selected}
                onSelect={toggleMuscle}
              />
            </View>
            <View style={styles.mapCol}>
              <Text style={[styles.mapLabel, { color: colors.textSecondary }]}>
                BACK
              </Text>
              <BodyMapBack
                muscleCounts={muscleCounts}
                inactiveFill={colors.border}
                baseFill={colors.surface}
                selected={selected}
                onSelect={toggleMuscle}
              />
            </View>
          </View>

          {detail ? (
            <View style={styles.detail}>
              <Text style={[styles.detailLabel, { color: colors.text }]}>
                {detail.label}
              </Text>
              <Text style={[styles.detailMeta, { color: colors.textSecondary }]}>
                {periodLabel}　{detail.count}回
              </Text>
              <Text style={[styles.detailMeta, { color: colors.textSecondary }]}>
                {detail.last
                  ? `最後のトレーニング ${formatTrainedDate(detail.last)}`
                  : 'この期間の記録はありません'}
              </Text>
            </View>
          ) : null}

          {!hasAny ? (
            <Text style={[styles.hint, { color: colors.textSecondary }]}>
              まだトレーニング記録がありません
            </Text>
          ) : (
            <View style={styles.stats}>
              {stats.map((entry) => (
                <View key={entry.key} style={styles.statRow}>
                  <Text style={[styles.statLabel, { color: colors.text }]}>
                    {entry.label}
                  </Text>
                  <View style={[styles.statTrack, { backgroundColor: colors.border }]}>
                    <View
                      style={[
                        styles.statFill,
                        {
                          width: `${(entry.count / maxCount) * 100}%`,
                          backgroundColor: Brand.accent,
                        },
                      ]}
                    />
                  </View>
                  <Text style={[styles.statCount, { color: colors.textSecondary }]}>
                    {entry.count}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  title: {
    fontSize: FontSize.section,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: FontSize.caption,
    marginTop: Spacing.xs,
    marginBottom: Spacing.md,
  },
  periodRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  periodChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  loadingBox: {
    minHeight: 220,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  mapCol: {
    flex: 1,
    alignItems: 'center',
  },
  mapLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: Spacing.sm,
  },
  hint: {
    marginTop: Spacing.md,
    fontSize: FontSize.caption,
    textAlign: 'center',
  },
  detail: {
    marginTop: Spacing.md,
    gap: 2,
  },
  detailLabel: {
    fontSize: FontSize.body,
    fontWeight: '700',
  },
  detailMeta: {
    fontSize: FontSize.caption,
  },
  stats: {
    marginTop: Spacing.lg,
    gap: Spacing.sm,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  statLabel: {
    width: 48,
    fontSize: FontSize.caption,
    fontWeight: '600',
  },
  statTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  statFill: {
    height: '100%',
    borderRadius: 3,
  },
  statCount: {
    width: 20,
    textAlign: 'right',
    fontSize: FontSize.caption,
  },
});
