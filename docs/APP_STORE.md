# App Store 提出メモ（Be Reach）

App Store Connect にそのまま転記できる下書きです。公開前にメールアドレスと URL を実在のものへ差し替えてください。

## B. 法務・審査

### 1. プライバシーポリシー URL

アプリ内: `/legal/privacy`

Web 公開用ファイル: `docs/legal/privacy.html`

App Store Connect の Privacy Policy URL には **公開 HTTPS** が必須です。`bereach.app` が未公開なら、先に HTML をホストしてください。

公開手順の例（GitHub Pages）:

1. このリポジトリを GitHub に置く
2. Settings → Pages → Deploy from a branch
3. `/docs` を公開フォルダにする
4. 公開後の URL を App Store Connect と `constants/config.ts` の `legal.privacyUrl` / `legal.termsUrl` に入れる

公開中:

- プライバシー: `https://hayadrenbhg.github.io/-bareal/legal/privacy.html`
- 利用規約: `https://hayadrenbhg.github.io/-bareal/legal/terms.html`

独自ドメイン後の例: `https://bereach.app/legal/privacy`

### 2. 利用規約 URL

アプリ内: `/legal/terms`

Web 公開用ファイル: `docs/legal/terms.html`

- 公開中: `https://hayadrenbhg.github.io/-bareal/legal/terms.html`

### 3. アプリ内導線

- ログイン / 新規登録画面
- プロフィール編集画面

### 4. App Privacy（Nutrition Labels）申告案

収集するデータ（いずれも第三者への広告販売はしない）:

| カテゴリ | データ | 用途 | リンク済みか |
|---|---|---|---|
| 連絡先情報 | メールアドレス | アプリ機能（ログイン） | はい（アカウント） |
| 連絡先情報 | 氏名（表示名） | アプリ機能 | はい |
| 健康とフィットネス | フィットネス（トレーニング記録・部位・種目） | アプリ機能 | はい |
| 健康とフィットネス | その他の健康データ（任意の身長・体重） | アプリ機能 | はい |
| 写真またはビデオ | 写真 | アプリ機能（投稿・アバター） | はい |
| 閲覧履歴 | ユーザーコンテンツ（投稿・コメント） | アプリ機能 | はい |
| 識別子 | ユーザー ID | アプリ機能 | はい |
| 使用状況データ | 製品操作（投稿日時など） | アプリ機能 | はい |
| 診断 | クラッシュデータ（導入時） | アプリの機能性 | いいえ |

トラッキング（ATT）は現時点で行いません。`NSUserTrackingUsageDescription` は不要です。

年齢: 13+（子供向けではない）

### 5. アカウント削除

プロフィール編集 → 「アカウントを削除」  
確認ダイアログ 2 回 → `delete_own_account` RPC で auth ユーザーと関連データを削除

### 6. 審査用デモアカウント

App Store Connect の App Review Information に記入する。審査が終わるまで削除しない。

ログイン用のメールアドレスとパスワードは、App Store Connect の App Review Information にだけ置く。このリポジトリには書かない。

審査用はユーザー名 `formereview`。友達役はユーザー名 `formefriend`（表示名 友達サンプル）。ホームに相手の投稿を出すためで、審査メモのログイン先にはしない。

### 7. 審査メモ（Review Notes）

App Review Information の Notes に貼る。

```text
Forme is a friends-only fitness SNS. Sign in with the demo account in App Review Information.

Login:
1. Log out if a session is already open: Profile tab → 「プロフィールを編集」 → 「ログアウト」.
2. On the login screen, the terms summary is visible before sign-in. It states zero tolerance for objectionable content, pre-submit filtering, report, block, 24-hour removal, and the support email.
3. Open 「利用規約」 and scroll to section 5. Return, check the agreement box, then enter the demo email and password. 「ログイン」 stays disabled until the box is checked.
4. Home shows @formefriend's post. The demo user also has their own post. For this demo account, Home is not limited to the last 24 hours.

Report and block:
- On Home, tap 「通報」 or 「ブロック」 to the right of @formefriend's username. A long-press is not required. The same buttons appear on the post detail screen and on that friend's profile.
- Report opens an in-app dialog, including on iPad. Enter a reason and tap 「送信する」.
- Block removes that user's posts from Home immediately and stores a report for the developer.
- Your own posts do not show these buttons.

Account deletion:
- Open the Profile tab (rightmost).
- Tap 「プロフィールを編集」.
- Tap 「アカウントを削除」, then confirm twice with 「削除する」.
- This permanently deletes the account and associated data. Please use this only if you need to verify deletion, because it removes the demo login.

Legal:
- Privacy Policy: https://hayadrenbhg.github.io/-bareal/legal/privacy.html
- Terms of Service: https://hayadrenbhg.github.io/-bareal/legal/terms.html
- Support: https://hayadrenbhg.github.io/-bareal/support.html

Push notifications are optional. The app does not prompt for notification permission at login.
The app does not track users and does not use non-exempt encryption (ITSAppUsesNonExemptEncryption = false).
```

## C. ストア掲載文（下書き）

App Store Connect のバージョン 1.0 に貼る。アプリ名は Forme。

- カテゴリ: ヘルスケア／フィットネス（サブ: ソーシャルネットワーキング）
- 年齢: 13+
- 著作権: `2026 hayase nakamura`
- サポート URL: `https://hayadrenbhg.github.io/-bareal/support.html`
- マーケティング URL: `https://hayadrenbhg.github.io/-bareal/legal/`
- プライバシーポリシー URL: `https://hayadrenbhg.github.io/-bareal/legal/privacy.html`

### サブタイトル（30文字以内）

```text
友達と共有するジムSNS
```

### 説明文

```text
Forme は、友達とトレーニングを共有するジム SNS です。

その日のトレーニングを写真と一緒に投稿し、部位・種目・重量を記録できます。友達の投稿にリアクションやコメントを送れます。マイページでは、トレーニングした日と鍛えた部位を見返せます。

・1日2回までの投稿
・友達だけのフィード
・リアクションとコメント
・招待リンクとQRで友達追加
・週の目標
・プロフィールからアカウント削除
```

### プロモーション用テキスト（170文字以内）

```text
友達と筋トレを共有して、習慣を続けよう。写真投稿、部位の記録、週の目標。
```

### キーワード（100文字以内）

```text
筋トレ,ジム,トレーニング,SNS,習慣,ワークアウト,フィットネス,友達,記録,部位
```

## D. バージョン運用

- ユーザーに見える版: `app.json` の `expo.version`（いま `1.0.0`）
- ビルド番号: EAS の remote + production の `autoIncrement`
- ストア提出のたびに `1.0.0` → `1.0.1` のように `version` を上げる

## E. 本番方針

- Auth: 開発中はメール確認 OFF 可。ストア提出時は ON を推奨。審査用アカウントは確認済みにしておく
- Storage: `avatars` / `posts` は公開読み取り、書き込みは本人フォルダのみ
- 問い合わせ: `https://hayadrenbhg.github.io/-bareal/support.html`
