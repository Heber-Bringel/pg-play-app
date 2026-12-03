-- Migration 009: RPCs de alta performance para Cidade Dorme (snapshot único + transições atômicas sem N+1, preservando RNF11)

create or replace function public.cidade_dorme_get_snapshot(
  p_room_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room jsonb;
  v_room_phase text;
  v_players jsonb;
  v_secrets jsonb;
  v_actions jsonb;
  v_my_role text;
  v_ally_assassins jsonb := '[]'::jsonb;
begin
  if v_uid is null then
    raise exception 'Usuário não autenticado.';
  end if;

  select
    jsonb_build_object(
      'id', r.id,
      'code', r.code,
      'host_id', r.host_id,
      'phase', r.phase,
      'version', r.version,
      'current_round', r.current_round,
      'phase_ends_at', r.phase_ends_at,
      'narrator_caption', r.narrator_caption,
      'config', r.config
    ),
    r.phase
  into v_room, v_room_phase
  from public.rooms r
  where r.id = p_room_id;

  if v_room is null then
    raise exception 'Sala de Cidade Dorme não encontrada no Supabase.';
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', rp.id,
        'room_id', rp.room_id,
        'user_id', rp.user_id,
        'nickname', rp.nickname,
        'is_host', rp.is_host,
        'is_alive', rp.is_alive,
        'is_ready', rp.is_ready,
        'has_voted', rp.has_voted,
        'score', rp.score
      )
      order by rp.is_host desc, rp.id asc
    ),
    '[]'::jsonb
  )
  into v_players
  from public.room_players rp
  where rp.room_id = p_room_id;

  -- RNF11: retorna apenas o segredo do próprio jogador, exceto quando phase = 'finished'
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'room_id', s.room_id,
        'user_id', s.user_id,
        'secret_role', s.secret_role,
        'detective_verdict', s.detective_verdict
      )
    ),
    '[]'::jsonb
  )
  into v_secrets
  from public.cidade_dorme_secrets s
  where s.room_id = p_room_id
    and (s.user_id = v_uid or v_room_phase = 'finished');

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', a.id,
        'room_id', a.room_id,
        'round_number', a.round_number,
        'user_id', a.user_id,
        'kind', a.kind,
        'target_id', a.target_id,
        'created_at', a.created_at
      )
    ),
    '[]'::jsonb
  )
  into v_actions
  from public.cidade_dorme_actions a
  where a.room_id = p_room_id
    and a.user_id = v_uid;

  select s.secret_role
  into v_my_role
  from public.cidade_dorme_secrets s
  where s.room_id = p_room_id and s.user_id = v_uid;

  if v_my_role = 'assassino' then
    select coalesce(jsonb_agg(s.user_id::text), '[]'::jsonb)
    into v_ally_assassins
    from public.cidade_dorme_secrets s
    where s.room_id = p_room_id
      and s.secret_role = 'assassino'
      and s.user_id <> v_uid;
  end if;

  return jsonb_build_object(
    'room', v_room,
    'players', v_players,
    'secrets', v_secrets,
    'actions', v_actions,
    'allyAssassins', v_ally_assassins
  );
end;
$$;

create or replace function public.cidade_dorme_update_config(
  p_room_id uuid,
  p_partial_config jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.rooms%rowtype;
  v_current_cfg jsonb;
  v_next_cfg jsonb;
  v_assassin_count int;
  v_debate_sec int;
  v_night_sec int;
  v_voice text;
begin
  if v_uid is null then
    raise exception 'Usuário não autenticado.';
  end if;

  select * into v_room
  from public.rooms
  where id = p_room_id
  for update;

  if not found then
    raise exception 'Sala de Cidade Dorme não encontrada.';
  end if;

  if v_room.host_id <> v_uid then
    raise exception 'Somente o Moderador pode alterar as configurações da sala.';
  end if;

  v_current_cfg := coalesce(v_room.config -> 'config', '{}'::jsonb);
  v_next_cfg := v_current_cfg || coalesce(p_partial_config, '{}'::jsonb);

  v_assassin_count := coalesce((v_next_cfg ->> 'assassinCount')::int, 1);
  if v_assassin_count not in (1, 2, 3) then
    raise exception 'A quantidade de Assassinos deve ser entre 1 e 3.';
  end if;

  v_debate_sec := coalesce((v_next_cfg ->> 'dayDebateSeconds')::int, 120);
  if v_debate_sec not in (60, 120, 180) then
    raise exception 'O tempo de debate do dia deve ser 60s, 120s ou 180s.';
  end if;

  v_night_sec := coalesce((v_next_cfg ->> 'nightTurnSeconds')::int, 15);
  if v_night_sec not in (15, 20) then
    raise exception 'O tempo por turno da noite deve ser 15s ou 20s.';
  end if;

  v_voice := coalesce(v_next_cfg ->> 'narratorVoice', 'masculina');
  if v_voice not in ('masculina', 'feminina') then
    raise exception 'Perfil de voz do Narrador inválido.';
  end if;

  update public.rooms
  set config = coalesce(v_room.config, '{}'::jsonb) || jsonb_build_object('config', v_next_cfg)
  where id = p_room_id;

  return jsonb_build_object('roomId', p_room_id, 'config', v_next_cfg);
end;
$$;

create or replace function public.cidade_dorme_advance_phase(
  p_room_id uuid,
  p_next_phase text,
  p_expected_phase text default null,
  p_expected_round int default null,
  p_phase_ends_at timestamptz default null,
  p_narrator_caption text default null,
  p_increment_round boolean default false,
  p_reset_votes boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.rooms%rowtype;
  v_next_round int;
  v_next_status text;
  v_next_config jsonb;
begin
  if v_uid is null then
    raise exception 'Usuário não autenticado.';
  end if;

  select * into v_room
  from public.rooms
  where id = p_room_id
  for update;

  if not found then
    raise exception 'Sala de Cidade Dorme não encontrada.';
  end if;

  if v_room.host_id <> v_uid then
    raise exception 'Somente o Moderador pode avançar a fase da partida.';
  end if;

  if p_expected_phase is not null and v_room.phase <> p_expected_phase then
    return jsonb_build_object('roomId', p_room_id, 'phase', v_room.phase, 'skipped', true);
  end if;

  if p_expected_round is not null and v_room.current_round <> p_expected_round then
    return jsonb_build_object('roomId', p_room_id, 'phase', v_room.phase, 'skipped', true);
  end if;

  v_next_round := case when p_increment_round then v_room.current_round + 1 else v_room.current_round end;
  v_next_status := case
    when p_next_phase = 'lobby' then 'lobby'
    when p_next_phase = 'finished' then 'finished'
    else 'playing'
  end;

  v_next_config := coalesce(v_room.config, '{}'::jsonb) || jsonb_build_object(
    'narratorCaption', coalesce(p_narrator_caption, v_room.narrator_caption),
    'phaseEndsAt', case when p_phase_ends_at is null then null else to_char(p_phase_ends_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') end
  );

  if p_increment_round then
    v_next_config := v_next_config || jsonb_build_object(
      'dawnReport', null,
      'voteReport', null
    );
  end if;

  update public.rooms
  set phase = p_next_phase,
      status = v_next_status,
      current_round = v_next_round,
      phase_ends_at = p_phase_ends_at,
      narrator_caption = coalesce(p_narrator_caption, v_room.narrator_caption),
      config = v_next_config
  where id = p_room_id;

  if p_reset_votes then
    update public.room_players
    set has_voted = false
    where room_id = p_room_id;
  end if;

  return jsonb_build_object(
    'roomId', p_room_id,
    'phase', p_next_phase,
    'currentRound', v_next_round
  );
end;
$$;

create or replace function public.cidade_dorme_remove_player(
  p_room_id uuid,
  p_player_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.rooms%rowtype;
  v_prev_removed jsonb;
  v_next_removed jsonb;
begin
  if v_uid is null then
    raise exception 'Usuário não autenticado.';
  end if;

  select * into v_room
  from public.rooms
  where id = p_room_id
  for update;

  if not found then
    raise exception 'Sala de Cidade Dorme não encontrada.';
  end if;

  if v_room.host_id <> v_uid then
    raise exception 'Somente o Moderador pode remover participantes da sala.';
  end if;

  if v_room.host_id = p_player_id then
    raise exception 'O Moderador anfitrião não pode ser removido da sala.';
  end if;

  delete from public.room_players
  where room_id = p_room_id and user_id = p_player_id;

  v_prev_removed := coalesce(v_room.config -> 'removedPlayerIds', '[]'::jsonb);
  if not (v_prev_removed @> to_jsonb(p_player_id::text)) then
    v_next_removed := v_prev_removed || to_jsonb(p_player_id::text);
  else
    v_next_removed := v_prev_removed;
  end if;

  update public.rooms
  set config = coalesce(v_room.config, '{}'::jsonb) || jsonb_build_object('removedPlayerIds', v_next_removed)
  where id = p_room_id;

  return jsonb_build_object('roomId', p_room_id, 'removedPlayerId', p_player_id);
end;
$$;
