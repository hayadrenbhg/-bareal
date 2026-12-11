/** アプリ全体の設定値 — ハードコードを避け、ここで一元管理 */

export const AppConfig = {
  /** 日次投稿制限・daily_event の基準タイムゾーン（暫定: 日本向け） */
  timezone: 'Asia/Tokyo',

  /** 1日あたりの最大投稿数（DBトリガーと一致させる） */
  maxPostsPerDay: 2,

  /** ホームに表示する投稿の有効時間 */
  feedWindowHours: 24,

  /**
   * App Store 審査用アカウント。このユーザーのホームだけ 24 時間制限を外す。
   * 一般ユーザーの仕様は変えない。
   */
  reviewAccount: {
    userId: '0025d2a3-b469-4173-a7bc-b13af67973b3',
    email: 'hayadrenbhg88+forme-review@keio.jp',
    username: 'formereview',
  },

  /** 通知から何分以内を ON TIME とするか（Phase 2 で使用） */
  onTimeThresholdMinutes: 60,

  /** ユーザー名: 英数字のみ、最大文字数 */
  username: {
    minLength: 1,
    maxLength: 20,
    pattern: /^[a-zA-Z0-9]+$/,
  },

  /** パスワード最小文字数 */
  passwordMinLength: 8,

  /** プロフィール */
  profile: {
    displayNameMaxLength: 30,
    bioMaxLength: 160,
  },

  /** 問い合わせ・審査用 */
  supportEmail: 'hayadrenbhg88@keio.jp',
  supportUrl: 'https://hayadrenbhg.github.io/-bareal/support.html',
  issuesUrl: 'https://github.com/hayadrenbhg/-bareal/issues',

  /**
   * App Store 提出用の公開 URL（GitHub Pages）。
   * 独自ドメイン公開後に差し替える。
   */
  legal: {
    privacyPath: '/legal/privacy',
    termsPath: '/legal/terms',
    privacyUrl: 'https://hayadrenbhg.github.io/-bareal/legal/privacy.html',
    termsUrl: 'https://hayadrenbhg.github.io/-bareal/legal/terms.html',
  },

  /** 投稿 */
  post: {
    captionMaxLength: 100,
    maxMentions: 5,
    commentMaxLength: 200,
    commentsPageSize: 20,
    maxBodyParts: 5,
    maxExercises: 8,
  },

  /** トレーニング記録。投稿の1日2回制限とは別。 */
  workout: {
    maxExercises: 12,
    maxSets: 20,
    maxWeightKg: 1500,
    maxReps: 999,
  },
} as const;

export function isAppStoreReviewAccount(input: {
  id?: string | null;
  email?: string | null;
  username?: string | null;
}): boolean {
  const review = AppConfig.reviewAccount;
  return (
    input.id === review.userId ||
    input.email?.trim().toLowerCase() === review.email ||
    input.username?.trim().toLowerCase() === review.username
  );
}
