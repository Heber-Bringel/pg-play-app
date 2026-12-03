-- Migration 012: Voto único por jogador em "Levantar Dúvida" (bloqueio de auto-dúvida e duplicidade)

alter table public.adedonha_submissions
  add column if not exists doubt_user_ids jsonb not null default '[]'::jsonb;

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
        'doubt_user_ids', coalesce(s.doubt_user_ids, '[]'::jsonb),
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

create or replace function public.adedonha_raise_doubt(
  p_room_id uuid,
  p_submission_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.rooms;
  v_sub public.adedonha_submissions;
  v_doubters jsonb;
begin
  if v_uid is null then
    raise exception 'Usuário não autenticado.';
  end if;

  select * into v_room
  from public.rooms
  where id = p_room_id and game_type = 'adedonha';

  if not found or v_room.phase <> 'tally' then
    raise exception 'CONFLICT_PHASE: Dúvidas só podem ser levantadas durante a apuração.'
      using errcode = 'P0001';
  end if;

  select * into v_sub
  from public.adedonha_submissions
  where id = p_submission_id and room_id = p_room_id
  for update;

  if not found then
    raise exception 'Submissão não encontrada para levantar dúvida.';
  end if;

  if v_sub.user_id = v_uid then
    raise exception 'VALIDATION_SELF_DOUBT: Você não pode levantar dúvida sobre a própria resposta.'
      using errcode = 'P0001';
  end if;

  v_doubters := coalesce(v_sub.doubt_user_ids, '[]'::jsonb);
  if v_doubters ? v_uid::text then
    raise exception 'VALIDATION_DUPLICATE_DOUBT: Você já levantou dúvida sobre esta resposta.'
      using errcode = 'P0001';
  end if;

  update public.adedonha_submissions
  set doubt_count = doubt_count + 1,
      doubt_user_ids = v_doubters || to_jsonb(v_uid::text)
  where id = p_submission_id and room_id = p_room_id;
end;
$$;
