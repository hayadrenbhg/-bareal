# Claude Code

このアプリの開発は Claude Code が続ける。コードを書く前に @AGENTS.md を読む。Expo の実装前には、そこに書いてある SDK 57 のドキュメントを読む。

作業場所はこのリポジトリ。秘密情報は git に入っていない `.env` にある。`.env` は読んで使ってよい。キー、審査用パスワード、サービスロールキーは返信やコミットに書かない。`.env` が無いときは `.env.example` の2つをユーザーに確認し、値をこちらから作らない。

`.claude/settings.json` で Expo 公式プラグイン `expo@claude-plugins-official` を有効にしている。新しいネイティブモジュールは、Expo Go（SDK 57）で動かなくなる理由がなければ足さない。

コミットと push は、ユーザーが明示したときだけ行う。
