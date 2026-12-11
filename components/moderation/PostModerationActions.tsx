import { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors, { Brand } from '@/constants/Colors';
import { Spacing } from '@/constants/spacing';
import { FontSize } from '@/constants/typography';
import { blockUser, reportContent } from '@/services/notifications.service';

type PostModerationActionsProps = {
  viewerId: string;
  postId?: string | null;
  authorId: string;
  username: string;
  onBlocked?: () => void | Promise<void>;
  variant?: 'compact' | 'stacked';
};

export function PostModerationActions(props: PostModerationActionsProps) {
  if (props.viewerId === props.authorId) return null;
  return <PostModerationActionsBody {...props} />;
}

function PostModerationActionsBody({
  viewerId,
  postId,
  authorId,
  username,
  onBlocked,
  variant = 'compact',
}: PostModerationActionsProps) {
  const colors = Colors[useColorScheme()];
  const [mode, setMode] = useState<'report' | 'block' | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const close = () => {
    if (busy) return;
    setMode(null);
    setReason('');
    setError(null);
    setDone(null);
  };

  const submitReport = async () => {
    const text = reason.trim();
    if (!text) {
      setError('理由を入力してください');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await reportContent({
        reporterId: viewerId,
        reportedUserId: authorId,
        postId,
        reason: text,
      });
      setDone('通報を受け付けました。24時間以内に確認し、該当する投稿とアカウントを削除します。');
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : '通報に失敗しました');
    } finally {
      setBusy(false);
    }
  };

  const submitBlock = async () => {
    setBusy(true);
    setError(null);
    try {
      await blockUser(viewerId, authorId, postId);
      setDone('ブロックしました。このユーザーの投稿はホームから外れ、運営に通知しました。');
      await onBlocked?.();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'ブロックに失敗しました');
    } finally {
      setBusy(false);
    }
  };

  const compact = variant === 'compact';

  return (
    <>
      <View style={compact ? styles.compactRow : styles.stacked}>
        <Pressable
          onPress={() => setMode('report')}
          style={compact ? styles.compactButton : [styles.stackedButton, { borderColor: colors.border }]}
          accessibilityRole="button"
          accessibilityLabel="通報"
        >
          <Text style={[compact ? styles.compactText : styles.stackedText, { color: colors.text }]}>
            通報
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setMode('block')}
          style={compact ? styles.compactButton : [styles.stackedButton, { borderColor: colors.border }]}
          accessibilityRole="button"
          accessibilityLabel="ブロック"
        >
          <Text style={[compact ? styles.compactText : styles.stackedText, { color: colors.error }]}>
            ブロック
          </Text>
        </Pressable>
      </View>

      <Modal visible={mode != null} transparent animationType="fade" onRequestClose={close}>
        <View style={styles.backdrop}>
          <View style={[styles.dialog, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.dialogTitle, { color: colors.text }]}>
              {mode === 'block' ? 'ブロック' : '通報'}
            </Text>
            {done ? (
              <Text style={[styles.dialogBody, { color: colors.text }]}>{done}</Text>
            ) : mode === 'block' ? (
              <Text style={[styles.dialogBody, { color: colors.text }]}>
                @{username} をブロックします。投稿はすぐにホームから外れ、運営に通知されます。
              </Text>
            ) : (
              <>
                <Text style={[styles.dialogBody, { color: colors.textSecondary }]}>
                  不適切な内容を運営に知らせます。24時間以内に投稿を削除し、投稿したアカウントを削除します。
                </Text>
                <TextInput
                  value={reason}
                  onChangeText={setReason}
                  placeholder="理由を入力してください"
                  placeholderTextColor={colors.textSecondary}
                  style={[styles.input, { color: colors.text, borderColor: colors.border }]}
                  maxLength={200}
                  autoFocus
                />
              </>
            )}
            {error ? <Text style={[styles.error, { color: colors.error }]}>{error}</Text> : null}
            <View style={styles.dialogActions}>
              {done ? (
                <Pressable onPress={close} style={[styles.primary, { backgroundColor: Brand.accent }]}>
                  <Text style={[styles.primaryText, { color: Brand.onAccent }]}>閉じる</Text>
                </Pressable>
              ) : (
                <>
                  <Pressable onPress={close} disabled={busy} style={styles.secondary}>
                    <Text style={{ color: colors.text, fontWeight: '700' }}>キャンセル</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => void (mode === 'block' ? submitBlock() : submitReport())}
                    disabled={busy}
                    style={[styles.primary, { backgroundColor: Brand.accent }]}
                  >
                    {busy ? (
                      <ActivityIndicator color={Brand.onAccent} />
                    ) : (
                      <Text style={[styles.primaryText, { color: Brand.onAccent }]}>
                        {mode === 'block' ? 'ブロックする' : '送信する'}
                      </Text>
                    )}
                  </Pressable>
                </>
              )}
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  compactRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  compactButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  compactText: { fontSize: FontSize.caption, fontWeight: '700' },
  stacked: { gap: Spacing.sm },
  stackedButton: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stackedText: { fontSize: FontSize.body, fontWeight: '700' },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  dialog: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 16,
    borderWidth: 1,
    padding: Spacing.lg,
  },
  dialogTitle: { fontSize: FontSize.section, fontWeight: '700' },
  dialogBody: { marginTop: Spacing.sm, fontSize: FontSize.body, lineHeight: 22 },
  input: {
    marginTop: Spacing.md,
    borderWidth: 1,
    borderRadius: 10,
    minHeight: 48,
    paddingHorizontal: Spacing.md,
    fontSize: FontSize.body,
  },
  error: { marginTop: Spacing.sm, fontSize: FontSize.caption },
  dialogActions: {
    marginTop: Spacing.lg,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: Spacing.md,
  },
  secondary: { minHeight: 44, justifyContent: 'center', paddingHorizontal: Spacing.sm },
  primary: {
    minHeight: 44,
    minWidth: 96,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
  },
  primaryText: { fontWeight: '700' },
});
