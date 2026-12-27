"use client";

import { useState, type FormEvent } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { authErrorMessage, checkPassword, PASSWORD_MIN } from "@/lib/auth-messages";
import { LogoMark, Spinner } from "./Icons";
import { FieldError, inputClass, primaryButtonClass } from "./ui";

/** 再設定のメールのリンクから開いたときの「新しいパスワードを決める」画面 */
export default function NewPasswordScreen({ supabase, onDone }: { supabase: SupabaseClient; onDone: () => void }) {
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const problem = checkPassword(password, "signup");
    setError(problem);
    if (problem) return;
    setBusy(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (updateError) setError(authErrorMessage(updateError));
    else onDone();
  }

  return (
    <main className="flex min-h-dvh items-start justify-center px-4 py-8 sm:items-center">
      <form
        onSubmit={onSubmit}
        noValidate
        className="flex w-full max-w-[400px] flex-col gap-3.5 rounded-[26px] border border-line bg-white/90 px-[22px] py-7 shadow-frame sm:px-8"
      >
        <div className="flex items-center gap-2.5">
          <LogoMark size={40} />
          <span className="text-2xl font-bold tracking-wide">ToDo</span>
        </div>
        <h1 className="mt-3 mb-1 text-[22px] font-bold">新しいパスワードを決める</h1>
        <label htmlFor="new-password" className="font-medium">
          新しいパスワード
        </label>
        <div className="flex gap-2">
          <input
            id="new-password"
            type={show ? "text" : "password"}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={`${PASSWORD_MIN}文字以上`}
            aria-invalid={!!error}
            aria-describedby={error ? "new-password-error" : undefined}
            className={inputClass}
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            aria-pressed={show}
            aria-label={show ? "パスワードを隠す" : "パスワードを表示する"}
            className="h-[52px] w-[72px] shrink-0 rounded-2xl border-[1.5px] border-line bg-white text-[15px]"
          >
            {show ? "隠す" : "表示"}
          </button>
        </div>
        <FieldError id="new-password-error" message={error} />
        <button type="submit" disabled={busy} className={primaryButtonClass}>
          {busy && <Spinner />}
          {busy ? "保存しています…" : "このパスワードにする"}
        </button>
      </form>
    </main>
  );
}
