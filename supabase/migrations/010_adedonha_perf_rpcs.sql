-- Migration 010: RPCs de alta performance para Adedonha Bíblica (snapshot único + mutações atômicas sem loop N+1)

create or replace function public.adedonha_get_snapshot(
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
  v_players jsonb;
  v_submissions jsonb;
begin
  if v_uid is null then
    raise exception 'Usuário não autenticado.';
  end if;

  select jsonb_build_object(
    'id', r.id,
    'code', r.code,
    'game_type', r.game_type,
    'host_id', r.host_id,
    'status', r.status,
    'phase', r.phase,
    'version', r.version,
    'phase_ends_at', r.phase_ends_at,
    'config', r.config,
    'current_round', r.current_round,
    'current_letter', r.current_letter
  )
  into v_room
  from public.rooms r
  where r.id = p_room_id
    and r.game_type = 'adedonha';

  if v_room is null then
    raise exception 'Sala multiplayer não encontrada no Supabase.';
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', rp.id,
        'room_id', rp.room_id,
        'user_id', rp.user_id,
        'nickname', rp.nickname,
        'is_host', rp.is_host,
        'score', rp.score
      )
      order by rp.is_host desc, rp.id asc
    ),
    '[]'::jsonb
  )
  into v_players
  from public.room_players rp
  where rp.room_id = p_room_id;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', s.id,
        'room_id', s.room_id,
        'round_number', s.round_number,
        'user_id', s.user_id,
        'column_name', s.column_name,
        'answer_text', s.answer_text,
        'status', s.status,
        'doubt_count', s.doubt_count,
        'points', s.points
      )
      order by s.round_number asc, s.id asc
    ),
    '[]'::jsonb
  )
  into v_submissions
  from public.adedonha_submissions s
  where s.room_id = p_room_id;

  return jsonb_build_object(
    'room', v_room,
    'players', v_players,
    'submissions', v_submissions
  );
end;
$$;

create or replace function public.adedonha_update_config(
  p_room_id uuid,
  p_partial_config jsonb default null,
  p_columns text[] default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.rooms%rowtype;
  v_next_cfg jsonb;
begin
  if v_uid is null then
    raise exception 'Usuário não autenticado.';
  end if;

  select * into v_room
  from public.rooms
  where id = p_room_id and game_type = 'adedonha'
  for update;

  if not found then
    raise exception 'Sala de Adedonha não encontrada.';
  end if;

  if v_room.host_id <> v_uid then
    raise exception 'Somente o Moderador pode alterar as configurações da sala.';
  end if;

  v_next_cfg := coalesce(v_room.config, '{}'::jsonb) || coalesce(p_partial_config, '{}'::jsonb);

  if p_columns is not null then
    if coalesce(array_length(p_columns, 1), 0) < 1 or array_length(p_columns, 1) > 8 then
      raise exception 'A partida deve manter entre 1 e 8 colunas bíblicas.';
    end if;
    v_next_cfg := jsonb_set(v_next_cfg, '{columns}', to_jsonb(p_columns), true);
  end if;

  update public.rooms
  set config = v_next_cfg
  where id = p_room_id;

  return public.adedonha_get_snapshot(p_room_id);
end;
$$;

create or replace function public.adedonha_remove_player(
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
begin
  if v_uid is null then
    raise exception 'Usuário não autenticado.';
  end if;

  select * into v_room
  from public.rooms
  where id = p_room_id and game_type = 'adedonha'
  for update;

  if not found then
    raise exception 'Sala de Adedonha não encontrada.';
  end if;

  if v_room.host_id <> v_uid then
    raise exception 'Somente o Moderador pode remover participantes da sala.';
  end if;

  if v_room.host_id = p_player_id then
    raise exception 'O Moderador anfitrião não pode ser removido da sala.';
  end if;

  delete from public.room_players
  where room_id = p_room_id and user_id = p_player_id;

  return public.adedonha_get_snapshot(p_room_id);
end;
$$;

create or replace function public.adedonha_spin_and_open(
  p_room_id uuid,
  p_letter text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.rooms%rowtype;
  v_upper text;
  v_prev_cfg jsonb;
  v_prev_used jsonb;
  v_next_used jsonb;
  v_duration int;
  v_next_cfg jsonb;
begin
  if v_uid is null then
    raise exception 'Usuário não autenticado.';
  end if;

  select * into v_room
  from public.rooms
  where id = p_room_id and game_type = 'adedonha'
  for update;

  if not found then
    raise exception 'Sala de Adedonha não encontrada.';
  end if;

  if v_room.host_id <> v_uid then
    raise exception 'Somente o Moderador pode girar a Roleta Expressiva.';
  end if;

  v_upper := upper(btrim(coalesce(p_letter, '')));
  if length(v_upper) <> 1 then
    raise exception 'Letra informada para o sorteio é inválida.';
  end if;

  v_prev_cfg := coalesce(v_room.config, '{}'::jsonb);
  v_prev_used := coalesce(v_prev_cfg -> 'usedLetters', '[]'::jsonb);
  if not (v_prev_used @> to_jsonb(v_upper)) then
    v_next_used := v_prev_used || to_jsonb(v_upper);
  else
    v_next_used := v_prev_used;
  end if;

  v_duration := coalesce((v_prev_cfg ->> 'roundDurationSeconds')::int, 90);
  v_next_cfg := v_prev_cfg || jsonb_build_object(
    'usedLetters', v_next_used,
    'currentTallyColumnIndex', 0,
    'stopTriggeredBy', null
  );

  update public.rooms
  set phase = 'filling',
      status = 'playing',
      current_letter = v_upper,
      phase_ends_at = now() + make_interval(secs => v_duration),
      config = v_next_cfg
  where id = p_room_id;

  return public.adedonha_get_snapshot(p_room_id);
end;
$$;

create or replace function public.adedonha_submit_and_stop(
  p_room_id uuid,
  p_answers jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.rooms%rowtype;
  v_player public.room_players%rowtype;
  v_col text;
  v_val text;
  v_counts jsonb;
  v_prev_count int;
begin
  if v_uid is null then
    raise exception 'Usuário não autenticado.';
  end if;

  select * into v_player
  from public.room_players
  where room_id = p_room_id and user_id = v_uid;

  if not found then
    raise exception 'Jogador não encontrado para acionar ADEDONHA.';
  end if;

  select * into v_room
  from public.rooms
  where id = p_room_id and game_type = 'adedonha'
  for update;

  if not found then
    raise exception 'Sala de Adedonha não encontrada.';
  end if;

  if v_room.phase not in ('filling', 'stop_countdown') then
    raise exception 'CONFLICT_PHASE: ADEDONHA só pode ser acionado durante o preenchimento.'
      using errcode = 'P0001';
  end if;

  for v_col, v_val in
    select key, value from jsonb_each_text(coalesce(p_answers, '{}'::jsonb))
  loop
    insert into public.adedonha_submissions (
      room_id, round_number, user_id, column_name, answer_text, status, doubt_count, points
    )
    values (
      p_room_id, v_room.current_round, v_uid, v_col, btrim(coalesce(v_val, '')), 'pending', 0, 0
    )
    on conflict (room_id, round_number, user_id, column_name)
    do update set answer_text = excluded.answer_text;
  end loop;

  if v_room.phase = 'filling' then
    v_counts := coalesce(v_room.config -> 'stopCountsByUserId', '{}'::jsonb);
    v_prev_count := coalesce((v_counts ->> v_uid::text)::int, 0);

    update public.rooms
    set phase = 'stop_countdown',
        status = 'playing',
        phase_ends_at = now() + interval '5 seconds',
        config = jsonb_set(
          jsonb_set(
            coalesce(v_room.config, '{}'::jsonb),
            '{stopTriggeredBy}',
            to_jsonb(v_player.nickname),
            true
          ),
          '{stopCountsByUserId}',
          jsonb_set(v_counts, array[v_uid::text], to_jsonb(v_prev_count + 1), true),
          true
        )
    where id = p_room_id and phase = 'filling';
  end if;

  return public.adedonha_get_snapshot(p_room_id);
end;
$$;

create or replace function public.adedonha_start_tally(
  p_room_id uuid,
  p_classified jsonb default '[]'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.rooms%rowtype;
begin
  if v_uid is null then
    raise exception 'Usuário não autenticado.';
  end if;

  select * into v_room
  from public.rooms
  where id = p_room_id and game_type = 'adedonha'
  for update;

  if not found then
    raise exception 'Sala de Adedonha não encontrada.';
  end if;

  update public.adedonha_submissions s
  set status = c.status,
      points = c.points
  from jsonb_to_recordset(coalesce(p_classified, '[]'::jsonb))
    as c(id uuid, status text, points int)
  where s.id = c.id
    and s.room_id = p_room_id
    and s.round_number = v_room.current_round;

  update public.room_players rp
  set score = coalesce((
    select sum(s.points)
    from public.adedonha_submissions s
    where s.room_id = p_room_id
      and s.user_id = rp.user_id
  ), 0)
  where rp.room_id = p_room_id;

  update public.rooms
  set phase = 'tally',
      status = 'playing',
      phase_ends_at = null,
      config = jsonb_set(
        coalesce(v_room.config, '{}'::jsonb),
        '{currentTallyColumnIndex}',
        '0'::jsonb,
        true
      )
  where id = p_room_id;

  return public.adedonha_get_snapshot(p_room_id);
end;
$$;

create or replace function public.adedonha_judge_submission(
  p_room_id uuid,
  p_submission_id uuid,
  p_status text,
  p_points int
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.rooms%rowtype;
  v_target_user_id uuid;
begin
  if v_uid is null then
    raise exception 'Usuário não autenticado.';
  end if;

  select * into v_room
  from public.rooms
  where id = p_room_id and game_type = 'adedonha';

  if not found then
    raise exception 'Sala de Adedonha não encontrada.';
  end if;

  if v_room.host_id <> v_uid then
    raise exception 'Somente o Moderador pode registrar vereditos na apuração.';
  end if;

  update public.adedonha_submissions
  set status = p_status,
      points = p_points
  where id = p_submission_id
    and room_id = p_room_id
  returning user_id into v_target_user_id;

  if v_target_user_id is null then
    raise exception 'Submissão não encontrada para julgamento.';
  end if;

  update public.room_players rp
  set score = coalesce((
    select sum(s.points)
    from public.adedonha_submissions s
    where s.room_id = p_room_id
      and s.user_id = v_target_user_id
  ), 0)
  where rp.room_id = p_room_id
    and rp.user_id = v_target_user_id;

  return public.adedonha_get_snapshot(p_room_id);
end;
$$;

create or replace function public.adedonha_advance_tally(
  p_room_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.rooms%rowtype;
  v_prev_cfg jsonb;
  v_columns_count int;
  v_next_index int;
  v_total_rounds int;
  v_is_last boolean;
begin
  if v_uid is null then
    raise exception 'Usuário não autenticado.';
  end if;

  select * into v_room
  from public.rooms
  where id = p_room_id and game_type = 'adedonha'
  for update;

  if not found then
    raise exception 'Sala de Adedonha não encontrada.';
  end if;

  if v_room.host_id <> v_uid then
    raise exception 'Somente o Moderador pode avançar a apuração.';
  end if;

  v_prev_cfg := coalesce(v_room.config, '{}'::jsonb);
  v_columns_count := coalesce(jsonb_array_length(v_prev_cfg -> 'columns'), 3);
  v_next_index := coalesce((v_prev_cfg ->> 'currentTallyColumnIndex')::int, 0) + 1;

  if v_next_index < v_columns_count then
    update public.rooms
    set config = jsonb_set(v_prev_cfg, '{currentTallyColumnIndex}', to_jsonb(v_next_index), true)
    where id = p_room_id;
  else
    v_total_rounds := coalesce((v_prev_cfg ->> 'totalRounds')::int, 5);
    v_is_last := v_room.current_round >= v_total_rounds;

    update public.rooms
    set phase = case when v_is_last then 'finished' else 'round_summary' end,
        status = case when v_is_last then 'finished' else 'playing' end,
        phase_ends_at = null
    where id = p_room_id;
  end if;

  return public.adedonha_get_snapshot(p_room_id);
end;
$$;

create or replace function public.adedonha_advance_round(
  p_room_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.rooms%rowtype;
  v_prev_cfg jsonb;
  v_total_rounds int;
  v_next_cfg jsonb;
begin
  if v_uid is null then
    raise exception 'Usuário não autenticado.';
  end if;

  select * into v_room
  from public.rooms
  where id = p_room_id and game_type = 'adedonha'
  for update;

  if not found then
    raise exception 'Sala de Adedonha não encontrada.';
  end if;

  if v_room.host_id <> v_uid then
    raise exception 'Somente o Moderador pode iniciar a próxima rodada.';
  end if;

  v_prev_cfg := coalesce(v_room.config, '{}'::jsonb);
  v_total_rounds := coalesce((v_prev_cfg ->> 'totalRounds')::int, 5);

  if v_room.current_round >= v_total_rounds then
    update public.rooms
    set phase = 'finished',
        status = 'finished',
        phase_ends_at = null
    where id = p_room_id;
  else
    v_next_cfg := v_prev_cfg || jsonb_build_object(
      'currentTallyColumnIndex', 0,
      'stopTriggeredBy', null
    );

    update public.rooms
    set phase = 'lobby',
        status = 'lobby',
        current_round = v_room.current_round + 1,
        current_letter = null,
        phase_ends_at = null,
        config = v_next_cfg
    where id = p_room_id;
  end if;

  return public.adedonha_get_snapshot(p_room_id);
end;
$$;

create or replace function public.adedonha_restart_match(
  p_room_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.rooms%rowtype;
  v_next_cfg jsonb;
begin
  if v_uid is null then
    raise exception 'Usuário não autenticado.';
  end if;

  select * into v_room
  from public.rooms
  where id = p_room_id and game_type = 'adedonha'
  for update;

  if not found then
    raise exception 'Sala de Adedonha não encontrada.';
  end if;

  if v_room.host_id <> v_uid then
    raise exception 'Somente o Moderador pode reiniciar a partida.';
  end if;

  delete from public.adedonha_submissions
  where room_id = p_room_id;

  update public.room_players
  set score = 0
  where room_id = p_room_id;

  v_next_cfg := coalesce(v_room.config, '{}'::jsonb) || jsonb_build_object(
    'usedLetters', '[]'::jsonb,
    'currentTallyColumnIndex', 0,
    'stopTriggeredBy', null,
    'stopCountsByUserId', '{}'::jsonb
  );

  update public.rooms
  set phase = 'lobby',
      status = 'lobby',
      current_round = 1,
      current_letter = null,
      phase_ends_at = null,
      config = v_next_cfg
  where id = p_room_id;

  return public.adedonha_get_snapshot(p_room_id);
end;
$$;
