-- Who Wants to Be a Billionaire, run by the database so results can't be faked.
--
-- The question bank and each player's current question (with its answer) live in the private
-- "game" schema, which visitors can't read. Players play through the public functions below; they
-- check the player's password, hand out one question at a time, time it, check the answer and
-- write the bil/p{N} document themselves. The site only reads bil/p{N}.
--
-- Safe to run more than once. Run it in the Supabase SQL editor before the site update that uses
-- it is published. The question bank is loaded separately (see docs/OPERATIONS.md), because this
-- repository is public and the bank holds the answers.

create schema if not exists game;
revoke all on schema game from public, anon, authenticated;

-- The questions. opts[1] is the right answer; the other three are wrong.
create table if not exists game.bil_bank (
  id int primary key,
  q text not null,
  opts text[] not null check (array_length(opts, 1) = 4),
  tier int not null check (tier between 1 and 3),
  topic text not null default 'General'
);

-- Each player's run in progress: the question on screen and its answer, which stay private.
create table if not exists game.bil_turn (
  p int primary key,
  q text,
  opts text[],
  correct int,
  topic text,
  asked_at timestamptz,
  extra int not null default 0,
  removed int[] not null default '{}',
  asked text[] not null default '{}',
  last_topic text,
  ff boolean not null default true,
  tt boolean not null default true,
  open boolean not null default false
);
revoke all on all tables in schema game from public, anon, authenticated;

create or replace function game.bil_ladder() returns bigint[]
language sql immutable as $$
  select array[12000, 15000, 20000, 25000, 30000, 40000, 50000, 60000, 75000, 100000, 120000,
    150000, 200000, 250000, 300000, 400000, 500000, 600000, 750000, 1000000, 1200000, 1500000,
    2000000, 2500000, 3000000, 4000000, 5000000, 6000000, 7500000, 10000000, 12000000, 15000000,
    20000000, 25000000, 30000000, 40000000, 50000000, 60000000, 75000000, 100000000, 120000000,
    150000000, 200000000, 250000000, 300000000, 400000000, 500000000, 600000000, 750000000,
    1000000000]::bigint[]
$$;

-- Winnings after a wrong answer with `answered` questions right: the last safe point passed
-- (after questions 10, 20, 30 and 40).
create or replace function game.bil_safe(answered int) returns bigint
language sql immutable as $$
  select coalesce((select (game.bil_ladder())[k + 1] from unnest(array[9, 19, 29, 39]) k
                   where answered > k order by k desc limit 1), 0)
$$;

create or replace function game.bil_now_ms() returns bigint
language sql stable as $$ select (extract(epoch from clock_timestamp()) * 1000)::bigint $$;

-- Checks the show is live and the password is right. Returns board/bil.
create or replace function game.bil_check(p int, pw text) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare board jsonb; player jsonb;
begin
  select data into board from public.docs where path = 'board/bil';
  if board is null or coalesce((board->>'live')::boolean, false) is not true then
    raise exception 'bil:closed' using hint = 'The game show isn''t live right now.';
  end if;
  player := board->'players'->p;
  if p is null or p < 0 or player is null then
    raise exception 'bil:player' using hint = 'That player isn''t in the show.';
  end if;
  if coalesce(player->>'pw', '') = '' or pw is distinct from player->>'pw' then
    raise exception 'bil:password' using hint = 'Wrong password. Pick your name again.';
  end if;
  return board;
end $$;

-- The question on screen for player p (picking a new one if none is open), without its answer.
create or replace function game.bil_ask(p int, board jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare
  t game.bil_turn; run jsonb; n int; want_tier int; pick game.bil_bank; topic_pick text;
  ord int[]; secs int;
begin
  select * into t from game.bil_turn where game.bil_turn.p = bil_ask.p for update;
  select data into run from public.docs where path = 'bil/p' || p;
  if t is null or run is null or run->>'status' <> 'playing' then
    raise exception 'bil:over' using hint = 'This run is over.';
  end if;
  n := coalesce((run->>'q')::int, 0);
  secs := coalesce((board->>'time')::int, 15);
  if not t.open then
    want_tier := case when n < 17 then 1 when n < 34 then 2 else 3 end;
    -- A topic other than the last one, weighted by the square root of its size, then a question
    -- from it that this run hasn't asked yet.
    with pool as (
      select * from game.bil_bank b where b.tier = want_tier and not (b.q = any (t.asked))
    ), topics as (
      select topic, count(*) as c from pool group by topic
    )
    select topic into topic_pick from topics
    where topic is distinct from t.last_topic or (select count(*) from topics) = 1
    order by -ln(1 - random()) / sqrt(c) limit 1;
    if topic_pick is null then  -- every question of this tier asked: allow repeats
      select topic into topic_pick from game.bil_bank b where b.tier = want_tier
      order by random() limit 1;
      select * into pick from game.bil_bank b where b.tier = want_tier and b.topic = topic_pick
      order by random() limit 1;
    else
      select * into pick from game.bil_bank b
      where b.tier = want_tier and b.topic = topic_pick and not (b.q = any (t.asked))
      order by random() limit 1;
    end if;
    if pick is null then
      raise exception 'bil:bank' using hint = 'The questions haven''t been loaded yet.';
    end if;
    select array_agg(i order by random()) into ord from generate_series(1, 4) i;
    update game.bil_turn set
      q = pick.q,
      opts = array[pick.opts[ord[1]], pick.opts[ord[2]], pick.opts[ord[3]], pick.opts[ord[4]]],
      correct = array_position(ord, 1) - 1,
      topic = pick.topic,
      asked_at = clock_timestamp(),
      extra = 0,
      removed = '{}',
      asked = t.asked || pick.q,
      last_topic = pick.topic,
      open = true
    where game.bil_turn.p = bil_ask.p
    returning * into t;
  end if;
  return jsonb_build_object(
    'q', t.q, 'opts', to_jsonb(t.opts), 'topic', t.topic, 'n', n,
    'removed', to_jsonb(t.removed), 'ff', t.ff, 'tt', t.tt,
    'life', coalesce((run->>'life')::int, 1),
    'left_ms', greatest(0, (secs + t.extra) * 1000
      - (extract(epoch from clock_timestamp() - t.asked_at) * 1000)::bigint));
end $$;

-- Ends player p's run as `status` with the safe winnings.
create or replace function game.bil_finish(p int, status text) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare run jsonb;
begin
  select data into run from public.docs where path = 'bil/p' || p for update;
  update game.bil_turn set open = false where game.bil_turn.p = bil_finish.p;
  if run is null or run->>'status' <> 'playing' then return run; end if;
  run := run || jsonb_build_object('status', status,
    'gp', game.bil_safe(coalesce((run->>'q')::int, 0)), 'end', game.bil_now_ms());
  update public.docs set data = run, updated_at = now() where path = 'bil/p' || p;
  return run;
end $$;

-- Starts a run: only when the player has no run yet (an admin resets finished runs). Returns the
-- first question. A run left "playing" by a closed page ends as "left" instead.
create or replace function public.bil_start(p int, pw text) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare board jsonb; run jsonb;
begin
  board := game.bil_check(p, pw);
  select data into run from public.docs where path = 'bil/p' || p;
  if run is not null and run->>'status' = 'playing' then
    -- Not an error: raising one would undo the "left".
    return jsonb_build_object('ended', game.bil_finish(p, 'left'));
  end if;
  if run is not null then
    raise exception 'bil:played' using hint = 'You''ve already played. Ask an admin to reset your run.';
  end if;
  insert into public.docs (path, data, updated_at) values ('bil/p' || p,
    jsonb_build_object('status', 'playing', 'q', 0, 'gp', 0, 'at', game.bil_now_ms(), 'end', 0,
      'life', 1, 'log', '[]'::jsonb), now());
  insert into game.bil_turn (p) values (p)
  on conflict on constraint bil_turn_pkey do update set q = null, opts = null, correct = null,
    topic = null, asked_at = null, extra = 0, removed = '{}', asked = '{}', last_topic = null,
    ff = true, tt = true, open = false;
  return game.bil_ask(p, board);
end $$;

-- The question on screen (the same one again if it's still open, with the time left).
create or replace function public.bil_question(p int, pw text) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
begin
  return game.bil_ask(p, game.bil_check(p, pw));
end $$;

-- 50:50 removes two wrong answers; "time" adds 5 seconds. Each once per run.
create or replace function public.bil_lifeline(p int, pw text, kind text) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare t game.bil_turn; wrong int[];
begin
  perform game.bil_check(p, pw);
  select * into t from game.bil_turn where game.bil_turn.p = bil_lifeline.p for update;
  if t is null or not t.open then
    raise exception 'bil:over' using hint = 'There''s no question to use it on.';
  end if;
  if kind = '5050' and t.ff then
    select array_agg(i) into wrong from (
      select i from generate_series(0, 3) i where i <> t.correct order by random() limit 2) x;
    update game.bil_turn set ff = false, removed = wrong where game.bil_turn.p = bil_lifeline.p;
    return jsonb_build_object('removed', to_jsonb(wrong));
  elsif kind = 'time' and t.tt then
    update game.bil_turn set tt = false, extra = extra + 5 where game.bil_turn.p = bil_lifeline.p;
    return jsonb_build_object('extra', 5);
  end if;
  raise exception 'bil:lifeline' using hint = 'That lifeline is used up.';
end $$;

-- Answers the open question: k is 0-3, or -1 when the timer ran out. The server's clock decides
-- whether time was up (with 4 seconds' grace for the curtains and a slow connection).
create or replace function public.bil_answer(p int, pw text, k int) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare
  board jsonb; t game.bil_turn; run jsonb; n int; life int; ok boolean; late boolean;
  status text := 'playing'; gp bigint;
begin
  board := game.bil_check(p, pw);
  select * into t from game.bil_turn where game.bil_turn.p = bil_answer.p for update;
  select data into run from public.docs where path = 'bil/p' || p for update;
  if t is null or not t.open or run is null or run->>'status' <> 'playing' then
    raise exception 'bil:over' using hint = 'This question was already answered.';
  end if;
  if k is null or k < -1 or k > 3 or k = any (t.removed) then
    raise exception 'bil:answer' using hint = 'That answer isn''t available.';
  end if;
  late := k < 0 or clock_timestamp() - t.asked_at
    > make_interval(secs => coalesce((board->>'time')::int, 15) + t.extra + 4);
  ok := not late and k = t.correct;
  n := coalesce((run->>'q')::int, 0);
  life := coalesce((run->>'life')::int, 1);
  if ok then
    n := n + 1;
    if n >= 50 then status := 'won'; gp := 1000000000; else gp := (game.bil_ladder())[n]; end if;
  elsif life > 0 then
    life := 0;
    gp := case when n > 0 then (game.bil_ladder())[n] else 0 end;
  else
    status := case when late then 'timeout' else 'lost' end;
    gp := game.bil_safe(n);
  end if;
  run := run || jsonb_build_object('status', status, 'q', n, 'gp', gp, 'life', life,
    'end', case when status = 'playing' then 0 else game.bil_now_ms() end,
    'log', (coalesce(run->'log', '[]'::jsonb) || jsonb_build_array(jsonb_build_object(
      'q', left(t.q, 200), 'a', left(t.opts[t.correct + 1], 80), 'ok', ok))));
  if jsonb_array_length(run->'log') > 60 then
    run := jsonb_set(run, '{log}', (select jsonb_agg(e order by i) from jsonb_array_elements(run->'log')
      with ordinality x(e, i) where i > jsonb_array_length(run->'log') - 60));
  end if;
  update public.docs set data = run, updated_at = now() where path = 'bil/p' || p;
  update game.bil_turn set open = false where game.bil_turn.p = bil_answer.p;
  return jsonb_build_object('ok', ok, 'late', late, 'correct', t.correct, 'status', status,
    'n', n, 'gp', gp, 'life', life);
end $$;

-- Leaving mid-run (closing or hiding the page) ends it with the safe winnings.
create or replace function public.bil_leave(p int, pw text) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
begin
  perform game.bil_check(p, pw);
  return game.bil_finish(p, 'left');
end $$;

-- Only the public functions can be called by visitors.
revoke all on all functions in schema game from public, anon, authenticated;
revoke all on function public.bil_start(int, text), public.bil_question(int, text),
  public.bil_lifeline(int, text, text), public.bil_answer(int, text, int),
  public.bil_leave(int, text) from public;
grant execute on function public.bil_start(int, text), public.bil_question(int, text),
  public.bil_lifeline(int, text, text), public.bil_answer(int, text, int),
  public.bil_leave(int, text) to anon, authenticated;
