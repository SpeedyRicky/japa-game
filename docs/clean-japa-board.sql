-- Clean Japa board: routes won without a single shady move. Run once in the Supabase SQL editor.
-- Everything lives in its own schema, "japa", so it never touches another product's tables in the same project.
-- Browsers can't read or write the table directly: they can only call the two functions below.
-- Then switch it on in the game build: NEXT_PUBLIC_CLEAN_BOARD=on (with NEXT_PUBLIC_SUPABASE_URL and _ANON_KEY).

create schema if not exists japa;

create table if not exists japa.clean_wins (
  player_id    text not null,                      -- random id from the browser (japa.anon.v1), never a name
  route        text not null,                      -- NIGERIA_LIFE, EXPRESS_ENTRY, ...
  display_name text not null,                      -- "Japa Traveller #4821", or the username if the player opted in
  won_at       timestamptz not null default now(),
  primary key (player_id, route)                   -- one entry per route per player: replays can't pad the count
);
create index if not exists clean_wins_won_at on japa.clean_wins (won_at);

alter table japa.clean_wins enable row level security;  -- no policies: no direct access from the browser
revoke all on japa.clean_wins from anon, authenticated;

-- Record a clean win. Ignores unknown routes and bad names, and slows down anyone posting too fast.
create or replace function public.japa_submit_clean_win(p_player text, p_route text, p_name text)
returns void
language plpgsql
security definer
set search_path = japa, public
as $$
begin
  if p_player is null or length(p_player) < 8 or length(p_player) > 64 then return; end if;
  if p_route not in ('NIGERIA_LIFE', 'WES_FIRST', 'STUDY_PERMIT', 'EXPRESS_ENTRY', 'STARTUP_VISA', 'TOURIST_GAMBLE',
    'CAREGIVER_LMIA', 'FIRST_YEAR', 'SPLIT_FAMILY', 'TARGETED_TRADE', 'PNP_RURAL', 'ATLANTIC_AIP', 'SPOUSAL_SPONSOR') then return; end if;
  if p_name is null or length(p_name) < 2 or length(p_name) > 24 or p_name !~ '^[[:alnum:] _.''#-]+$' then
    p_name := 'Japa Traveller';
  end if;
  -- At most 20 entries per player per hour.
  if (select count(*) from japa.clean_wins where player_id = p_player and won_at > now() - interval '1 hour') >= 20 then return; end if;
  insert into japa.clean_wins (player_id, route, display_name) values (p_player, p_route, p_name)
  on conflict (player_id, route) do update set display_name = excluded.display_name;
end;
$$;

-- The board: players ranked by how many routes they've won cleanly, earliest to get there first.
create or replace function public.japa_clean_board(p_limit int default 50)
returns table (name text, clean_routes int, last_win timestamptz)
language sql
stable
security definer
set search_path = japa, public
as $$
  select (array_agg(display_name order by won_at desc))[1], count(*)::int, max(won_at)
  from japa.clean_wins
  group by player_id
  order by count(*) desc, max(won_at) asc
  limit least(greatest(p_limit, 1), 100);
$$;

revoke all on function public.japa_submit_clean_win(text, text, text) from public;
revoke all on function public.japa_clean_board(int) from public;
grant execute on function public.japa_submit_clean_win(text, text, text) to anon, authenticated;
grant execute on function public.japa_clean_board(int) to anon, authenticated;
