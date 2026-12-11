import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import Colors, { Brand } from '@/constants/Colors';
import { UGC_TERMS_SUMMARY } from '@/constants/legal';
import { Spacing } from '@/constants/spacing';

type LegalLinksProps = {
  agreed?: boolean;
  onToggle?: () => void;
};

export function LegalLinks({ agreed = false, onToggle }: LegalLinksProps) {
  const colors = Colors.dark;
  const showCheckbox = typeof onToggle === 'function';

  return (
    <View style={styles.wrap}>
      {showCheckbox ? (
        <Text style={[styles.summary, { color: colors.textSecondary }]}>{UGC_TERMS_SUMMARY}</Text>
      ) : null}
      {showCheckbox ? (
        <Pressable
          onPress={onToggle}
          hitSlop={12}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: agreed }}
          accessibilityLabel="利用規約とプライバシーポリシーに同意する"
          style={styles.row}
        >
          <View
            style={[
              styles.box,
              {
                borderColor: agreed ? Brand.accent : colors.border,
                backgroundColor: agreed ? Brand.accent : 'transparent',
              },
            ]}
          >
            {agreed ? <Text style={styles.check}>✓</Text> : null}
          </View>
          <Text style={[styles.text, { color: colors.textSecondary }]}>
            利用規約とプライバシーポリシーに同意する
          </Text>
        </Pressable>
      ) : null}
      <View style={[styles.links, showCheckbox ? styles.linksIndented : null]}>
        <Link href="/legal/terms" style={[styles.link, { color: Brand.accent }]}>
          利用規約
        </Link>
        <Text style={[styles.dot, { color: colors.textSecondary }]}>·</Text>
        <Link href="/legal/privacy" style={[styles.link, { color: Brand.accent }]}>
          プライバシーポリシー
        </Link>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: Spacing.lg,
    paddingHorizontal: Spacing.sm,
    gap: Spacing.sm,
  },
  summary: {
    fontSize: 13,
    lineHeight: 20,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    minHeight: 44,
  },
  links: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  linksIndented: {
    paddingLeft: 44,
  },
  dot: {
    fontSize: 12,
  },
  box: {
    width: 28,
    height: 28,
    borderWidth: 1.5,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  check: {
    color: Brand.onAccent,
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 16,
  },
  text: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },
  link: {
    fontSize: 12,
    fontWeight: '700',
  },
});
