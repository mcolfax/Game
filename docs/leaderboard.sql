-- The Daily Moon leaderboard, in the developer's Supabase project "debt-to-the-moon" (ref nkcsamdyftkpkyatovbr).
-- Applied as migration "daily_leaderboard". See docs/leaderboard.md.
--
-- The game ships the project's publishable key. That key can never read or write these tables directly (row-level
-- security is on and there are no policies); it can only call the four functions below, which check what they are given.
-- A player is a random id made on their device; it is never returned to anyone.

create table public.daily_players (
  player uuid primary key,
  name text not null check (char_length(name) between 1 and 24),
  -- Set by the developer to take a name off the board (see docs/leaderboard.md).
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.daily_scores (
  day date not null,
  player uuid not null references public.daily_players (player) on delete cascade,
  won boolean not null,
  night smallint not null check (night between 1 and 8),
  hour smallint not null check (hour between 0 and 2),
  paid double precision not null check (paid >= 0 and paid < 'infinity'),
  best_tally double precision not null check (best_tally >= 0 and best_tally < 'infinity'),
  attempts integer not null check (attempts between 1 and 100000),
  version text not null default '' check (char_length(version) <= 64),
  -- Rounds cleared: the first thing runs are ranked by (src/game/daily.ts, roundsCleared).
  rounds smallint generated always as (case when won then 24 else (night - 1) * 3 + hour end) stored,
  submitted_at timestamptz not null default now(),
  primary key (day, player)
);

create index daily_scores_rank on public.daily_scores (day, rounds desc, paid desc, best_tally desc);

alter table public.daily_players enable row level security;
alter table public.daily_scores enable row level security;
revoke all on table public.daily_players, public.daily_scores from anon, authenticated;

-- The server's clock, so a device whose clock is wrong still plays the same Daily as everyone else.
create function public.daily_clock()
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'now_ms', floor(extract(epoch from clock_timestamp()) * 1000)::bigint,
    'today', to_char((clock_timestamp() at time zone 'utc')::date, 'YYYY-MM-DD')
  );
$$;

-- A name as the board shows it: one line, no control characters, at most 24 characters.
create function public.daily_clean_name(p_name text)
returns text
language sql
immutable
set search_path = ''
as $$
  select nullif(btrim(left(btrim(regexp_replace(coalesce(p_name, ''), '[[:cntrl:][:space:]]+', ' ', 'g')), 24)), '');
$$;

-- Keep a player's best result for a day: the board's order (rounds cleared, then debt paid, then best Tally).
-- Only today's and yesterday's Daily (UTC) can be posted to, so a run that crosses midnight still counts.
create function public.daily_submit(
  p_player uuid,
  p_name text,
  p_day date,
  p_won boolean,
  p_night integer,
  p_hour integer,
  p_paid double precision,
  p_best_tally double precision,
  p_attempts integer,
  p_version text default ''
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  today date := (now() at time zone 'utc')::date;
  clean text := coalesce(public.daily_clean_name(p_name), 'A player');
  prev public.daily_scores;
  new_rounds integer;
begin
  if p_player is null or p_day is null or p_won is null then
    return jsonb_build_object('ok', false, 'reason', 'missing');
  end if;
  if p_day > today or p_day < today - 1 then
    return jsonb_build_object('ok', false, 'reason', 'day_closed', 'today', to_char(today, 'YYYY-MM-DD'));
  end if;
  if p_night not between 1 and 8 or p_hour not between 0 and 2
     or p_paid is null or p_paid < 0 or p_paid >= 'infinity'
     or p_best_tally is null or p_best_tally < 0 or p_best_tally >= 'infinity' then
    return jsonb_build_object('ok', false, 'reason', 'invalid');
  end if;
  new_rounds := case when p_won then 24 else (p_night - 1) * 3 + p_hour end;

  insert into public.daily_players as pl (player, name) values (p_player, clean)
  on conflict (player) do update set name = excluded.name, updated_at = now()
    where pl.name is distinct from excluded.name;

  insert into public.daily_scores (day, player, won, night, hour, paid, best_tally, attempts, version)
  values (p_day, p_player, p_won, p_night, p_hour, p_paid, p_best_tally, greatest(1, least(100000, coalesce(p_attempts, 1))), left(coalesce(p_version, ''), 64))
  on conflict (day, player) do nothing;
  if found then
    return jsonb_build_object('ok', true, 'best', true);
  end if;

  select * into prev from public.daily_scores s where s.day = p_day and s.player = p_player for update;
  if (new_rounds, p_paid, p_best_tally) > (prev.rounds, prev.paid, prev.best_tally) then
    update public.daily_scores s set
      won = p_won, night = p_night, hour = p_hour, paid = p_paid, best_tally = p_best_tally,
      attempts = greatest(prev.attempts, least(100000, coalesce(p_attempts, 1))),
      version = left(coalesce(p_version, ''), 64), submitted_at = now()
    where s.day = p_day and s.player = p_player;
    return jsonb_build_object('ok', true, 'best', true);
  end if;
  update public.daily_scores s set attempts = greatest(prev.attempts, least(100000, coalesce(p_attempts, 1)))
  where s.day = p_day and s.player = p_player;
  return jsonb_build_object('ok', true, 'best', false);
end;
$$;

-- A day's board: the top p_limit (at most 50) and the asking player's own row, with places (ties share one), the
-- number of players, and the server's clock.
create function public.daily_board(p_day date, p_player uuid default null, p_limit integer default 10)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with ranked as (
    select s.player, p.name, s.won, s.night, s.hour, s.paid, s.best_tally, s.attempts,
      rank() over (order by s.rounds desc, s.paid desc, s.best_tally desc) as place,
      row_number() over (order by s.rounds desc, s.paid desc, s.best_tally desc, s.submitted_at, s.player) as pos
    from public.daily_scores s
    join public.daily_players p on p.player = s.player
    where s.day = p_day and not p.hidden
  )
  select jsonb_build_object(
    'day', to_char(p_day, 'YYYY-MM-DD'),
    'now_ms', floor(extract(epoch from clock_timestamp()) * 1000)::bigint,
    'total', (select count(*) from ranked),
    'rows', coalesce((
      select jsonb_agg(jsonb_build_object(
        'rank', place, 'name', name, 'you', (p_player is not null and player = p_player),
        'won', won, 'night', night, 'hour', hour, 'paid', paid, 'bestTally', best_tally, 'attempts', attempts
      ) order by pos)
      from ranked
      where pos <= least(greatest(coalesce(p_limit, 10), 1), 50) or (p_player is not null and player = p_player)
    ), '[]'::jsonb)
  );
$$;

-- Change the name a player shows on the board (only a player who has posted a result exists here).
create function public.daily_rename(p_player uuid, p_name text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  clean text := public.daily_clean_name(p_name);
begin
  if p_player is null or clean is null then
    return jsonb_build_object('ok', false, 'reason', 'invalid');
  end if;
  update public.daily_players set name = clean, updated_at = now() where player = p_player and name is distinct from clean;
  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.daily_clock(), public.daily_clean_name(text),
  public.daily_submit(uuid, text, date, boolean, integer, integer, double precision, double precision, integer, text),
  public.daily_board(date, uuid, integer), public.daily_rename(uuid, text)
  from public, anon, authenticated;
grant execute on function public.daily_clock(),
  public.daily_submit(uuid, text, date, boolean, integer, integer, double precision, double precision, integer, text),
  public.daily_board(date, uuid, integer), public.daily_rename(uuid, text)
  to anon, authenticated;
-- daily_clean_name is called by the functions above as their owner; nobody calls it directly.
