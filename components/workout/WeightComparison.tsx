import { StyleSheet, Text, View } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import { WEIGHT_COMPARISON_NOTE } from '@/constants/weightComparisons';
import Colors from '@/constants/Colors';
import { Spacing } from '@/constants/spacing';
import { FontSize } from '@/constants/typography';
import {
  formatComparisonCount,
  formatComparisonPhrase,
  getWeightComparison,
} from '@/utils/weight-comparison';

type WeightComparisonProps = {
  totalKg: number | null | undefined;
  variant?: 'summary' | 'detail' | 'compact' | 'feed';
};

export function WeightComparison({ totalKg, variant = 'detail' }: WeightComparisonProps) {
  const colors = Colors[useColorScheme()];
  const comparison = getWeightComparison(totalKg);
  if (!comparison) return null;

  if (variant === 'compact') {
    return (
      <Text style={[styles.compact, { color: colors.textSecondary }]}>
        {comparison.emoji} × {formatComparisonCount(comparison.count)}
      </Text>
    );
  }

  if (variant === 'feed') {
    return (
      <Text style={[styles.feed, { color: colors.textSecondary }]}>
        {comparison.emoji} {formatComparisonPhrase(comparison)}
      </Text>
    );
  }

  if (variant === 'summary') {
    return (
      <View style={styles.summary}>
        <Text style={styles.emoji}>{comparison.emoji}</Text>
        <Text style={[styles.name, { color: colors.text }]}>{comparison.name}</Text>
        <Text style={[styles.count, { color: colors.text }]}>
          約{formatComparisonCount(comparison.count)}
          {comparison.unit}分
        </Text>
        <Text style={[styles.note, { color: colors.textSecondary }]}>{WEIGHT_COMPARISON_NOTE}</Text>
      </View>
    );
  }

  return (
    <View style={styles.detail}>
      <Text style={[styles.feed, { color: colors.text }]}>
        {comparison.emoji} {formatComparisonPhrase(comparison)}
      </Text>
      <Text style={[styles.note, { color: colors.textSecondary }]}>{WEIGHT_COMPARISON_NOTE}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  summary: { marginTop: Spacing.md },
  emoji: { fontSize: 28 },
  name: { marginTop: Spacing.xs, fontSize: FontSize.bodyLarge, fontWeight: '700' },
  count: { fontSize: FontSize.body, marginTop: 2 },
  note: { marginTop: Spacing.xs, fontSize: FontSize.caption, lineHeight: 18 },
  detail: { marginTop: Spacing.sm },
  feed: { marginTop: 2, fontSize: FontSize.caption },
  compact: { marginTop: 2, fontSize: FontSize.caption },
});
