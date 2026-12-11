import { Alert, Platform } from 'react-native';

import { blockUser, reportContent } from '@/services/notifications.service';

/** iPad では Alert の上にすぐ次の Alert を出すと出ないことがある */
function presentNext(fn: () => void) {
  setTimeout(fn, 400);
}

type PostModerationInput = {
  viewerId: string;
  postId: string;
  authorId: string;
  username: string;
  onBlocked?: () => void | Promise<void>;
};

async function submitReport(input: {
  reporterId: string;
  reportedUserId: string;
  postId?: string | null;
  reason: string;
}): Promise<void> {
  try {
    await reportContent({
      reporterId: input.reporterId,
      reportedUserId: input.reportedUserId,
      postId: input.postId,
      reason: input.reason,
    });
    Alert.alert('送信完了', '通報を受け付けました。24時間以内に確認します。');
  } catch (error) {
    Alert.alert(
      'エラー',
      error instanceof Error ? error.message : '通報に失敗しました',
    );
  }
}

export function promptReport(input: {
  reporterId: string;
  reportedUserId: string;
  postId?: string | null;
}): void {
  const send = (reason: string) => {
    void submitReport({ ...input, reason });
  };

  const canPrompt = Platform.OS === 'ios' && !Platform.isPad && typeof Alert.prompt === 'function';
  if (canPrompt) {
    Alert.prompt('通報理由', '理由を入力してください', (reason) => {
      if (!reason?.trim()) return;
      send(reason);
    });
    return;
  }

  Alert.alert('通報', '不適切な内容として通報しますか？', [
    { text: 'キャンセル', style: 'cancel' },
    {
      text: '通報する',
      style: 'destructive',
      onPress: () => send('inappropriate'),
    },
  ]);
}

export function confirmBlockUser(input: PostModerationInput): void {
  if (input.viewerId === input.authorId) return;

  Alert.alert(
    'ブロック',
    `@${input.username} をブロックしますか？このユーザーの投稿はホームから外れ、運営に通知されます。`,
    [
      { text: 'キャンセル', style: 'cancel' },
      {
        text: 'ブロック',
        style: 'destructive',
        onPress: async () => {
          try {
            await blockUser(input.viewerId, input.authorId, input.postId);
            presentNext(() => {
              Alert.alert('完了', 'ユーザーをブロックしました');
            });
            await input.onBlocked?.();
          } catch (error) {
            presentNext(() => {
              Alert.alert(
                'エラー',
                error instanceof Error ? error.message : 'ブロックに失敗しました',
              );
            });
          }
        },
      },
    ],
  );
}

/** 他人の投稿を長押ししたときの通報・ブロック。自分の投稿では何もしない。 */
export function showPostModerationMenu(input: PostModerationInput): void {
  if (input.viewerId === input.authorId) return;

  Alert.alert('通報', `@${input.username} の投稿を不適切な内容として通報しますか？`, [
    { text: 'キャンセル', style: 'cancel' },
    {
      text: '通報する',
      onPress: () =>
        presentNext(() =>
          promptReport({
            reporterId: input.viewerId,
            reportedUserId: input.authorId,
            postId: input.postId,
          }),
        ),
    },
  ]);
}
