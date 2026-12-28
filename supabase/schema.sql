-- Party Hub senkron şeması. Supabase SQL Editor'de bir kez çalıştırın (tekrar çalıştırılabilir).
-- Güvenlik modeli: tablolar anon/authenticated'a tamamen kapalı (RLS açık, politika yok);
-- erişim yalnızca token doğrulayan SECURITY DEFINER fonksiyonlarıyla.

create table if not exists ph_rooms (
  code text primary key,
  host_hash text not null,
  public_state jsonb,
  updated_at timestamptz not null default now()
);
create table if not exists game_private_states (
  code text not null references ph_rooms(code) on delete cascade,
  player_id text not null,
  state jsonb not null,
  primary key (code, player_id)
);
create table if not exists ph_commands (
  id bigint generated always as identity primary key,
  code text not null references ph_rooms(code) on delete cascade,
  player_id text not null,
  type text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create table if not exists ph_presence (
  code text not null references ph_rooms(code) on delete cascade,
  player_id text not null,
  last_seen timestamptz not null default now(),
  primary key (code, player_id)
);

alter table ph_rooms enable row level security;
alter table game_private_states enable row level security;
alter table ph_commands enable row level security;
alter table ph_presence enable row level security;
revoke all on ph_rooms, game_private_states, ph_commands, ph_presence from public, anon, authenticated;

create or replace function ph_pid(p_token text) returns text language sql immutable as
$$ select substr(encode(sha256(convert_to(p_token, 'UTF8')), 'hex'), 1, 16) $$;

create or replace function ph_assert_host(p_code text, p_host_token text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not exists (select 1 from ph_rooms where code = p_code and host_hash = ph_pid(p_host_token)) then
    raise exception 'forbidden';
  end if;
end $$;

create or replace function create_room(p_code text, p_host_token text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if p_code !~ '^[A-Z0-9]{4,8}$' or length(p_host_token) < 32 then raise exception 'bad_request'; end if;
  delete from ph_rooms where updated_at < now() - interval '1 day';
  insert into ph_rooms (code, host_hash) values (p_code, ph_pid(p_host_token)) on conflict (code) do nothing;
  if not exists (select 1 from ph_rooms where code = p_code and host_hash = ph_pid(p_host_token)) then
    raise exception 'room_taken';
  end if;
end $$;

create or replace function push_command(p_code text, p_token text, p_type text, p_payload jsonb) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not exists (select 1 from ph_rooms where code = p_code) then raise exception 'no_room'; end if;
  if length(p_token) < 32 or length(p_type) > 32 or length(p_payload::text) > 2000 then
    raise exception 'bad_request';
  end if;
  if (select count(*) from ph_commands where code = p_code and player_id = ph_pid(p_token)) >= 30 then
    raise exception 'rate_limited';
  end if;
  insert into ph_commands (code, player_id, type, payload) values (p_code, ph_pid(p_token), p_type, p_payload);
end $$;

create or replace function heartbeat(p_code text, p_token text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if length(p_token) < 32 or not exists (select 1 from ph_rooms where code = p_code) then return; end if;
  insert into ph_presence (code, player_id) values (p_code, ph_pid(p_token))
  on conflict (code, player_id) do update set last_seen = now();
end $$;

create or replace function pull_commands(p_code text, p_host_token text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare cmds jsonb; pres jsonb;
begin
  perform ph_assert_host(p_code, p_host_token);
  with taken as (delete from ph_commands where code = p_code returning *)
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', id::text, 'playerId', player_id, 'type', type, 'payload', payload,
    'at', floor(extract(epoch from created_at) * 1000)) order by id), '[]'::jsonb)
  into cmds from taken;
  select coalesce(jsonb_object_agg(player_id, floor(extract(epoch from now() - last_seen) * 1000)), '{}'::jsonb)
  into pres from ph_presence where code = p_code;
  return jsonb_build_object('commands', cmds, 'presence', pres);
end $$;

create or replace function publish_state(p_code text, p_host_token text, p_public jsonb, p_privates jsonb) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform ph_assert_host(p_code, p_host_token);
  update ph_rooms set public_state = p_public, updated_at = now() where code = p_code;
  insert into game_private_states (code, player_id, state)
  select p_code, key, value from jsonb_each(p_privates)
  on conflict (code, player_id) do update set state = excluded.state;
end $$;

create or replace function get_public(p_code text) returns jsonb
language sql security definer set search_path = public, pg_temp as
$$ select public_state from ph_rooms where code = p_code $$;

create or replace function get_private(p_code text, p_token text) returns jsonb
language sql security definer set search_path = public, pg_temp as
$$ select state from game_private_states where code = p_code and player_id = ph_pid(p_token) $$;

revoke execute on function ph_assert_host(text, text) from public, anon, authenticated;
grant execute on function
  create_room(text, text), push_command(text, text, text, jsonb), heartbeat(text, text),
  pull_commands(text, text), publish_state(text, text, jsonb, jsonb), get_public(text), get_private(text, text)
to anon, authenticated;

-- PostgREST fonksiyon listesini hemen yenilesin.
notify pgrst, 'reload schema';
