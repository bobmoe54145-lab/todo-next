// 何か所かで使う小さな部品

import { AlertIcon } from "./Icons";

/** 入力欄の下に出す「⚠ ＋ 言葉」のお知らせ（色だけで伝えない） */
export function FieldError({ id, message }: { id: string; message: string | null }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="m-0 flex items-start gap-1.5 text-[15px] text-danger">
      <AlertIcon size={20} className="mt-px shrink-0" />
      <span>{message}</span>
    </p>
  );
}

export const inputClass =
  "h-[52px] w-full min-w-0 rounded-2xl border-[1.5px] border-line bg-white px-4 text-base text-ink placeholder:text-muted/70 aria-[invalid=true]:border-danger";

export const primaryButtonClass =
  "inline-flex h-[52px] items-center justify-center gap-2 rounded-2xl bg-accent px-5 font-bold text-white shadow-accent transition-colors hover:bg-accent-strong disabled:cursor-wait disabled:opacity-80";

export const secondaryButtonClass =
  "inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-line bg-white px-4 text-[15px] text-ink transition-colors hover:border-accent/40 hover:text-accent disabled:cursor-not-allowed disabled:text-muted disabled:hover:border-line";
