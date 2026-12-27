-- ToDo アプリ：テーブルと読み書きの決まり（RLS）
-- Supabase の SQL Editor にそのまま貼って Run する。何度流しても同じ結果になるように書いてある。
--
-- 形：タスク（todos）は「リスト」（lists）に入る。リストに参加している人（list_members）だけが読み書きできる。
-- 今は1人1つのリスト。あとで共有を足すときは list_members に人を足すだけで済む。

-- ===== テーブル =====

create table if not exists public.lists (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'マイリスト' check (char_length(name) between 1 and 50),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.list_members (
  list_id uuid not null references public.lists (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'editor' check (role in ('owner', 'editor')),
  created_at timestamptz not null default now(),
  primary key (list_id, user_id)
);
create index if not exists list_members_user_idx on public.list_members (user_id);

create table if not exists public.todos (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.lists (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  done boolean not null default false,
  done_at timestamptz,
  -- 削除は「削除した日時」を入れるだけ（元に戻すときは null に戻す）
  deleted_at timestamptz,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists todos_list_idx on public.todos (list_id, created_at desc);

-- ===== 関数 =====

-- 自分がそのリストの参加者か（決まりの中で使う。list_members の決まりが自分自身を呼んで止まらないよう security definer にする）
create or replace function public.is_list_member(p_list_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.list_members m
    where m.list_id = p_list_id and m.user_id = (select auth.uid())
  );
$$;

-- 自分のリストを返す。まだ無ければ作る（初めてログインしたときに画面から呼ぶ）
create or replace function public.ensure_default_list()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_list uuid;
begin
  if v_user is null then
    raise exception 'not signed in';
  end if;
  -- 同時に2回呼ばれてもリストが2つできないように、その人の分だけ順番待ちにする
  perform pg_advisory_xact_lock(hashtext(v_user::text));

  select m.list_id into v_list
  from public.list_members m
  join public.lists l on l.id = m.list_id
  where m.user_id = v_user
  order by l.created_at
  limit 1;

  if v_list is null then
    insert into public.lists (owner_id) values (v_user) returning id into v_list;
    insert into public.list_members (list_id, user_id, role) values (v_list, v_user, 'owner');
  end if;
  return v_list;
end;
$$;

-- 更新した日時を自動で入れる
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists todos_touch_updated_at on public.todos;
create trigger todos_touch_updated_at
  before update on public.todos
  for each row execute function public.touch_updated_at();

-- ===== 読み書きの決まり（RLS） =====

alter table public.lists enable row level security;
alter table public.list_members enable row level security;
alter table public.todos enable row level security;

drop policy if exists "参加者はリストを見られる" on public.lists;
create policy "参加者はリストを見られる" on public.lists
  for select to authenticated
  using (public.is_list_member(id));

drop policy if exists "持ち主はリスト名を変えられる" on public.lists;
create policy "持ち主はリスト名を変えられる" on public.lists
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

drop policy if exists "参加者は参加者の一覧を見られる" on public.list_members;
create policy "参加者は参加者の一覧を見られる" on public.list_members
  for select to authenticated
  using (public.is_list_member(list_id));

drop policy if exists "参加者はタスクを見られる" on public.todos;
create policy "参加者はタスクを見られる" on public.todos
  for select to authenticated
  using (public.is_list_member(list_id));

drop policy if exists "参加者はタスクを足せる" on public.todos;
create policy "参加者はタスクを足せる" on public.todos
  for insert to authenticated
  with check (public.is_list_member(list_id) and created_by = (select auth.uid()));

drop policy if exists "参加者はタスクを直せる" on public.todos;
create policy "参加者はタスクを直せる" on public.todos
  for update to authenticated
  using (public.is_list_member(list_id))
  with check (public.is_list_member(list_id));

drop policy if exists "参加者はタスクを消せる" on public.todos;
create policy "参加者はタスクを消せる" on public.todos
  for delete to authenticated
  using (public.is_list_member(list_id));

-- ===== 使ってよい操作 =====
-- ログインしていない人（anon）は何もできない。ログインした人も、必要な操作と列だけ。

revoke all on public.lists, public.list_members, public.todos from anon, authenticated;
grant select on public.lists, public.list_members to authenticated;
grant update (name) on public.lists to authenticated;
grant select, insert, delete on public.todos to authenticated;
grant update (title, done, done_at, deleted_at) on public.todos to authenticated;

revoke execute on function public.is_list_member(uuid) from public, anon;
revoke execute on function public.ensure_default_list() from public, anon;
grant execute on function public.is_list_member(uuid) to authenticated;
grant execute on function public.ensure_default_list() to authenticated;
