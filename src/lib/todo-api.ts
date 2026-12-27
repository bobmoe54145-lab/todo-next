"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Todo } from "./todos";

// データベースとのやりとり。失敗したら例外を投げる（画面の側で元に戻して知らせる）

const COLUMNS = "id, list_id, title, done, done_at, created_at";

function fail(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

/** 自分のリストの id（初めてなら作られる） */
export async function ensureDefaultList(sb: SupabaseClient): Promise<string> {
  const { data, error } = await sb.rpc("ensure_default_list");
  fail(error);
  return data as string;
}

export async function fetchTodos(sb: SupabaseClient, listId: string): Promise<Todo[]> {
  const { data, error } = await sb
    .from("todos")
    .select(COLUMNS)
    .eq("list_id", listId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });
  fail(error);
  return (data ?? []) as Todo[];
}

export async function insertTodo(sb: SupabaseClient, todo: Todo): Promise<void> {
  const { error } = await sb.from("todos").insert({
    id: todo.id,
    list_id: todo.list_id,
    title: todo.title,
    created_at: todo.created_at,
  });
  fail(error);
}

export async function setDone(sb: SupabaseClient, id: string, done: boolean): Promise<void> {
  const { error } = await sb
    .from("todos")
    .update({ done, done_at: done ? new Date().toISOString() : null })
    .eq("id", id);
  fail(error);
}

export async function setTitle(sb: SupabaseClient, id: string, title: string): Promise<void> {
  const { error } = await sb.from("todos").update({ title }).eq("id", id);
  fail(error);
}

/** 削除（削除した日時を入れるだけ。元に戻せる） */
export async function softDelete(sb: SupabaseClient, ids: string[]): Promise<void> {
  const { error } = await sb.from("todos").update({ deleted_at: new Date().toISOString() }).in("id", ids);
  fail(error);
}

export async function restore(sb: SupabaseClient, ids: string[]): Promise<void> {
  const { error } = await sb.from("todos").update({ deleted_at: null }).in("id", ids);
  fail(error);
}
