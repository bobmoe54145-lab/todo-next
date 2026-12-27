"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Supabase への接続（ブラウザの中だけで使う）
// URL と公開用のキーは .env.local（本番は Vercel の環境変数）に入れる。どちらも画面に出てよい値。
// 本当に守られているのは、データベース側の「参加者だけが読み書きできる」決まり（supabase/migrations）。

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (!url || !key) return null;
  if (!client) {
    client = createClient(url, key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: "pkce",
      },
    });
  }
  return client;
}

/** Google でのログインを画面に出すか（Google Cloud の準備ができたら true にする） */
export const googleLoginEnabled = process.env.NEXT_PUBLIC_ENABLE_GOOGLE_LOGIN === "true";
