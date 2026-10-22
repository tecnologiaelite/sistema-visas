create or replace function public.registrar_abono_recepcion(
  p_cliente_id text,
  p_monto numeric,
  p_metodo_pago text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_cliente record;
  v_total_pagado numeric;
  v_folio text := 'RV-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  v_fecha timestamptz := clock_timestamp();
begin
  if p_cliente_id is null or trim(p_cliente_id) = '' then
    raise exception 'El cliente seleccionado no es válido.';
  end if;

  if p_monto is null or p_monto <= 0 then
    raise exception 'El monto del abono debe ser mayor que cero.';
  end if;

  if p_metodo_pago is null
    or p_metodo_pago not in ('Efectivo', 'Tarjeta', 'Transferencia', 'Cheque')
  then
    raise exception 'El método de pago no es válido.';
  end if;

  select id, nombre, telefono, costo_total, total_pagado
    into v_cliente
    from public.clientes
   where id::text = p_cliente_id
   for update;

  if not found then
    raise exception 'El cliente seleccionado ya no existe.';
  end if;

  v_total_pagado := coalesce(v_cliente.total_pagado, 0) + p_monto;

  insert into public.abonos (cliente_id, monto, metodo_pago, folio, usuario_id)
  values (v_cliente.id, p_monto, p_metodo_pago, v_folio, null);

  update public.clientes
     set total_pagado = v_total_pagado
   where id = v_cliente.id;

  return jsonb_build_object(
    'recibo',
    jsonb_build_object(
      'folio', v_folio,
      'fecha', v_fecha,
      'cliente', jsonb_build_object('nombre', v_cliente.nombre, 'telefono', v_cliente.telefono),
      'costoTotal', coalesce(v_cliente.costo_total, 0),
      'saldoAnterior', coalesce(v_cliente.costo_total, 0) - coalesce(v_cliente.total_pagado, 0),
      'montoAbonado', p_monto,
      'nuevoSaldo', coalesce(v_cliente.costo_total, 0) - v_total_pagado,
      'metodoPago', p_metodo_pago
    )
  );
end;
$$;

revoke all on function public.registrar_abono_recepcion(text, numeric, text) from public, anon, authenticated;
grant execute on function public.registrar_abono_recepcion(text, numeric, text) to service_role;
