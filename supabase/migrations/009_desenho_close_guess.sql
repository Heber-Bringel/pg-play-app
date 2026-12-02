-- Migração 009: Aviso de Proximidade nos Palpites Estilo Gartic ("É quase isso!") (UC12, RF43, RNF11)
-- Adiciona coluna is_close em public.desenho_guesses, funções puras Damerau-Levenshtein OSA em plpgsql
-- e atualiza public.desenho_submit_guess com mascaramento anti-spoiler ("Quase lá!") e retorno de isClose.

alter table public.desenho_guesses
  add column if not exists is_close boolean not null default false;

create or replace function public.desenho_normalize_guess(p_input text)
returns text
language sql
immutable
set search_path = public
as $$
  select regexp_replace(
    lower(
      translate(
        btrim(coalesce(p_input, '')),
        'ÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑáàâãäéèêëíìîïóòôõöúùûüçñ',
        'aaaaaeeeeiiiiooooouuuucnaaaaaeeeeiiiiooooouuuucn'
      )
    ),
    '\s+',
    ' ',
    'g'
  );
$$;

create or replace function public.desenho_osa_distance(
  p_a text,
  p_b text
)
returns integer
language plpgsql
immutable
strict
set search_path = public
as $$
declare
  v_m integer := char_length(p_a);
  v_n integer := char_length(p_b);
  v_prev2 integer[];
  v_prev1 integer[];
  v_curr integer[];
  v_ca text;
  v_ca_prev text := '';
  v_cb text;
  v_cb_prev text;
  v_cost integer;
  v_best integer;
  i integer;
  j integer;
begin
  if p_a = p_b then
    return 0;
  end if;
  if v_m = 0 then
    return v_n;
  end if;
  if v_n = 0 then
    return v_m;
  end if;

  v_prev1 := array_fill(0, array[v_n + 1]);
  for j in 0..v_n loop
    v_prev1[j + 1] := j;
  end loop;

  for i in 1..v_m loop
    v_curr := array_fill(0, array[v_n + 1]);
    v_curr[1] := i;
    v_ca := substr(p_a, i, 1);
    if i > 1 then
      v_ca_prev := substr(p_a, i - 1, 1);
    end if;

    for j in 1..v_n loop
      v_cb := substr(p_b, j, 1);
      v_cost := case when v_ca = v_cb then 0 else 1 end;

      v_best := least(
        v_prev1[j + 1] + 1,
        v_curr[j] + 1,
        v_prev1[j] + v_cost
      );

      if i > 1 and j > 1 then
        v_cb_prev := substr(p_b, j - 1, 1);
        if v_ca = v_cb_prev and v_ca_prev = v_cb then
          v_best := least(v_best, v_prev2[j - 1] + 1);
        end if;
      end if;

      v_curr[j + 1] := v_best;
    end loop;

    v_prev2 := v_prev1;
    v_prev1 := v_curr;
  end loop;

  return v_prev1[v_n + 1];
end;
$$;

create or replace function public.desenho_guess_is_close(
  p_guess text,
  p_secret text
)
returns boolean
language plpgsql
immutable
set search_path = public
as $$
declare
  v_norm_guess text := public.desenho_normalize_guess(p_guess);
  v_norm_secret text := public.desenho_normalize_guess(p_secret);
  v_g text;
  v_s text;
  v_len_g integer;
  v_len_s integer;
  v_max_dist integer;
begin
  if v_norm_guess = '' or v_norm_secret = '' or v_norm_guess = v_norm_secret then
    return false;
  end if;

  v_g := regexp_replace(v_norm_guess, '\s+', '', 'g');
  v_s := regexp_replace(v_norm_secret, '\s+', '', 'g');
  v_len_g := char_length(v_g);
  v_len_s := char_length(v_s);

  if v_len_g < 3 or v_len_s <= 3 then
    return false;
  end if;

  if v_g = v_s then
    return true;
  end if;

  if v_g = v_s || 's'
     or v_g = v_s || 'es'
     or v_s = v_g || 's'
     or v_s = v_g || 'es' then
    return true;
  end if;

  v_max_dist := case when v_len_s <= 6 then 1 else 2 end;
  if abs(v_len_g - v_len_s) > v_max_dist then
    return false;
  end if;

  return public.desenho_osa_distance(v_g, v_s) <= v_max_dist;
end;
$$;

create or replace function public.desenho_submit_guess(
  p_room_id uuid,
  p_text text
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
  v_secret public.desenho_secrets%rowtype;
  v_clean_text text := btrim(coalesce(p_text, ''));
  v_is_correct boolean := false;
  v_is_close boolean := false;
  v_drawer_index int;
  v_correct_count int := 0;
  v_guesser_points int := 0;
  v_drawer_points int := 0;
  v_total_guessers int := 0;
  v_guessed_ids jsonb;
  v_drawing_scores jsonb;
  v_first_counts jsonb;
  v_next_phase text := 'drawing';
begin
  if v_uid is null then
    raise exception 'Usuário não autenticado.';
  end if;

  if length(v_clean_text) = 0 then
    raise exception 'Digite um palpite antes de enviar.';
  end if;

  select * into v_room
  from public.rooms
  where id = p_room_id and game_type = 'desenho'
  for update;

  if not found or v_room.phase <> 'drawing' then
    raise exception 'A sala não está aceitando palpites neste momento.';
  end if;

  select * into v_player
  from public.room_players
  where room_id = p_room_id and user_id = v_uid;

  if not found then
    raise exception 'Jogador não encontrado na sala.';
  end if;

  select * into v_secret
  from public.desenho_secrets
  where room_id = p_room_id;

  if not found then
    raise exception 'Nenhuma palavra ativa para este turno.';
  end if;

  if v_secret.drawer_id = v_uid then
    raise exception 'O desenhista da vez não pode enviar palpites.';
  end if;

  v_drawer_index := coalesce((v_room.config->>'currentDrawerIndex')::int, 0);

  if exists (
    select 1 from public.desenho_guesses
    where room_id = p_room_id
      and round_number = v_room.current_round
      and drawer_index = v_drawer_index
      and user_id = v_uid
      and is_correct = true
  ) then
    raise exception 'Você já acertou a palavra deste turno.';
  end if;

  v_is_correct := (
    public.desenho_normalize_guess(v_clean_text) =
    public.desenho_normalize_guess(v_secret.secret_word)
  );

  if v_is_correct then
    select count(*) into v_correct_count
    from public.desenho_guesses
    where room_id = p_room_id
      and round_number = v_room.current_round
      and drawer_index = v_drawer_index
      and is_correct = true;

    if v_correct_count = 0 then
      v_guesser_points := 20;
      v_drawer_points := 10;
    elsif v_correct_count = 1 then
      v_guesser_points := 15;
      v_drawer_points := 5;
    else
      v_guesser_points := 10;
      v_drawer_points := 5;
    end if;

    insert into public.desenho_guesses (
      room_id, round_number, drawer_index, user_id, player_nickname,
      guess_text, is_correct, is_close, points_awarded
    )
    values (
      p_room_id, v_room.current_round, v_drawer_index, v_uid, v_player.nickname,
      'Acertou a palavra!', true, false, v_guesser_points
    );

    update public.room_players
    set score = score + v_guesser_points
    where room_id = p_room_id and user_id = v_uid;

    update public.room_players
    set score = score + v_drawer_points
    where room_id = p_room_id and user_id = v_secret.drawer_id;

    v_guessed_ids := coalesce(v_room.config->'guessedPlayerIds', '[]'::jsonb) || to_jsonb(v_uid::text);
    v_drawing_scores := coalesce(v_room.config->'drawingScoresByUserId', '{}'::jsonb);
    v_drawing_scores := jsonb_set(
      v_drawing_scores,
      array[v_secret.drawer_id::text],
      to_jsonb(coalesce((v_drawing_scores->>v_secret.drawer_id::text)::int, 0) + v_drawer_points),
      true
    );

    v_first_counts := coalesce(v_room.config->'firstGuessCountsByUserId', '{}'::jsonb);
    if v_correct_count = 0 then
      v_first_counts := jsonb_set(
        v_first_counts,
        array[v_uid::text],
        to_jsonb(coalesce((v_first_counts->>v_uid::text)::int, 0) + 1),
        true
      );
    end if;

    select count(*) into v_total_guessers
    from public.room_players
    where room_id = p_room_id and user_id <> v_secret.drawer_id;

    if (v_correct_count + 1) >= greatest(v_total_guessers, 1) then
      v_next_phase := 'turn_summary';
    end if;

    update public.rooms
    set phase = v_next_phase,
        phase_ends_at = case when v_next_phase = 'turn_summary' then null else phase_ends_at end,
        config = coalesce(v_room.config, '{}'::jsonb) || jsonb_build_object(
          'guessedPlayerIds', v_guessed_ids,
          'drawingScoresByUserId', v_drawing_scores,
          'firstGuessCountsByUserId', v_first_counts
        )
    where id = p_room_id;
  else
    v_is_close := public.desenho_guess_is_close(v_clean_text, v_secret.secret_word);

    insert into public.desenho_guesses (
      room_id, round_number, drawer_index, user_id, player_nickname,
      guess_text, is_correct, is_close, points_awarded
    )
    values (
      p_room_id,
      v_room.current_round,
      v_drawer_index,
      v_uid,
      v_player.nickname,
      case when v_is_close then 'Quase lá!' else v_clean_text end,
      false,
      v_is_close,
      0
    );
  end if;

  return jsonb_build_object(
    'isCorrect', v_is_correct,
    'isClose', v_is_close,
    'pointsAwarded', v_guesser_points,
    'phase', v_next_phase
  );
end;
$$;

grant execute on function public.desenho_osa_distance(text, text) to authenticated;
grant execute on function public.desenho_guess_is_close(text, text) to authenticated;
grant execute on function public.desenho_submit_guess(uuid, text) to authenticated;
