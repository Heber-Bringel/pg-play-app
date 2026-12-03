-- Migração 013: Guardas de fase em desenho_start_turn e saída atômica em desenho_leave_room (Issue #154)

drop function if exists public.desenho_start_turn(
  uuid,
  uuid,
  jsonb,
  int,
  int,
  text,
  text,
  text,
  jsonb,
  timestamptz
);

create or replace function public.desenho_start_turn(
  p_room_id uuid,
  p_drawer_id uuid,
  p_drawer_order jsonb,
  p_drawer_index int,
  p_round int,
  p_card_id text,
  p_secret_word text,
  p_category text,
  p_used_card_ids jsonb,
  p_phase_ends_at timestamptz,
  p_expected_phase text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.rooms%rowtype;
  v_clean_config jsonb;
begin
  if v_uid is null then
    raise exception 'Usuário não autenticado.';
  end if;

  select * into v_room
  from public.rooms
  where id = p_room_id and game_type = 'desenho'
  for update;

  if not found then
    raise exception 'Sala de Desenho Relâmpago não encontrada.';
  end if;

  if v_room.host_id <> v_uid then
    raise exception 'Somente o Moderador pode iniciar ou avançar o turno.';
  end if;

  if p_expected_phase is not null and v_room.phase <> p_expected_phase then
    raise exception 'CONFLICT_PHASE: A sala já avançou para outra fase.'
      using errcode = 'P0001';
  end if;

  insert into public.desenho_secrets (room_id, drawer_id, card_id, category, secret_word, updated_at)
  values (p_room_id, p_drawer_id, p_card_id, p_category, p_secret_word, now())
  on conflict (room_id)
  do update set
    drawer_id = excluded.drawer_id,
    card_id = excluded.card_id,
    category = excluded.category,
    secret_word = excluded.secret_word,
    updated_at = now();

  delete from public.desenho_guesses
  where room_id = p_room_id
    and round_number = p_round
    and drawer_index = p_drawer_index;

  v_clean_config := coalesce(v_room.config, '{}'::jsonb) || jsonb_build_object(
    'drawerOrder', coalesce(p_drawer_order, '[]'::jsonb),
    'currentDrawerIndex', p_drawer_index,
    'currentDrawerId', p_drawer_id::text,
    'currentCardCategory', p_category,
    'usedCardIds', coalesce(p_used_card_ids, '[]'::jsonb),
    'elements', '[]'::jsonb,
    'guessedPlayerIds', '[]'::jsonb
  );

  update public.rooms
  set phase = 'drawing',
      status = 'playing',
      current_round = p_round,
      phase_ends_at = p_phase_ends_at,
      config = v_clean_config
  where id = p_room_id;

  return jsonb_build_object('roomId', p_room_id, 'phase', 'drawing');
end;
$$;

create or replace function public.desenho_leave_room(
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
  v_remaining_count int := 0;
  v_next_host_id uuid;
  v_host_id uuid;
  v_next_phase text;
  v_next_status text;
  v_next_ends_at timestamptz;
  v_current_drawer_id text;
  v_drawer_order jsonb;
  v_guessed_ids jsonb;
  v_total_guessers int := 0;
  v_guessed_remaining int := 0;
  v_next_config jsonb;
begin
  if v_uid is null then
    raise exception 'Usuário não autenticado.';
  end if;

  select * into v_room
  from public.rooms
  where id = p_room_id and game_type = 'desenho'
  for update;

  if not found then
    return jsonb_build_object('roomDeleted', true);
  end if;

  delete from public.room_players
  where room_id = p_room_id and user_id = v_uid;

  select count(*) into v_remaining_count
  from public.room_players
  where room_id = p_room_id;

  if v_remaining_count = 0 then
    delete from public.rooms where id = p_room_id;
    return jsonb_build_object('roomDeleted', true);
  end if;

  v_host_id := v_room.host_id;
  if v_room.host_id = v_uid then
    select user_id into v_next_host_id
    from public.room_players
    where room_id = p_room_id
    order by is_host desc, id asc
    limit 1;

    if v_next_host_id is not null then
      v_host_id := v_next_host_id;
      update public.room_players
      set is_host = (user_id = v_next_host_id)
      where room_id = p_room_id;
    end if;
  end if;

  select coalesce(jsonb_agg(elem), '[]'::jsonb)
  into v_drawer_order
  from jsonb_array_elements_text(coalesce(v_room.config->'drawerOrder', '[]'::jsonb)) as elem
  where elem <> v_uid::text;

  select coalesce(jsonb_agg(elem), '[]'::jsonb)
  into v_guessed_ids
  from jsonb_array_elements_text(coalesce(v_room.config->'guessedPlayerIds', '[]'::jsonb)) as elem
  where elem <> v_uid::text;

  v_next_phase := v_room.phase;
  v_next_status := v_room.status;
  v_next_ends_at := v_room.phase_ends_at;
  v_current_drawer_id := coalesce(v_room.config->>'currentDrawerId', '');

  if v_room.phase <> 'lobby' and v_remaining_count < 2 then
    v_next_phase := 'finished';
    v_next_status := 'finished';
    v_next_ends_at := null;
  elsif v_room.phase = 'drawing' then
    if v_current_drawer_id = v_uid::text then
      v_next_phase := 'turn_summary';
      v_next_ends_at := null;
    else
      select count(*) into v_total_guessers
      from public.room_players
      where room_id = p_room_id
        and user_id::text <> v_current_drawer_id;

      select count(*) into v_guessed_remaining
      from public.room_players rp
      where rp.room_id = p_room_id
        and rp.user_id::text <> v_current_drawer_id
        and exists (
          select 1
          from jsonb_array_elements_text(v_guessed_ids) as g(uid_text)
          where g.uid_text = rp.user_id::text
        );

      if v_total_guessers > 0 and v_guessed_remaining >= v_total_guessers then
        v_next_phase := 'turn_summary';
        v_next_ends_at := null;
      end if;
    end if;
  end if;

  v_next_config := coalesce(v_room.config, '{}'::jsonb) || jsonb_build_object(
    'drawerOrder', v_drawer_order,
    'guessedPlayerIds', v_guessed_ids
  );

  update public.rooms
  set host_id = v_host_id,
      phase = v_next_phase,
      status = v_next_status,
      phase_ends_at = v_next_ends_at,
      config = v_next_config
  where id = p_room_id;

  return jsonb_build_object(
    'roomDeleted', false,
    'hostId', v_host_id,
    'phase', v_next_phase
  );
end;
$$;

grant execute on function public.desenho_start_turn(
  uuid,
  uuid,
  jsonb,
  int,
  int,
  text,
  text,
  text,
  jsonb,
  timestamptz,
  text
) to authenticated;

grant execute on function public.desenho_leave_room(uuid) to authenticated;
