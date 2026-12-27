// タスクの計算（画面から切り離して、テストできるようにしてある）

export type Todo = {
  id: string;
  list_id: string;
  title: string;
  done: boolean;
  done_at: string | null;
  created_at: string;
};

export type Filter = "all" | "open" | "done";

export const TITLE_MAX = 200;

export type TitleCheck = { ok: true; title: string } | { ok: false; message: string };

/** 入力された文字を整えて、保存してよいか確かめる */
export function checkTitle(input: string): TitleCheck {
  // 改行やタブは空白1つにまとめ、前後の空白を取る
  const title = input.replace(/\s+/g, " ").trim();
  if (!title) {
    return { ok: false, message: "やることを入力してから「追加」を押してください" };
  }
  const length = [...title].length;
  if (length > TITLE_MAX) {
    return { ok: false, message: `${TITLE_MAX}文字以内で入力してください（今は${length}文字）` };
  }
  return { ok: true, title };
}

/** 新しく足したものが上に来るように並べる */
export function sortTodos(todos: Todo[]): Todo[] {
  return [...todos].sort((a, b) => {
    if (a.created_at !== b.created_at) return a.created_at < b.created_at ? 1 : -1;
    return a.id < b.id ? 1 : -1;
  });
}

export function filterTodos(todos: Todo[], filter: Filter): Todo[] {
  if (filter === "open") return todos.filter((t) => !t.done);
  if (filter === "done") return todos.filter((t) => t.done);
  return todos;
}

export type Progress = { total: number; done: number; open: number; percent: number };

export function progressOf(todos: Todo[]): Progress {
  const total = todos.length;
  const done = todos.filter((t) => t.done).length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  return { total, done, open: total - done, percent };
}

/** 進み具合の下に出すひとこと */
export function cheerOf(p: Progress): string {
  if (p.total === 0) return "上の欄から、やることを足しましょう";
  if (p.open === 0) return "全部おわりました。おつかれさま！";
  if (p.done === 0) return `あと ${p.open} 件。まずは1つ！`;
  return `あと ${p.open} 件。この調子！`;
}

const WEEKDAYS = ["日曜日", "月曜日", "火曜日", "水曜日", "木曜日", "金曜日", "土曜日"];

/** 日付カードの3行（例：12月 / 27 / 日曜日）。端末の時刻で出す */
export function dateParts(date: Date): { month: string; day: string; weekday: string } {
  return {
    month: `${date.getMonth() + 1}月`,
    day: String(date.getDate()),
    weekday: WEEKDAYS[date.getDay()],
  };
}

/** カードの左の帯の色。古いものから順に5色を回すので、隣どうしは同じ色にならず、新しく足しても今のカードの色は変わらない */
export const STRIPE_COLORS = ["#8EC5FF", "#FFB3C7", "#FFD98A", "#9EE0C4", "#C9B6FF"];

/** 新しい順に並んだ一覧から、id → 帯の色 を作る */
export function stripeMap(sortedNewestFirst: Todo[]): Map<string, string> {
  const n = sortedNewestFirst.length;
  return new Map(sortedNewestFirst.map((t, i) => [t.id, STRIPE_COLORS[(n - 1 - i) % STRIPE_COLORS.length]]));
}

/** 消したものを、元にあった場所へ戻す（同じ id がすでにあれば足さない） */
export function restoreTodos(current: Todo[], removed: Todo[]): Todo[] {
  const ids = new Set(current.map((t) => t.id));
  return sortTodos([...current, ...removed.filter((t) => !ids.has(t.id))]);
}
