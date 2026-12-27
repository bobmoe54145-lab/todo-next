"use client";

import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase";
import AuthScreen from "./AuthScreen";
import NewPasswordScreen from "./NewPasswordScreen";
import TodoBoard from "./TodoBoard";
import { Spinner } from "./Icons";

type AuthState =
  | { kind: "loading" }
  | { kind: "signedOut" }
  | { kind: "recovery" }
  | { kind: "signedIn"; session: Session };

/** ログインしているかどうかで、画面を切り替える */
export default function TodoApp() {
  const supabase = getSupabase();
  const [auth, setAuth] = useState<AuthState>({ kind: "loading" });

  useEffect(() => {
    if (!supabase) return;
    // 登録した時点で、いまの状態（INITIAL_SESSION）も一度届く
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") {
        setAuth({ kind: "recovery" });
      } else if (!session) {
        setAuth({ kind: "signedOut" });
      } else {
        setAuth((prev) => (prev.kind === "recovery" ? prev : { kind: "signedIn", session }));
      }
      // メールや Google から戻ってきたときの ?code=… を、アドレス欄から消す
      if (session && /[?&](code|type)=/.test(window.location.search)) {
        window.history.replaceState(null, "", window.location.pathname);
      }
    });
    return () => data.subscription.unsubscribe();
  }, [supabase]);

  if (!supabase) {
    return (
      <main className="mx-auto max-w-lg px-5 py-16">
        <h1 className="text-xl font-bold">準備がまだです</h1>
        <p className="mt-2 text-muted">
          Supabase の URL と公開用のキーが入っていません。.env.local（公開先では Vercel の環境変数）に
          NEXT_PUBLIC_SUPABASE_URL と NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY を入れてください。
        </p>
      </main>
    );
  }

  if (auth.kind === "loading") {
    return (
      <main className="flex min-h-dvh items-center justify-center gap-2 text-muted" role="status">
        <Spinner />
        読み込んでいます…
      </main>
    );
  }
  if (auth.kind === "recovery") {
    return <NewPasswordScreen supabase={supabase} onDone={() => supabase.auth.getSession().then(({ data }) => setAuth(data.session ? { kind: "signedIn", session: data.session } : { kind: "signedOut" }))} />;
  }
  if (auth.kind === "signedOut") return <AuthScreen supabase={supabase} />;
  // 人が変わったら一覧を作り直す（前の人のタスクが一瞬でも見えないように）
  return <TodoBoard key={auth.session.user.id} supabase={supabase} email={auth.session.user.email ?? ""} />;
}
