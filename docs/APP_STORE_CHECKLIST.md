# App Store チェックリスト（Be Reach）

Apple Developer 登録は後回し。コードと公開ページで進められるものから消化する。

## A. アカウント・契約

- [ ] Apple Developer Program 登録（年額）← 後回し
- [ ] Apple Developer と Expo / EAS アカウント連携 ← 後回し
- [ ] App Store Connect でアプリ新規作成 ← 後回し
- [x] Bundle ID 確定: `com.bereach.app`（`app.json`）

## B. 法務・審査必須

- [x] プライバシーポリシーを Web 公開  
      `https://hayadrenbhg.github.io/-bareal/legal/privacy.html`
- [x] 利用規約を Web 公開  
      `https://hayadrenbhg.github.io/-bareal/legal/terms.html`
- [x] アプリ内からポリシー / 規約へ遷移できる
- [x] App Privacy（Nutrition Labels）の申告内容を決める（`docs/APP_STORE.md`）
- [x] アカウント削除をアプリ内で実装
- [ ] 審査用デモアカウント（メール / パスワード）を用意 ← アプリで手動作成
- [x] 通報・ブロックがある旨を審査メモに記載
- [ ] App Store Connect に Privacy Policy URL を貼る ← Developer 後

## C. 本番ビルド・提出

- [ ] EAS `production` に `EXPO_PUBLIC_SUPABASE_*` を登録
- [ ] `eas build --platform ios --profile production` 成功
- [ ] TestFlight で実機確認
- [ ] App Store 用スクリーンショット
- [x] アプリ説明文・キーワード・カテゴリ・年齢制限の下書き（`docs/APP_STORE.md`）
- [x] サポート URL / マーケティング URL の下書き
- [ ] `eas submit` または App Store Connect から提出
- [ ] 審査結果対応

## D. 権限・設定

- [x] カメラ権限文言の最終確認
- [x] 写真ライブラリ権限文言の最終確認
- [x] 通知権限文言の確認（iOS はシステムダイアログ。用途文言を Info.plist に追加）
- [x] 使わない権限を削除（マイク / ストレージ書き込み）
- [ ] アイコン / スプラッシュの最終版 ← デザイン差し替え待ち
- [x] バージョン番号・ビルド番号の運用ルール決め

## E. バックエンド・運用

- [ ] 本番 Supabase の Migration をすべて適用（特に `20240913000000_delete_own_account.sql`）
- [x] Auth（メール確認）の本番方針を決定
- [x] Storage（avatars / posts）の RLS・公開設定をコード上確認
- [ ] 日次イベント Edge Function の本番デプロイ
- [ ] Push 送信用 Edge Function + Cron の本番化
- [ ] APNs キーを EAS / Apple に設定 ← Developer 後
- [x] 障害時の問い合わせ先（サポートページ）

## F. 公開後の体験

- [ ] 招待用ドメイン取得
- [ ] Universal Links
- [ ] `https://.../invite/...` がアプリを開ける
- [ ] production チャンネル向け EAS Update
- [ ] クラッシュ監視の導入検討

## G. 提出直前の動作確認

実機で通す。いまは対象外。
