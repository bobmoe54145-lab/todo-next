# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## 作業ルール

共通ルールは `~/dev-knowledge/standards/` にある。ここにはこのプロジェクト固有のことだけ書く。

## Project Status

「ToDo」— ログインして使う ToDo リストの Web アプリ（スクールの課題1）。今は本人がスマホで使い、いずれ複数人で共有する。
期日なし。納得いくものができたら提出する。前回の motto（~/Documents/todo）より高品質にするのが目標。
（このフォルダは最初ランディングページ用に初期化したが、2026-12 に ToDo アプリへ作り替えると決めた）

決まったこと（2026-12-27）：
- 課題の必須：追加・完了マーク・削除、ブラウザを閉じても残る、UI/UX 5つの落とし穴への対策、GitHub＋Vercel で公開 URL
- ログイン：メールアドレス＋パスワード、Google（Google は準備ができたら足す）
- データ：Supabase。確認用と本番の2プロジェクトに分ける。タスクは「リスト」に入れ、リストに参加者をひもづける（共有を足すときに移し替えないため）。読み書きは参加者だけ（RLS）
- 完了は左の丸を押す（スワイプなし）。音声入力は入れない
- 見た目：画面の見本 https://claude.ai/artifact/Nte1m3RLosPqL6cMM32vzV の「案A：空色」。アクセント #1F6FD1、背景 #EEF5FD、淡いにじみ・浮いた板・角丸カード＋淡い色の帯・日付カード・進み具合の輪。削除は赤にしない（灰色）
- 5つの落とし穴：文字 15〜16px 以上、押す所 44px 以上、保存中・ログイン中はくるくる、日常語のラベル、完了は印＋取り消し線（色だけにしない）
- GitHub は公開の予定

作る順番：
1. 段階1：ログイン、追加・完了・削除（元に戻す）・編集、表示の切り替え、進み具合、スマホ／パソコン幅、公開（未着手）
2. 段階2：期日、カレンダー（月の表示→その日の一覧）、ドラッグで日付を移動（motto の作りを下敷き）
3. 段階3：共有（リストに人を招待）
4. あとで：ホーム画面に追加（PWA）、通知

公開先：未定（Vercel）
GitHub：未作成（公開の予定）

## Commands

- `npm run dev` — 開発サーバー（http://localhost:3000）
- `npm run build` — 本番用ビルド
- `npm run lint` — ESLint

## Architecture

- Next.js 16（App Router）+ TypeScript + Tailwind CSS v4、`src/` ディレクトリ構成、import の別名 `@/*` → `src/*`
- ページ本体：`src/app/page.tsx`、共通の枠とメタ情報：`src/app/layout.tsx`、全体の CSS：`src/app/globals.css`
- Next.js 16 は以前と違う所があるので、書く前に `node_modules/next/dist/docs/` を読む（AGENTS.md）

## ハマりどころ

- フォルダ名「設定」が日本語なので `create-next-app .` は npm の名前の制限で使えない。別の場所に `landing-page` という名前で作って中身を移した（package.json の name は `landing-page`）。
