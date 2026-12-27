"use client";

import { useState, type FormEvent } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { authErrorMessage, checkEmail, checkPassword, PASSWORD_MIN } from "@/lib/auth-messages";
import { googleLoginEnabled } from "@/lib/supabase";
import { LogoMark, MailIcon, Spinner } from "./Icons";
import { FieldError, inputClass, primaryButtonClass } from "./ui";

type Mode = "signin" | "signup" | "forgot";
type Busy = null | "email" | "google";

/** ログイン・アカウントを作る・パスワードを忘れたとき */
export default function AuthScreen({ supabase }: { supabase: SupabaseClient }) {
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string | null; password?: string | null; form?: string | null }>({});
  const [busy, setBusy] = useState<Busy>(null);
  // メールを送ったあとの案内（確認メール・再設定メール）
  const [sent, setSent] = useState<null | "confirm" | "reset">(null);

  const switchMode = (next: Mode) => {
    setMode(next);
    setErrors({});
    setSent(null);
  };

  const redirectTo = () => window.location.origin;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const emailError = checkEmail(email);
    const passwordError = mode === "forgot" ? null : checkPassword(password, mode);
    setErrors({ email: emailError, password: passwordError });
    if (emailError || passwordError) return;

    setBusy("email");
    try {
      const address = email.trim();
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email: address, password });
        if (error) setErrors({ form: authErrorMessage(error) });
        // うまくいけば、上の TodoApp がログインに気づいて一覧に切り替える
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: address,
          password,
          options: { emailRedirectTo: redirectTo() },
        });
        if (error) setErrors({ form: authErrorMessage(error) });
        else if (!data.session) setSent("confirm");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(address, { redirectTo: redirectTo() });
        if (error) setErrors({ form: authErrorMessage(error) });
        else setSent("reset");
      }
    } catch (err) {
      setErrors({ form: authErrorMessage(err as Error) });
    } finally {
      setBusy(null);
    }
  }

  async function onGoogle() {
    if (busy) return;
    setBusy("google");
    setErrors({});
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: redirectTo() },
    });
    // うまくいくと Google の画面へ移るので、ここに戻るのは失敗したときだけ
    if (error) {
      setErrors({ form: authErrorMessage(error) });
      setBusy(null);
    }
  }

  const title = mode === "signup" ? "アカウントを作る" : mode === "forgot" ? "パスワードを決め直す" : "ログイン";
  const submitLabel =
    busy === "email"
      ? mode === "signup"
        ? "アカウントを作っています…"
        : mode === "forgot"
          ? "送っています…"
          : "ログインしています…"
      : mode === "signup"
        ? "アカウントを作る"
        : mode === "forgot"
          ? "再設定のメールを送る"
          : "ログイン";

  return (
    <main className="flex min-h-dvh items-start justify-center px-4 py-8 sm:items-center sm:py-12">
      <div className="w-full max-w-[400px] rounded-[26px] border border-line bg-white/90 px-[22px] py-7 shadow-frame backdrop-blur-md sm:px-8 sm:py-9">
        <div className="flex items-center gap-2.5">
          <LogoMark size={40} />
          <span className="text-2xl font-bold tracking-wide">ToDo</span>
        </div>
        <h1 className="mt-5 mb-4 text-[22px] font-bold">{title}</h1>

        {sent ? (
          <SentNotice
            kind={sent}
            email={email.trim()}
            onBack={() => switchMode("signin")}
          />
        ) : (
          <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3.5">
            {googleLoginEnabled && mode !== "forgot" && (
              <>
                <button
                  type="button"
                  onClick={onGoogle}
                  disabled={busy !== null}
                  className="inline-flex h-[52px] items-center justify-center gap-2.5 rounded-2xl border-[1.5px] border-line bg-white font-medium text-ink transition-colors hover:border-accent/40 disabled:cursor-wait"
                >
                  {busy === "google" && <Spinner />}
                  {busy === "google" ? "Google に移動しています…" : "Google でログイン"}
                </button>
                <div className="flex items-center gap-3 text-[15px] text-muted">
                  <span className="h-px flex-1 bg-line" />
                  または
                  <span className="h-px flex-1 bg-line" />
                </div>
              </>
            )}

            {mode === "forgot" && (
              <p className="m-0 text-[15px] text-muted">
                登録したメールアドレスに、パスワードを決め直すためのリンクを送ります。
              </p>
            )}

            <div className="flex flex-col gap-1.5">
              <label htmlFor="email" className="font-medium">
                メールアドレス
              </label>
              <input
                id="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="例：name@example.com"
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? "email-error" : undefined}
                className={inputClass}
              />
              <FieldError id="email-error" message={errors.email ?? null} />
            </div>

            {mode !== "forgot" && (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="password" className="font-medium">
                  パスワード
                </label>
                <div className="flex gap-2">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={mode === "signup" ? "new-password" : "current-password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === "signup" ? `${PASSWORD_MIN}文字以上` : undefined}
                    aria-invalid={!!errors.password}
                    aria-describedby={errors.password ? "password-error" : undefined}
                    className={inputClass}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-pressed={showPassword}
                    aria-label={showPassword ? "パスワードを隠す" : "パスワードを表示する"}
                    className="h-[52px] w-[72px] shrink-0 rounded-2xl border-[1.5px] border-line bg-white text-[15px] text-ink"
                  >
                    {showPassword ? "隠す" : "表示"}
                  </button>
                </div>
                <FieldError id="password-error" message={errors.password ?? null} />
              </div>
            )}

            <FieldError id="form-error" message={errors.form ?? null} />

            <button type="submit" disabled={busy !== null} className={`${primaryButtonClass} mt-1`}>
              {busy === "email" && <Spinner />}
              {submitLabel}
            </button>

            {mode === "signin" && (
              <button
                type="button"
                onClick={() => switchMode("forgot")}
                className="min-h-11 self-center text-[15px] text-accent underline underline-offset-4"
              >
                パスワードを忘れたとき
              </button>
            )}

            <div className="my-1 h-px bg-line" />
            <p className="m-0 text-center text-[15px] text-muted">
              {mode === "signin" ? "はじめて使う方" : "アカウントをお持ちの方"}
            </p>
            <button
              type="button"
              onClick={() => switchMode(mode === "signin" ? "signup" : "signin")}
              className="h-12 rounded-2xl border-[1.5px] border-accent font-bold text-accent transition-colors hover:bg-accent-soft"
            >
              {mode === "signin" ? "アカウントを作る" : "ログインする"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}

function SentNotice({ kind, email, onBack }: { kind: "confirm" | "reset"; email: string; onBack: () => void }) {
  return (
    <div role="status" className="flex flex-col gap-4">
      <div className="flex items-start gap-3 rounded-2xl bg-accent-soft p-4">
        <MailIcon size={26} className="mt-0.5 shrink-0 text-accent" />
        <div className="text-[15px]">
          <p className="m-0 font-bold">{email} にメールを送りました</p>
          <p className="m-0 mt-1">
            {kind === "confirm"
              ? "メールの中のリンクを押すと、アカウントができあがります。そのあとログインしてください。"
              : "メールの中のリンクを押すと、新しいパスワードを決める画面が開きます。"}
          </p>
          <p className="m-0 mt-1 text-muted">届かないときは、迷惑メールのフォルダも見てください。</p>
        </div>
      </div>
      <button type="button" onClick={onBack} className="h-12 rounded-2xl border-[1.5px] border-accent font-bold text-accent">
        ログインの画面に戻る
      </button>
    </div>
  );
}
