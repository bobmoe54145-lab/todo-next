# ToDo

ログインして使う ToDo リストの Web アプリです。やることをカードで並べ、今日どれだけ終わったかを輪のグラフで表示します。

## できること

- メールアドレス＋パスワードでログイン（アカウントを作る・パスワードの再設定も）
- やることの追加・完了（左の丸を押す）・文字の編集・削除
- 削除したものは数秒のあいだ「元に戻す」で戻せる
- 表示の切り替え（すべて／未完了／完了）、完了したものをまとめて消す
- 今日の日付カードと、終わった割合の表示
- データは Supabase に保存されるので、ブラウザを閉じても、別の端末からでも同じ内容が見られる

## しくみ

- 画面：Next.js 16（App Router）+ TypeScript + Tailwind CSS v4。画面はブラウザの中だけで動く（`src/components/TodoApp.tsx` がログインの状態で画面を切り替える）
- データとログイン：Supabase（`@supabase/supabase-js`）
- 守り：データベースの「参加者だけが読み書きできる」決まり（RLS）。テーブルと決まりは `supabase/migrations/0001_init.sql`
- データの形：タスク（todos）は「リスト」（lists）に入り、リストの参加者（list_members）だけが読み書きできる。今は1人1つのリスト。あとで共有を足すときは参加者を足すだけで済む
- 削除は「削除した日時」を入れるだけ（元に戻すときは空に戻す）

## 開発

```sh
npm install
cp .env.example .env.local   # Supabase の URL と公開用のキーを入れる
npm run dev                  # http://localhost:3000
```

| コマンド | 内容 |
| --- | --- |
| `npm run dev` | 開発サーバー |
| `npm test` | 計算のテスト（Vitest） |
| `npm run typecheck` | 型のチェック |
| `npm run lint` | コードのチェック |
| `npm run build` | 本番用のビルド |

### Supabase の準備

1. プロジェクトを作る（確認用と本番用は分ける）
2. SQL Editor で `supabase/migrations/0001_init.sql` を流す
3. Authentication → Sign In / Providers → Email でパスワードの最低文字数を 8 にする（確認用では Confirm email をオフにしてよい。本番ではオン）
4. Project Settings → API Keys の URL と Publishable key を `.env.local`（本番は Vercel の環境変数）に入れる

## 公開

Vercel（予定）。
