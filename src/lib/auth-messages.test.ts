import { describe, expect, it } from "vitest";
import { authErrorMessage, checkEmail, checkPassword } from "./auth-messages";

describe("checkEmail", () => {
  it("空・形の違うものを止める", () => {
    expect(checkEmail("")).toContain("入力してください");
    expect(checkEmail("abc")).toContain("形を確かめて");
    expect(checkEmail("a@b")).toContain("形を確かめて");
    expect(checkEmail(" name@example.com ")).toBeNull();
  });
});

describe("checkPassword", () => {
  it("作るときだけ8文字以上を求める", () => {
    expect(checkPassword("", "signin")).toContain("入力してください");
    expect(checkPassword("1234567", "signup")).toContain("8文字以上");
    expect(checkPassword("1234567", "signin")).toBeNull();
    expect(checkPassword("12345678", "signup")).toBeNull();
  });
});

describe("authErrorMessage", () => {
  it("Supabase のエラーの種類ごとに日常の言葉にする", () => {
    expect(authErrorMessage({ code: "invalid_credentials", message: "Invalid login credentials" })).toBe(
      "メールアドレスかパスワードが違います",
    );
    expect(authErrorMessage({ code: "over_email_send_rate_limit" })).toContain("1時間ほど");
  });
  it("つながらないときは電波の確認をうながす", () => {
    expect(authErrorMessage({ message: "Failed to fetch" })).toContain("電波");
    expect(authErrorMessage({ name: "AuthRetryableFetchError", message: "" })).toContain("電波");
  });
  it("Google が有効でないとき", () => {
    expect(authErrorMessage({ message: "Unsupported provider: provider is not enabled" })).toContain("準備中");
  });
  it("知らないエラーでも英語をそのまま出さない", () => {
    const text = authErrorMessage({ code: "something_new", message: "Something new happened" });
    expect(text).not.toMatch(/[A-Za-z]{4,}/);
  });
});
