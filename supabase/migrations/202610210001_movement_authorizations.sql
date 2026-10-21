create table if not exists public.movement_authorizations (
  id uuid primary key default gen_random_uuid(),
  operation text not null check (operation in ('abono', 'pago', 'editar_cliente', 'eliminar_cliente')),
  requested_by text not null,
  requested_by_name text not null,
  payload jsonb not null,
  summary jsonb not null,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'completed', 'rejected')),
  created_at timestamptz not null default now(),
  approved_by text,
  approved_at timestamptz,
  token_hash text,
  expires_at timestamptz,
  completed_at timestamptz,
  rejected_by text
);

create index if not exists movement_authorizations_requester_status_idx
  on public.movement_authorizations (requested_by, status, created_at desc);

create index if not exists movement_authorizations_status_created_idx
  on public.movement_authorizations (status, created_at desc);

alter table public.movement_authorizations enable row level security;

revoke all on public.movement_authorizations from anon, authenticated;
grant all on public.movement_authorizations to service_role;

create or replace function public.complete_movement_authorization(
  p_request_id uuid,
  p_requested_by text,
  p_token_hash text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_request public.movement_authorizations%rowtype;
  v_client record;
  v_amount numeric;
  v_new_total numeric;
  v_folio text;
  v_now timestamptz := clock_timestamp();
begin
  select *
    into v_request
    from public.movement_authorizations
   where id = p_request_id
   for update;

  if not found
    or v_request.requested_by <> p_requested_by
    or v_request.status <> 'approved'
    or v_request.expires_at is null
    or v_request.expires_at <= v_now
    or v_request.token_hash is distinct from p_token_hash
  then
    raise exception 'La solicitud o el token no son válidos o ya expiraron.'
      using errcode = 'P0001';
  end if;

  if v_request.operation in ('abono', 'pago') then
    v_amount := nullif(v_request.payload->>'monto', '')::numeric;
    if v_amount is null or v_amount <= 0 then
      raise exception 'El monto de la solicitud no es válido.'
        using errcode = 'P0001';
    end if;

    select id, nombre, telefono, costo_total, total_pagado
      into v_client
      from public.clientes
     where id::text = v_request.payload->>'clienteId'
     for update;

    if not found then
      raise exception 'El cliente solicitado ya no existe.'
        using errcode = 'P0001';
    end if;

    if v_request.operation = 'abono' then
      v_folio := 'RV-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));

      insert into public.abonos (cliente_id, monto, metodo_pago, folio, usuario_id)
      values (
        v_client.id,
        v_amount,
        v_request.payload->>'metodoPago',
        v_folio,
        null
      );

      v_new_total := coalesce(v_client.total_pagado, 0) + v_amount;
      update public.clientes
         set total_pagado = v_new_total
       where id::text = v_request.payload->>'clienteId';

      update public.movement_authorizations
         set status = 'completed', completed_at = v_now
       where id = p_request_id;

      return jsonb_build_object(
        'recibo',
        jsonb_build_object(
          'folio', v_folio,
          'fecha', v_now,
          'cliente', jsonb_build_object('nombre', v_client.nombre, 'telefono', v_client.telefono),
          'costoTotal', coalesce(v_client.costo_total, 0),
          'saldoAnterior', coalesce(v_client.costo_total, 0) - coalesce(v_client.total_pagado, 0),
          'montoAbonado', v_amount,
          'nuevoSaldo', coalesce(v_client.costo_total, 0) - v_new_total,
          'metodoPago', v_request.payload->>'metodoPago'
        )
      );
    end if;

    insert into public.pagos (cliente_id, monto, metodo_pago, fecha_pago)
    values (
      v_client.id,
      v_amount,
      v_request.payload->>'metodoPago',
      (v_request.payload->>'fechaPago')::timestamptz
    );

    update public.movement_authorizations
       set status = 'completed', completed_at = v_now
     where id = p_request_id;

    return jsonb_build_object('success', true);
  end if;

  if v_request.operation = 'editar_cliente' then
    if nullif(v_request.payload->'cliente'->>'agente_id', '') is not null
      and not exists (
        select 1
          from public.usuarios u
         where u.id::text = v_request.payload->'cliente'->>'agente_id'
      )
    then
      raise exception 'El asesor seleccionado ya no existe.'
        using errcode = 'P0001';
    end if;

    update public.clientes
       set nombre = v_request.payload->'cliente'->>'nombre',
           telefono = v_request.payload->'cliente'->>'telefono',
           correo = v_request.payload->'cliente'->>'correo',
           edad = nullif(v_request.payload->'cliente'->>'edad', '')::integer,
           sexo = v_request.payload->'cliente'->>'sexo',
           agente_id = (
             select u.id
               from public.usuarios u
              where u.id::text = v_request.payload->'cliente'->>'agente_id'
           ),
           costo_total = nullif(v_request.payload->'cliente'->>'costo_total', '')::numeric,
           notas = v_request.payload->'cliente'->>'notas',
           no_aplica_cas = coalesce((v_request.payload->'cliente'->>'no_aplica_cas')::boolean, false),
           no_aplica_consulado = coalesce((v_request.payload->'cliente'->>'no_aplica_consulado')::boolean, false)
     where id::text = v_request.payload->>'clienteId';

    if not found then
      raise exception 'El cliente solicitado ya no existe.'
        using errcode = 'P0001';
    end if;

    if v_request.payload ? 'servicios' then
      delete from public.cliente_servicios
       where cliente_id::text = v_request.payload->>'clienteId';

      insert into public.cliente_servicios (
        cliente_id, servicio_id, fecha_cas, fecha_consulado, no_aplica_cas, no_aplica_consulado
      )
      select
        c.id,
        (s.value->>'servicio_id')::integer,
        nullif(s.value->>'fecha_cas', '')::date,
        nullif(s.value->>'fecha_consulado', '')::date,
        coalesce((s.value->>'no_aplica_cas')::boolean, false),
        coalesce((s.value->>'no_aplica_consulado')::boolean, false)
      from public.clientes c
      cross join lateral jsonb_array_elements(v_request.payload->'servicios') as s(value)
      where c.id::text = v_request.payload->>'clienteId'
        and nullif(s.value->>'servicio_id', '') is not null;
    end if;

    if v_request.payload ? 'familiares' then
      delete from public.cliente_familiares
       where cliente_id::text = v_request.payload->>'clienteId';

      insert into public.cliente_familiares (cliente_id, nombre, parentesco, edad, sexo)
      select
        c.id,
        f.value->>'nombre',
        f.value->>'parentesco',
        nullif(f.value->>'edad', '')::integer,
        f.value->>'sexo'
      from public.clientes c
      cross join lateral jsonb_array_elements(v_request.payload->'familiares') as f(value)
      where c.id::text = v_request.payload->>'clienteId'
        and nullif(trim(f.value->>'nombre'), '') is not null;
    end if;

    update public.movement_authorizations
       set status = 'completed', completed_at = v_now
     where id = p_request_id;

    return jsonb_build_object('success', true);
  end if;

  if v_request.operation = 'eliminar_cliente' then
    delete from public.clientes
     where id::text = v_request.payload->>'clienteId';

    if not found then
      raise exception 'El cliente solicitado ya no existe.'
        using errcode = 'P0001';
    end if;

    update public.movement_authorizations
       set status = 'completed', completed_at = v_now
     where id = p_request_id;

    return jsonb_build_object('success', true);
  end if;

  raise exception 'El tipo de operación no está permitido.'
    using errcode = 'P0001';
end;
$$;

revoke all on function public.complete_movement_authorization(uuid, text, text) from public, anon, authenticated;
grant execute on function public.complete_movement_authorization(uuid, text, text) to service_role;
