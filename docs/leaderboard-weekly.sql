-- The Endless Week leaderboard, next to the Daily Moon's (docs/leaderboard.sql) in the same Supabase project
-- "debt-to-the-moon" (ref nkcsamdyftkpkyatovbr). Applied as migration "weekly_leaderboard". See docs/leaderboard.md.
--
-- Players are the Daily board's (daily_players: one random id per install, one name). As there, the shipped publishable
-- key cannot read or write the table (row-level security on, no policies); it can only call the two functions below.

create table public.weekly_scores (
  -- The week's Monday (UTC).
  week date not null check (extract(isodow from week) = 1),
  player uuid not null references public.daily_players (player) on delete cascade,
  best_tally double precision not null check (best_tally >= 0 and best_tally < 'infinity'),
  night smallint not null check (night between 1 and 1000),
  attempts integer not null check (attempts between 1 and 100000),
  version text not null default '' check (char_length(version) <= 64),
  submitted_at timestamptz not null default now(),
  primary key (week, player)
);

create index weekly_scores_rank on public.weekly_scores (week, best_tally desc, night desc);

alter table public.weekly_scores enable row level security;
revoke all on table public.weekly_scores from anon, authenticated;

-- Keep a player's best Tally for a week (ties go to the further Night). Only this week and last week (UTC) take posts,
-- so a run that crosses Monday midnight still counts.
create function public.weekly_submit(
  p_player uuid,
  p_name text,
  p_week date,
  p_best_tally double precision,
  p_night integer,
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
  this_week date := date_trunc('week', (now() at time zone 'utc'))::date;
  clean text := coalesce(public.daily_clean_name(p_name), 'A player');
  prev public.weekly_scores;
  tries integer := greatest(1, least(100000, coalesce(p_attempts, 1)));
begin
  if p_player is null or p_week is null then
    return jsonb_build_object('ok', false, 'reason', 'missing');
  end if;
  if extract(isodow from p_week) <> 1 or p_week > this_week or p_week < this_week - 7 then
    return jsonb_build_object('ok', false, 'reason', 'week_closed', 'week', to_char(this_week, 'YYYY-MM-DD'));
  end if;
  if p_best_tally is null or p_best_tally < 0 or p_best_tally >= 'infinity' or p_night is null or p_night not between 1 and 1000 then
    return jsonb_build_object('ok', false, 'reason', 'invalid');
  end if;

  insert into public.daily_players as pl (player, name) values (p_player, clean)
  on conflict (player) do update set name = excluded.name, updated_at = now()
    where pl.name is distinct from excluded.name;

  insert into public.weekly_scores (week, player, best_tally, night, attempts, version)
  values (p_week, p_player, p_best_tally, p_night, tries, left(coalesce(p_version, ''), 64))
  on conflict (week, player) do nothing;
  if found then
    return jsonb_build_object('ok', true, 'best', true);
  end if;

  select * into prev from public.weekly_scores s where s.week = p_week and s.player = p_player for update;
  if (p_best_tally, p_night) > (prev.best_tally, prev.night) then
    update public.weekly_scores s set best_tally = p_best_tally, night = p_night, attempts = greatest(prev.attempts, tries),
      version = left(coalesce(p_version, ''), 64), submitted_at = now()
    where s.week = p_week and s.player = p_player;
    return jsonb_build_object('ok', true, 'best', true);
  end if;
  update public.weekly_scores s set attempts = greatest(prev.attempts, tries) where s.week = p_week and s.player = p_player;
  return jsonb_build_object('ok', true, 'best', false);
end;
$$;

-- A week's board: the top p_limit (at most 50) and the asking player's own row, with places (ties share one), the
-- number of players, and the server's clock. Player ids are never returned.
create function public.weekly_board(p_week date, p_player uuid default null, p_limit integer default 10)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with ranked as (
    select s.player, p.name, s.best_tally, s.night, s.attempts,
      rank() over (order by s.best_tally desc, s.night desc) as place,
      row_number() over (order by s.best_tally desc, s.night desc, s.submitted_at, s.player) as pos
    from public.weekly_scores s
    join public.daily_players p on p.player = s.player
    where s.week = p_week and not p.hidden
  )
  select jsonb_build_object(
    'week', to_char(p_week, 'YYYY-MM-DD'),
    'now_ms', floor(extract(epoch from clock_timestamp()) * 1000)::bigint,
    'total', (select count(*) from ranked),
    'rows', coalesce((
      select jsonb_agg(jsonb_build_object(
        'rank', place, 'name', name, 'you', (p_player is not null and player = p_player),
        'bestTally', best_tally, 'night', night, 'attempts', attempts
      ) order by pos)
      from ranked
      where pos <= least(greatest(coalesce(p_limit, 10), 1), 50) or (p_player is not null and player = p_player)
    ), '[]'::jsonb)
  );
$$;

revoke all on function public.weekly_submit(uuid, text, date, double precision, integer, integer, text),
  public.weekly_board(date, uuid, integer)
  from public, anon, authenticated;
grant execute on function public.weekly_submit(uuid, text, date, double precision, integer, integer, text),
  public.weekly_board(date, uuid, integer)
  to anon, authenticated;
