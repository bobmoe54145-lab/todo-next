"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import * as api from "@/lib/todo-api";
import {
  checkTitle,
  cheerOf,
  dateParts,
  filterTodos,
  progressOf,
  restoreTodos,
  sortTodos,
  stripeMap,
  type Filter,
  type Todo,
} from "@/lib/todos";
import TodoCard from "./TodoCard";
import { CheckIcon, ClipboardIcon, LogoMark, LogoutIcon, PlusIcon, Spinner, TrashIcon } from "./Icons";
import { FieldError, inputClass, primaryButtonClass, secondaryButtonClass } from "./ui";

type Toast = { id: number; message: string; tone: "info" | "error"; action?: { label: string; run: () => void } };

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "すべて" },
  { key: "open", label: "未完了" },
  { key: "done", label: "完了" },
];

const SAVE_ERROR = "保存できませんでした。電波を確かめて、もう一度お試しください";

// 今日の日付（端末の時計）。日付が変わったら、1分以内に表示も変わる
function subscribeClock(onChange: () => void) {
  const timer = setInterval(onChange, 60_000);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", onChange);
  };
}
function fromKey(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}
function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export default function TodoBoard({ supabase, email }: { supabase: SupabaseClient; email: string }) {
  const [listId, setListId] = useState<string | null>(null);
  const [todos, setTodos] = useState<Todo[]>([]);
  const [load, setLoad] = useState<"loading" | "ready" | "error">("loading");
  const [reloadKey, setReloadKey] = useState(0);
  const [filter, setFilter] = useState<Filter>("all");
  const [draft, setDraft] = useState("");
  const [draftError, setDraftError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pending, setPending] = useState(0);
  const [savedFlash, setSavedFlash] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const savedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const toastSeq = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const today = useSyncExternalStore(subscribeClock, todayKey, () => null);

  // 最初に、自分のリストとタスクを読み込む
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const id = await api.ensureDefaultList(supabase);
        const rows = await api.fetchTodos(supabase, id);
        if (cancelled) return;
        setListId(id);
        setTodos(sortTodos(rows));
        setLoad("ready");
      } catch {
        if (!cancelled) setLoad("error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [supabase, reloadKey]);

  useEffect(
    () => () => {
      clearTimeout(savedTimer.current);
      clearTimeout(toastTimer.current);
    },
    [],
  );

  const showToast = useCallback((t: Omit<Toast, "id">) => {
    const id = ++toastSeq.current;
    setToast({ ...t, id });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(
      () => setToast((cur) => (cur?.id === id ? null : cur)),
      t.tone === "error" ? 9000 : 6000,
    );
  }, []);

  const hideToast = useCallback(() => {
    clearTimeout(toastTimer.current);
    setToast(null);
  }, []);

  /**
   * 画面を先に変えてから保存する。失敗したら画面を元に戻し、「もう一度」を出す。
   * 保存中は上に「保存中…」、終わったら「保存しました」を出す。
   */
  const save = useCallback(
    async (op: () => Promise<void>, rollback: () => void, retry: () => void) => {
      setPending((n) => n + 1);
      try {
        await op();
        setSavedFlash(true);
        clearTimeout(savedTimer.current);
        savedTimer.current = setTimeout(() => setSavedFlash(false), 2000);
      } catch {
        rollback();
        showToast({ message: SAVE_ERROR, tone: "error", action: { label: "もう一度", run: retry } });
      } finally {
        setPending((n) => n - 1);
      }
    },
    [showToast],
  );

  function addTodo(todo: Todo) {
    setTodos((prev) => sortTodos([todo, ...prev.filter((t) => t.id !== todo.id)]));
    save(
      () => api.insertTodo(supabase, todo),
      () => setTodos((prev) => prev.filter((t) => t.id !== todo.id)),
      () => addTodo(todo),
    );
  }

  function toggleTodo(todo: Todo) {
    const done = !todo.done;
    const doneAt = done ? new Date().toISOString() : null;
    setTodos((prev) => prev.map((t) => (t.id === todo.id ? { ...t, done, done_at: doneAt } : t)));
    save(
      () => api.setDone(supabase, todo.id, done),
      () => setTodos((prev) => prev.map((t) => (t.id === todo.id ? { ...t, done: todo.done, done_at: todo.done_at } : t))),
      () => toggleTodo(todo),
    );
  }

  function renameTodo(todo: Todo, title: string) {
    setEditingId(null);
    setTodos((prev) => prev.map((t) => (t.id === todo.id ? { ...t, title } : t)));
    save(
      () => api.setTitle(supabase, todo.id, title),
      () => setTodos((prev) => prev.map((t) => (t.id === todo.id ? { ...t, title: todo.title } : t))),
      () => renameTodo(todo, title),
    );
  }

  function restoreItems(items: Todo[]) {
    const ids = items.map((t) => t.id);
    hideToast();
    setTodos((prev) => restoreTodos(prev, items));
    save(
      () => api.restore(supabase, ids),
      () => setTodos((prev) => prev.filter((t) => !ids.includes(t.id))),
      () => restoreItems(items),
    );
  }

  function removeItems(items: Todo[], message: string) {
    const ids = items.map((t) => t.id);
    setEditingId(null);
    setTodos((prev) => prev.filter((t) => !ids.includes(t.id)));
    showToast({ message, tone: "info", action: { label: "元に戻す", run: () => restoreItems(items) } });
    save(
      () => api.softDelete(supabase, ids),
      () => setTodos((prev) => restoreTodos(prev, items)),
      () => removeItems(items, message),
    );
  }

  function onAdd(e: FormEvent) {
    e.preventDefault();
    if (!listId) return;
    const checked = checkTitle(draft);
    if (!checked.ok) {
      setDraftError(checked.message);
      inputRef.current?.focus();
      return;
    }
    addTodo({
      id: crypto.randomUUID(),
      list_id: listId,
      title: checked.title,
      done: false,
      done_at: null,
      created_at: new Date().toISOString(),
    });
    setDraft("");
    setDraftError(null);
    if (filter === "done") setFilter("all");
    // 続けて入力できるように、入力欄にとどまる
    inputRef.current?.focus();
  }

  function clearDone() {
    const done = todos.filter((t) => t.done);
    if (done.length === 0) return;
    removeItems(done, `完了した ${done.length} 件を消しました`);
  }

  async function signOut() {
    setSigningOut(true);
    const { error } = await supabase.auth.signOut();
    if (error) {
      setSigningOut(false);
      showToast({ message: "ログアウトできませんでした。電波を確かめて、もう一度お試しください", tone: "error" });
    }
  }

  const progress = progressOf(todos);
  const visible = filterTodos(todos, filter);
  const stripes = stripeMap(todos);
  const counts: Record<Filter, number> = { all: progress.total, open: progress.open, done: progress.done };
  const date = today ? dateParts(fromKey(today)) : null;
  const circumference = 2 * Math.PI * 26;

  const filterButtons = (variant: "pill" | "side") =>
    FILTERS.map((f) => {
      const on = f.key === filter;
      return (
        <button
          key={f.key}
          type="button"
          onClick={() => setFilter(f.key)}
          aria-pressed={on}
          className={`border transition-colors ${
            on ? "border-accent bg-accent font-bold text-white shadow-accent" : "border-line bg-white text-ink hover:border-accent/40"
          } ${
            variant === "pill"
              ? "h-11 flex-1 rounded-full text-[15px] whitespace-nowrap"
              : "flex h-[50px] items-center justify-between rounded-2xl px-[18px]"
          }`}
        >
          {variant === "pill" ? (
            `${f.label} ${counts[f.key]}`
          ) : (
            <>
              <span>{f.label}</span>
              <span>{counts[f.key]} 件</span>
            </>
          )}
        </button>
      );
    });

  return (
    <div className="min-h-dvh lg:px-10 lg:py-8">
      <div className="mx-auto flex min-h-dvh max-w-[1200px] flex-col lg:min-h-[calc(100dvh-64px)] lg:rounded-[32px] lg:border lg:border-white/90 lg:bg-white/78 lg:shadow-frame lg:backdrop-blur-xl">
        <header className="flex h-16 shrink-0 items-center gap-2.5 px-5 lg:px-9">
          <LogoMark />
          <h1 className="m-0 flex-1 text-xl font-bold tracking-wide">ToDo</h1>
          <div role="status" aria-live="polite" className="flex items-center gap-1.5 text-[15px] text-muted">
            {pending > 0 ? (
              <>
                <Spinner size={18} />
                <span>保存中…</span>
              </>
            ) : savedFlash ? (
              <>
                <CheckIcon size={18} strokeWidth={2.5} />
                <span>保存しました</span>
              </>
            ) : null}
          </div>
          <span className="hidden max-w-[220px] truncate text-[15px] text-muted lg:inline" title={email}>
            {email}
          </span>
          <button
            type="button"
            onClick={signOut}
            disabled={signingOut}
            aria-label="ログアウト"
            className="flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-full border border-line bg-white text-[15px] text-ink transition-colors hover:border-accent/40 disabled:cursor-wait sm:px-4"
          >
            {signingOut ? <Spinner size={20} /> : <LogoutIcon size={20} />}
            <span className="hidden sm:inline">ログアウト</span>
          </button>
        </header>

        <div className="flex flex-1 lg:min-h-0">
          <nav aria-label="表示の切り替え" className="hidden w-[260px] shrink-0 flex-col gap-2.5 pt-5 pr-5 pb-7 pl-9 lg:flex">
            <p className="m-0 mb-0.5 text-[15px] font-bold text-muted">表示</p>
            {filterButtons("side")}
            <div className="flex-1" />
            <button type="button" onClick={clearDone} disabled={progress.done === 0} className={secondaryButtonClass}>
              <TrashIcon size={18} />
              完了したものを消す
            </button>
          </nav>

          <main className="mx-auto flex w-full max-w-2xl min-w-0 flex-1 flex-col lg:max-w-none lg:pt-2 lg:pr-9 lg:pl-4">
            <section aria-label="今日の進み具合" className="flex flex-wrap items-stretch gap-3 px-5 pt-1 pb-4 lg:px-0 lg:pt-3 lg:pb-5">
              <div className="order-1 flex min-w-0 flex-[1_1_160px] flex-col justify-center">
                <p className="m-0 text-[15px] font-bold text-accent">マイリスト</p>
                <h2 className="m-0 text-[26px] leading-tight font-bold tracking-tight lg:text-[34px]">今日のやること</h2>
              </div>

              <div className="order-3 flex basis-full items-center gap-3.5 rounded-[20px] border border-line bg-white px-4 py-3 shadow-panel lg:order-2 lg:basis-[300px] lg:grow-0">
                <svg width="64" height="64" viewBox="0 0 64 64" role="img" aria-label={`${progress.total} 件中 ${progress.done} 件 完了（${progress.percent}%）`} className="shrink-0">
                  <circle cx="32" cy="32" r="26" fill="none" stroke="var(--color-accent-soft)" strokeWidth="8" />
                  <circle
                    cx="32"
                    cy="32"
                    r="26"
                    fill="none"
                    stroke="var(--color-accent)"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={`${(circumference * progress.percent) / 100} ${circumference}`}
                    transform="rotate(-90 32 32)"
                    className="transition-[stroke-dasharray] duration-500"
                  />
                  <text x="32" y="37" textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--color-ink)">
                    {progress.percent}%
                  </text>
                </svg>
                <div className="min-w-0">
                  <p className="m-0 text-[17px] font-bold">
                    {progress.done} / {progress.total} 件 完了
                  </p>
                  <p className="m-0 text-[15px] text-muted">{cheerOf(progress)}</p>
                </div>
              </div>

              <div className="order-2 flex w-[92px] shrink-0 flex-col items-center justify-center rounded-[20px] border border-line bg-white px-2 py-2.5 shadow-panel lg:order-3">
                {date ? (
                  <>
                    <span className="text-[15px] font-bold text-accent">{date.month}</span>
                    <span className="text-[32px] leading-[1.1] font-bold tracking-tight">{date.day}</span>
                    <span className="text-[15px] text-muted">{date.weekday}</span>
                  </>
                ) : (
                  <span className="h-[82px]" />
                )}
              </div>
            </section>

            <form onSubmit={onAdd} noValidate className="flex gap-2 px-5 pb-2.5 lg:px-0 lg:pb-3.5">
              <input
                ref={inputRef}
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  setDraftError(null);
                }}
                aria-label="やること"
                placeholder="やることを入力"
                enterKeyHint="done"
                aria-invalid={!!draftError}
                aria-describedby={draftError ? "draft-error" : undefined}
                disabled={load !== "ready"}
                className={`${inputClass} shadow-[0_4px_14px_rgb(31_111_209/0.06)]`}
              />
              <button type="submit" disabled={load !== "ready"} className={`${primaryButtonClass} shrink-0 px-[18px]`}>
                <PlusIcon size={20} strokeWidth={2.5} />
                追加
              </button>
            </form>
            <div className="px-5 lg:px-0">
              <FieldError id="draft-error" message={draftError} />
            </div>

            <div role="group" aria-label="表示の切り替え" className="flex gap-2 px-5 pt-1 pb-3 lg:hidden">
              {filterButtons("pill")}
            </div>

            <div className="flex-1 px-5 pt-1 pb-28 lg:overflow-y-auto lg:px-0 lg:pb-8">
              {load === "loading" ? (
                <p role="status" className="flex items-center justify-center gap-2 py-16 text-muted">
                  <Spinner />
                  読み込んでいます…
                </p>
              ) : load === "error" ? (
                <div role="alert" className="flex flex-col items-center gap-3 rounded-[22px] border border-line bg-white/80 px-4 py-10 text-center">
                  <p className="m-0 font-bold">タスクを読み込めませんでした</p>
                  <p className="m-0 text-[15px] text-muted">電波を確かめて、もう一度お試しください</p>
                  <button
                    type="button"
                    onClick={() => {
                      setLoad("loading");
                      setReloadKey((k) => k + 1);
                    }}
                    className={primaryButtonClass}
                  >
                    もう一度読み込む
                  </button>
                </div>
              ) : visible.length === 0 ? (
                <EmptyState allEmpty={todos.length === 0} filter={filter} />
              ) : (
                <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
                  {visible.map((todo) => (
                    <TodoCard
                      key={todo.id}
                      todo={todo}
                      stripe={stripes.get(todo.id) ?? "#8EC5FF"}
                      editing={editingId === todo.id}
                      onToggle={() => toggleTodo(todo)}
                      onStartEdit={() => setEditingId(todo.id)}
                      onCancelEdit={() => setEditingId(null)}
                      onRename={(title) => renameTodo(todo, title)}
                      onRemove={() => removeItems([todo], `「${todo.title}」を削除しました`)}
                    />
                  ))}
                </ul>
              )}

              {load === "ready" && progress.done > 0 && (
                <div className="flex justify-center pt-4 lg:hidden">
                  <button type="button" onClick={clearDone} className={`${secondaryButtonClass} h-11 rounded-full bg-white/80`}>
                    <TrashIcon size={17} />
                    完了したものを消す
                  </button>
                </div>
              )}
            </div>
          </main>
        </div>
      </div>

      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-6 z-20 flex justify-center">
        {toast && (
          <div
            key={toast.id}
            role={toast.tone === "error" ? "alert" : "status"}
            className="toast-in pointer-events-auto flex min-h-14 w-full max-w-[480px] items-center gap-2 rounded-2xl bg-toast py-1.5 pr-1.5 pl-4 text-white shadow-[0_12px_30px_rgb(15_23_42/0.28)]"
          >
            <span className="min-w-0 flex-1 text-[15px]">
              {toast.tone === "error" && <span aria-hidden="true">⚠ </span>}
              {toast.message}
            </span>
            {toast.action && (
              <button
                type="button"
                onClick={() => {
                  const run = toast.action!.run;
                  hideToast();
                  run();
                }}
                className="h-11 shrink-0 rounded-xl border-[1.5px] border-white/55 px-3.5 font-bold text-white hover:bg-white/10"
              >
                {toast.action.label}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function EmptyState({ allEmpty, filter }: { allEmpty: boolean; filter: Filter }) {
  const title = allEmpty ? "やることはまだありません" : filter === "done" ? "完了したものはまだありません" : "未完了のものはありません";
  const body = allEmpty
    ? "上の欄に入力して「追加」を押すと、ここにカードが並びます"
    : filter === "done"
      ? "カードの左の丸を押すと完了になります"
      : "すべて終わりました。おつかれさまでした";
  return (
    <div className="flex flex-col items-center gap-1.5 rounded-[22px] border-[1.5px] border-dashed border-line bg-white/70 px-4 py-10 text-center">
      <span className="flex size-[72px] items-center justify-center rounded-3xl bg-accent-soft text-accent">
        <ClipboardIcon size={38} strokeWidth={1.7} />
      </span>
      <p className="m-0 mt-2.5 font-bold">{title}</p>
      <p className="m-0 text-[15px] text-muted">{body}</p>
    </div>
  );
}
