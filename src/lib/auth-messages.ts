// ログインまわりのエラーを、日常の言葉に置き換える

export type AuthMode = "signin" | "signup";

export const PASSWORD_MIN = 8;

export function checkEmail(email: string): string | null {
  const value = email.trim();
  if (!value) return "メールアドレスを入力してください";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    return "メールアドレスの形を確かめてください（例：name@example.com）";
  }
  return null;
}

export function checkPassword(password: string, mode: AuthMode): string | null {
  if (!password) return "パスワードを入力してください";
  if (mode === "signup" && password.length < PASSWORD_MIN) {
    return `パスワードは${PASSWORD_MIN}文字以上にしてください`;
  }
  return null;
}

type ErrorLike = { code?: string; message?: string; name?: string } | null | undefined;

const BY_CODE: Record<string, string> = {
  invalid_credentials: "メールアドレスかパスワードが違います",
  email_not_confirmed: "メールの確認がまだです。届いたメールのリンクを押してから、ログインしてください",
  user_already_exists: "このメールアドレスはすでに登録されています。ログインしてください",
  email_exists: "このメールアドレスはすでに登録されています。ログインしてください",
  weak_password: "パスワードが簡単すぎます。8文字以上で、英字と数字をまぜてください",
  same_password: "今と同じパスワードです。別のパスワードにしてください",
  email_address_invalid: "このメールアドレスは使えません。別のメールアドレスをお試しください",
  validation_failed: "メールアドレスの形を確かめてください（例：name@example.com）",
  over_email_send_rate_limit: "メールを送れる回数の上限に達しました。1時間ほど待ってから、もう一度お試しください",
  over_request_rate_limit: "続けて何度も送られました。少し待ってから、もう一度お試しください",
  signup_disabled: "今は新しいアカウントを作れません",
  provider_disabled: "Google でのログインは、まだ準備中です",
};

export function authErrorMessage(error: ErrorLike): string {
  if (!error) return "うまくいきませんでした。少し待ってから、もう一度お試しください";
  if (error.code && BY_CODE[error.code]) return BY_CODE[error.code];
  const message = error.message ?? "";
  if (/fetch|network|Load failed/i.test(message) || error.name === "AuthRetryableFetchError") {
    return "つながりませんでした。電波を確かめて、もう一度お試しください";
  }
  if (/provider is not enabled/i.test(message)) return BY_CODE.provider_disabled;
  return "うまくいきませんでした。少し待ってから、もう一度お試しください";
}
