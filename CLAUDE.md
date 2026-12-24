# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## 作業ルール

共通ルールは `~/dev-knowledge/standards/` にある。ここにはこのプロジェクト固有のことだけ書く。

## Project Status

シンプルなランディングページ（内容・対象はこれから決める）。

作る順番：
1. プロジェクトの初期化（完了 2026-12-24）
2. 要件の確認（何の LP か・載せる内容・見た目）
3. ページの実装と、スマホ幅・パソコン幅での確認
4. 公開（Vercel を予定）

公開先：未定
GitHub：未作成（公開／非公開は未定）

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
