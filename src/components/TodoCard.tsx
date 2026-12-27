"use client";

import { useState, type FormEvent } from "react";
import { checkTitle, type Todo } from "@/lib/todos";
import { CheckIcon, PencilIcon, TrashIcon } from "./Icons";
import { FieldError } from "./ui";

type Props = {
  todo: Todo;
  stripe: string;
  editing: boolean;
  onToggle: () => void;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onRename: (title: string) => void;
  onRemove: () => void;
};

/** タスク1件のカード */
export default function TodoCard({ todo, stripe, editing, onToggle, onStartEdit, onCancelEdit, onRename, onRemove }: Props) {
  return (
    <li
      className={`card-lift flex min-h-16 items-center gap-1 rounded-[18px] border border-line border-l-[6px] py-2 pr-1.5 pl-1 shadow-card ${
        todo.done ? "bg-white/65" : "bg-white"
      }`}
      style={{ borderLeftColor: stripe }}
    >
      {editing ? (
        <EditForm todo={todo} onSave={onRename} onCancel={onCancelEdit} />
      ) : (
        <>
          <button
            type="button"
            onClick={onToggle}
            aria-pressed={todo.done}
            aria-label={todo.done ? `「${todo.title}」を未完了に戻す` : `「${todo.title}」を完了にする`}
            className="group flex size-12 shrink-0 items-center justify-center rounded-full"
          >
            <span
              className={`flex size-[30px] items-center justify-center rounded-full border-2 transition-colors ${
                todo.done
                  ? "check-pop border-accent bg-accent text-white shadow-[0_4px_10px_rgb(31_111_209/0.35)]"
                  : "border-[#a7b2c2] bg-white group-hover:border-accent"
              }`}
            >
              {todo.done && <CheckIcon size={18} strokeWidth={3} />}
            </span>
          </button>
          <span
            className={`min-w-0 flex-1 py-1 [overflow-wrap:anywhere] ${todo.done ? "text-muted line-through" : "text-ink"}`}
          >
            {todo.title}
          </span>
          <button
            type="button"
            onClick={onStartEdit}
            aria-label={`「${todo.title}」を編集`}
            className="flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-accent-soft text-accent transition-colors hover:bg-[#d3e5fb]"
          >
            <PencilIcon size={19} />
          </button>
          <button
            type="button"
            onClick={onRemove}
            aria-label={`「${todo.title}」を削除`}
            className="ml-1 flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-[#f1f3f6] text-[#5b6270] transition-colors hover:bg-[#e5e8ee]"
          >
            <TrashIcon size={19} />
          </button>
        </>
      )}
    </li>
  );
}

function EditForm({ todo, onSave, onCancel }: { todo: Todo; onSave: (title: string) => void; onCancel: () => void }) {
  const [text, setText] = useState(todo.title);
  const [error, setError] = useState<string | null>(null);
  const errorId = `edit-error-${todo.id}`;

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const checked = checkTitle(text);
    if (!checked.ok) {
      setError(checked.message);
      return;
    }
    if (checked.title === todo.title) onCancel();
    else onSave(checked.title);
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-1 flex-col gap-1.5 py-0.5 pr-1 pl-2">
      <div className="flex flex-wrap gap-2">
        <input
          // 編集を始めたら、すぐ打てるようにする
          autoFocus
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setError(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") onCancel();
          }}
          aria-label="やることの文字を直す"
          aria-invalid={!!error}
          aria-describedby={error ? errorId : undefined}
          className="h-12 min-w-0 flex-[1_1_200px] rounded-xl border-2 border-accent bg-white px-3 text-base"
        />
        <div className="flex gap-2">
          <button type="submit" className="h-12 rounded-xl bg-accent px-[18px] font-bold text-white hover:bg-accent-strong">
            保存
          </button>
          <button type="button" onClick={onCancel} className="h-12 rounded-xl border border-line bg-white px-4">
            やめる
          </button>
        </div>
      </div>
      <FieldError id={errorId} message={error} />
    </form>
  );
}
