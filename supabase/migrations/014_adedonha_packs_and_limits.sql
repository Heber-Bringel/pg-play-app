-- Spec 059 (#150): Amplia limite de colunas da Adedonha para 15 na RPC adedonha_update_config
-- mantendo preservação de selectedPacks no JSONB config.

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
    if coalesce(array_length(p_columns, 1), 0) < 1 or array_length(p_columns, 1) > 15 then
      raise exception 'A partida deve manter entre 1 e 15 colunas.';
    end if;
    v_next_cfg := jsonb_set(v_next_cfg, '{columns}', to_jsonb(p_columns), true);
  end if;

  update public.rooms
  set config = v_next_cfg
  where id = p_room_id;

  return public.adedonha_get_snapshot(p_room_id);
end;
$$;
