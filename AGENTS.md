# Forme（リポジトリ名 be-reach）

クラウドを含む次の開発者は、コードを書く前にこのファイルを読む。Expo の実装前には https://docs.expo.dev/versions/v57.0.0/ の該当ページを読む。ストア版 Expo Go が SDK 57 のため、このプロジェクトも SDK 57 のままにする。

## 製品

表示名は Forme。友達だけの筋トレ SNS。日本語 UI。週の開始は月曜、日付は Asia/Tokyo。

ループは TRAIN → RECORD → SHARE → MOTIVATE → TRAIN。Workout は記録、Post は写真付きの共有で、別物。投稿しなくても記録は残る。投稿を消しても記録は残る（`post_id` は ON DELETE SET NULL）。記録を消しても投稿は残る。

中央タブはトレーニング開始。カメラは記録を投稿する画面 `app/workout/share.tsx` にある。許可ボタンは「続ける」、拒否後は「設定を開く」。「カメラを許可」とは書かない。

## 実行

```bash
npm install
npm test
npx expo start
```

ローカルの `.env` は git に入れない。`.env.example` の2つだけを置く。

- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_ANON_KEY`

本番の値は EAS の production environment にある。サービスロールキーはクライアントに置かない。 anon key もログや返信に書かない。審査用パスワードは App Store Connect の App Review Information にだけあり、リポジトリには書かない。

Supabase プロジェクト ref は `uhzouvrzmbkmsronngus`。マイグレーションは `supabase/migrations` をファイル名順に適用する。`20241011000000_workout_sessions.sql` は Workout を投稿から分ける。適用済みかどうかは SQL を見るまで断定しない。

## 守る仕様

- 総負荷量は `weightKg × reps`。重量がないセットは 0。比較対象（バイク、乗用車、トラック、旅客機）は `total_volume` からその場で計算し、データベースには保存しない。基準値は `constants/weightComparisons.ts`。車種名は出さない。
- 1日2投稿は Post だけ。Workout には適用しない。
- ホームは直近24時間。審査用アカウントだけ `isAppStoreReviewAccount` で期間を外している。
- 投稿・コメント・プロフィールの公開文は `utils/content-filter.ts` で送信前に拒否する。
- 他人の投稿には「通報」「ブロック」を名前の横に出す。iPad ではシステムダイアログに頼らず、`components/moderation/PostModerationActions.tsx` の画面内ダイアログを使う。ブロックはホームから即座に外し、運営向けの通報も残す。
- ログインと新規登録は、利用規約への同意まで進めない。規約本文は `constants/legal.ts`。公開用 HTML は `docs/legal/`。
- 新しいネイティブモジュールや重いアニメーションライブラリは、Expo Go 互換を崩す理由がなければ足さない。歩数、カロリー、心拍は作らない。

## ストア

- Bundle ID `com.bereach.app`。ASC app `6816818516`。Apple Team `C3H7FNJ896`。
- EAS project `e55b41b0-1d46-4839-93e5-63364f25f10b`。owner `hayasehahaha`。production チャンネル。`eas.json` の production は `environment: production`。
- 2026-10-31 時点で、ビルド 1.0.0 (6) を App Store Connect にアップロード済み。ガイドライン 1.2 の再審査には、このビルドと実機の画面収録が必要。古いビルドは選ばない。
- 使用許諾は Apple の標準 EULA ではなく、`docs/legal/terms.html` と同じ本文を App Store Connect のアプリ情報 → 使用許諾契約へプレーンテキストで入れる。URL だけでは足りない。
- 公開ページは GitHub Pages。`docs/legal/terms.html` と `docs/legal/privacy.html` を push すると、Pages の設定次第で公開側も更新される。

## コマンド

未コミットの変更をストア用ビルドに含めるときは `EAS_NO_VCS=1` を付ける。コミット済みだけを出すと、手元の JavaScript が欠ける。

```bash
npx eas-cli@24.8.0 update --channel production --environment production --non-interactive
npx eas-cli@24.8.0 build --platform ios --profile production --auto-submit --non-interactive
```

`eas build` に `--environment` フラグはない。環境は `eas.json` の `environment` で渡す。

## 既知の型エラー

`services/posts.service.ts` の `post_comments` は、`types/database.ts` の Relationships が空なため `tsc` が2件失敗する。今回の作業で触っていなければ、その2件は既存のまま残してよい。
