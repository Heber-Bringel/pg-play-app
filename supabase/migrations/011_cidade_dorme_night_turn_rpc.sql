-- Migration 011: Avanço noturno atômico no Cidade Dorme pulando papéis já revelados como mortos (Issue #145, RNF11)

create or replace function public.cidade_dorme_resolve_dawn(
  p_room_id uuid,
  p_debate_ends_at timestamptz default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.rooms%rowtype;
  v_attacked_id uuid;
  v_protected_id uuid;
  v_attacked_nick text := null;
  v_attacked_role text := null;
  v_saved boolean := false;
  v_reveal_role boolean := true;
  v_angel_alive boolean := false;
  v_detective_alive boolean := false;
  v_has_pending_turn boolean := false;
  v_alive_assassins int := 0;
  v_alive_innocents int := 0;
  v_winner text := null;
  v_caption text;
  v_dawn_report jsonb;
  v_next_phase text;
  v_next_status text;
  v_next_ends_at timestamptz;
begin
  select * into v_room from public.rooms where id = p_room_id for update;
  if not found or v_room.phase not in ('night_assassin', 'night_angel', 'night_detective') then
    raise exception 'O amanhecer só ocorre após a conclusão dos turnos da noite.';
  end if;

  v_reveal_role := coalesce((v_room.config->'config'->>'revealRoleOnDeath')::boolean, true);

  if v_room.phase <> 'night_detective' then
    if not v_reveal_role then
      v_has_pending_turn := true;
    else
      select exists (
        select 1
        from public.room_players rp
        join public.cidade_dorme_secrets s
          on s.room_id = rp.room_id and s.user_id = rp.user_id
        where rp.room_id = p_room_id and rp.is_alive = true and s.secret_role = 'anjo'
      ) into v_angel_alive;

      select exists (
        select 1
        from public.room_players rp
        join public.cidade_dorme_secrets s
          on s.room_id = rp.room_id and s.user_id = rp.user_id
        where rp.room_id = p_room_id and rp.is_alive = true and s.secret_role = 'detetive'
      ) into v_detective_alive;

      if v_room.phase = 'night_assassin' and (v_angel_alive or v_detective_alive) then
        v_has_pending_turn := true;
      elsif v_room.phase = 'night_angel' and v_detective_alive then
        v_has_pending_turn := true;
      end if;
    end if;

    if v_has_pending_turn then
      raise exception 'O amanhecer só ocorre após a conclusão dos turnos da noite.';
    end if;
  end if;

  select nullif(target_id, '')::uuid into v_attacked_id
  from public.cidade_dorme_actions
  where room_id = p_room_id and round_number = v_room.current_round and kind = 'night_assassin'
  order by created_at desc
  limit 1;

  select nullif(target_id, '')::uuid into v_protected_id
  from public.cidade_dorme_actions
  where room_id = p_room_id and round_number = v_room.current_round and kind = 'night_angel'
  order by created_at desc
  limit 1;

  if v_attacked_id is not null then
    select rp.nickname, s.secret_role
    into v_attacked_nick, v_attacked_role
    from public.room_players rp
    left join public.cidade_dorme_secrets s
      on s.room_id = rp.room_id and s.user_id = rp.user_id
    where rp.room_id = p_room_id and rp.user_id = v_attacked_id;

    v_saved := (v_protected_id is not null and v_protected_id = v_attacked_id);
    if not v_saved then
      update public.room_players
      set is_alive = false, has_voted = false
      where room_id = p_room_id and user_id = v_attacked_id;
    end if;
  end if;

  update public.room_players
  set has_voted = false
  where room_id = p_room_id;

  select
    count(*) filter (where s.secret_role = 'assassino'),
    count(*) filter (where coalesce(s.secret_role, 'cidadao') <> 'assassino')
  into v_alive_assassins, v_alive_innocents
  from public.room_players rp
  left join public.cidade_dorme_secrets s
    on s.room_id = rp.room_id and s.user_id = rp.user_id
  where rp.room_id = p_room_id and rp.is_alive = true;

  if v_alive_assassins = 0 then
    v_winner := 'cidade';
  elsif v_alive_assassins >= v_alive_innocents then
    v_winner := 'infiltrados';
  end if;

  v_dawn_report := jsonb_build_object(
    'roundNumber', v_room.current_round,
    'attackedPlayerId', v_attacked_id,
    'attackedNickname', v_attacked_nick,
    'savedByAngel', v_saved,
    'eliminatedPlayerId', case when v_saved then null else v_attacked_id end,
    'eliminatedNickname', case when v_saved then null else v_attacked_nick end,
    'eliminatedRole', case when not v_saved and v_attacked_id is not null and v_reveal_role then v_attacked_role else null end
  );

  if v_winner = 'infiltrados' then
    v_caption := case
      when v_attacked_nick is not null then format('A cidade acorda! Triste notícia na cidade: %s foi eliminado durante a noite. Os Assassinos atingiram a paridade e venceram a partida!', v_attacked_nick)
      else 'A cidade acorda! Os Assassinos atingiram a paridade numérica e venceram a partida!'
    end;
  elsif v_winner = 'cidade' then
    v_caption := 'A cidade acorda! Todos os Assassinos foram neutralizados. Vitória da Cidade!';
  elsif v_saved then
    v_caption := 'A cidade acorda! Todos podem abrir os olhos. A madrugada foi tensa, mas o Anjo protegeu a vítima a tempo! Ninguém foi eliminado!';
  elsif v_attacked_nick is not null then
    v_caption := format('A cidade acorda! Todos podem abrir os olhos. Triste notícia na cidade: %s foi eliminado durante a noite.', v_attacked_nick);
  else
    v_caption := 'A cidade acorda! Todos podem abrir os olhos. Ninguém foi eliminado durante a noite.';
  end if;

  v_next_phase := case when v_winner is not null then 'finished' else 'day_debate' end;
  v_next_status := case when v_winner is not null then 'finished' else 'playing' end;
  v_next_ends_at := case
    when v_winner is not null then null
    else coalesce(p_debate_ends_at, now() + (coalesce((v_room.config->'config'->>'dayDebateSeconds')::int, 120) * interval '1 second'))
  end;

  update public.rooms
  set phase = v_next_phase,
      status = v_next_status,
      phase_ends_at = v_next_ends_at,
      narrator_caption = v_caption,
      config = coalesce(v_room.config, '{}'::jsonb) || jsonb_build_object(
        'dawnReport', v_dawn_report,
        'voteReport', null,
        'winner', v_winner,
        'narratorCaption', v_caption,
        'phaseEndsAt', case when v_next_ends_at is null then null else to_char(v_next_ends_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') end
      )
  where id = p_room_id;

  return jsonb_build_object('roomId', p_room_id, 'phase', v_next_phase, 'dawnReport', v_dawn_report);
end;
$$;

create or replace function public.cidade_dorme_advance_night_turn(
  p_room_id uuid,
  p_expected_phase text default null,
  p_expected_round int default null,
  p_now_ms bigint default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.rooms%rowtype;
  v_reveal_role boolean := true;
  v_night_sec int := 15;
  v_debate_sec int := 120;
  v_angel_alive boolean := false;
  v_detective_alive boolean := false;
  v_next_phase text := 'dawn';
  v_sleep_part text;
  v_wake_part text;
  v_caption text;
  v_base_time timestamptz;
  v_next_ends_at timestamptz;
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
    raise exception 'Somente o Moderador pode avançar o turno da noite.';
  end if;

  if p_expected_phase is not null and v_room.phase <> p_expected_phase then
    return jsonb_build_object('roomId', p_room_id, 'phase', v_room.phase, 'skipped', true);
  end if;

  if p_expected_round is not null and v_room.current_round <> p_expected_round then
    return jsonb_build_object('roomId', p_room_id, 'phase', v_room.phase, 'skipped', true);
  end if;

  if v_room.phase not in ('night_assassin', 'night_angel', 'night_detective') then
    if p_expected_phase is not null then
      return jsonb_build_object('roomId', p_room_id, 'phase', v_room.phase, 'skipped', true);
    end if;
    raise exception 'O avanço automático só está disponível durante os turnos da noite.';
  end if;

  v_reveal_role := coalesce((v_room.config->'config'->>'revealRoleOnDeath')::boolean, true);
  v_night_sec := coalesce((v_room.config->'config'->>'nightTurnSeconds')::int, 15);
  v_debate_sec := coalesce((v_room.config->'config'->>'dayDebateSeconds')::int, 120);

  if not v_reveal_role then
    v_angel_alive := true;
    v_detective_alive := true;
  else
    select exists (
      select 1
      from public.room_players rp
      join public.cidade_dorme_secrets s
        on s.room_id = rp.room_id and s.user_id = rp.user_id
      where rp.room_id = p_room_id and rp.is_alive = true and s.secret_role = 'anjo'
    ) into v_angel_alive;

    select exists (
      select 1
      from public.room_players rp
      join public.cidade_dorme_secrets s
        on s.room_id = rp.room_id and s.user_id = rp.user_id
      where rp.room_id = p_room_id and rp.is_alive = true and s.secret_role = 'detetive'
    ) into v_detective_alive;
  end if;

  if v_room.phase = 'night_assassin' then
    if v_angel_alive then
      v_next_phase := 'night_angel';
    elsif v_detective_alive then
      v_next_phase := 'night_detective';
    else
      v_next_phase := 'dawn';
    end if;
  elsif v_room.phase = 'night_angel' then
    if v_detective_alive then
      v_next_phase := 'night_detective';
    else
      v_next_phase := 'dawn';
    end if;
  else
    v_next_phase := 'dawn';
  end if;

  v_base_time := case
    when p_now_ms is not null then to_timestamp(p_now_ms / 1000.0)
    else now()
  end;

  if v_next_phase = 'dawn' then
    return public.cidade_dorme_resolve_dawn(
      p_room_id,
      v_base_time + (v_debate_sec * interval '1 second')
    );
  end if;

  v_sleep_part := case
    when v_room.phase = 'night_assassin' then 'Assassino, volte a dormir e feche os olhos.'
    else 'Anjo, volte a dormir e feche os olhos.'
  end;
  v_wake_part := case
    when v_next_phase = 'night_angel' then 'Anjo, acorde e escolha quem você deseja proteger esta noite.'
    else 'Detetive, acorde e aponte um suspeito para investigar.'
  end;
  v_caption := v_sleep_part || ' ' || v_wake_part;

  v_next_ends_at := v_base_time + (v_night_sec * interval '1 second');
  v_next_config := coalesce(v_room.config, '{}'::jsonb) || jsonb_build_object(
    'narratorCaption', v_caption,
    'phaseEndsAt', to_char(v_next_ends_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
  );

  update public.rooms
  set phase = v_next_phase,
      status = 'playing',
      phase_ends_at = v_next_ends_at,
      narrator_caption = v_caption,
      config = v_next_config
  where id = p_room_id;

  return jsonb_build_object(
    'roomId', p_room_id,
    'phase', v_next_phase,
    'currentRound', v_room.current_round
  );
end;
$$;
