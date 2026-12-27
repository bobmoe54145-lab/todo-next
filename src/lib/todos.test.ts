import { describe, expect, it } from "vitest";
import {
  STRIPE_COLORS,
  TITLE_MAX,
  checkTitle,
  cheerOf,
  dateParts,
  filterTodos,
  progressOf,
  restoreTodos,
  sortTodos,
  stripeMap,
  type Todo,
} from "./todos";

const todo = (id: string, created_at: string, done = false): Todo => ({
  id,
  list_id: "L",
  title: `タスク${id}`,
  done,
  done_at: done ? created_at : null,
  created_at,
});

describe("checkTitle", () => {
  it("前後の空白と改行を整える", () => {
    expect(checkTitle("  牛乳を\n買う  ")).toEqual({ ok: true, title: "牛乳を 買う" });
  });
  it("空や空白だけは保存しない", () => {
    expect(checkTitle("")).toMatchObject({ ok: false });
    expect(checkTitle("   \n ")).toMatchObject({ ok: false });
  });
  it(`${TITLE_MAX}文字までは通り、それより長いと理由を返す`, () => {
    expect(checkTitle("あ".repeat(TITLE_MAX))).toMatchObject({ ok: true });
    const r = checkTitle("あ".repeat(TITLE_MAX + 1));
    expect(r).toMatchObject({ ok: false });
    if (!r.ok) expect(r.message).toContain(`${TITLE_MAX + 1}文字`);
  });
  it("絵文字は1文字として数える", () => {
    expect(checkTitle("🍙".repeat(TITLE_MAX))).toMatchObject({ ok: true });
  });
});

describe("sortTodos", () => {
  it("新しいものが上に来る。元の配列は変えない", () => {
    const list = [todo("a", "2026-12-01T00:00:00Z"), todo("b", "2026-12-03T00:00:00Z"), todo("c", "2026-12-02T00:00:00Z")];
    expect(sortTodos(list).map((t) => t.id)).toEqual(["b", "c", "a"]);
    expect(list.map((t) => t.id)).toEqual(["a", "b", "c"]);
  });
});

describe("filterTodos と progressOf", () => {
  const list = [todo("a", "1", true), todo("b", "2"), todo("c", "3"), todo("d", "4")];
  it("表示の切り替え", () => {
    expect(filterTodos(list, "all")).toHaveLength(4);
    expect(filterTodos(list, "open").map((t) => t.id)).toEqual(["b", "c", "d"]);
    expect(filterTodos(list, "done").map((t) => t.id)).toEqual(["a"]);
  });
  it("4件中1件で25%", () => {
    expect(progressOf(list)).toEqual({ total: 4, done: 1, open: 3, percent: 25 });
  });
  it("0件のときは0%（0で割らない）", () => {
    expect(progressOf([])).toEqual({ total: 0, done: 0, open: 0, percent: 0 });
  });
  it("3件中1件は33%（四捨五入）", () => {
    expect(progressOf(list.slice(0, 3)).percent).toBe(33);
  });
});

describe("cheerOf", () => {
  it("状況ごとのひとこと", () => {
    expect(cheerOf({ total: 0, done: 0, open: 0, percent: 0 })).toContain("足しましょう");
    expect(cheerOf({ total: 2, done: 0, open: 2, percent: 0 })).toBe("あと 2 件。まずは1つ！");
    expect(cheerOf({ total: 2, done: 1, open: 1, percent: 50 })).toBe("あと 1 件。この調子！");
    expect(cheerOf({ total: 2, done: 2, open: 0, percent: 100 })).toContain("おつかれさま");
  });
});

describe("dateParts", () => {
  it("2026年12月27日は日曜日", () => {
    expect(dateParts(new Date(2026, 11, 27))).toEqual({ month: "12月", day: "27", weekday: "日曜日" });
  });
  it("1月1日", () => {
    expect(dateParts(new Date(2027, 0, 1))).toEqual({ month: "1月", day: "1", weekday: "金曜日" });
  });
});

describe("stripeMap", () => {
  it("隣どうしは違う色で、新しく足しても前からあるカードの色は変わらない", () => {
    const three = [todo("c", "3"), todo("b", "2"), todo("a", "1")];
    const before = stripeMap(three);
    expect(new Set(before.values()).size).toBe(3);
    const after = stripeMap([todo("d", "4"), ...three]);
    for (const id of ["a", "b", "c"]) expect(after.get(id)).toBe(before.get(id));
    expect(after.get("d")).not.toBe(after.get("c"));
    expect(STRIPE_COLORS).toContain(after.get("d"));
  });
});

describe("restoreTodos", () => {
  it("消したものを元の並びに戻し、同じものは二重に足さない", () => {
    const a = todo("a", "2026-12-01T00:00:00Z");
    const b = todo("b", "2026-12-02T00:00:00Z");
    const c = todo("c", "2026-12-03T00:00:00Z");
    expect(restoreTodos([c, a], [b]).map((t) => t.id)).toEqual(["c", "b", "a"]);
    expect(restoreTodos([c, b, a], [b]).map((t) => t.id)).toEqual(["c", "b", "a"]);
  });
});
