import { createClient } from '@/utils/supabase/server';
import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';

export async function POST(request: Request) {
  try {
    const { clienteId, monto, metodoPago } = await request.json();
    
    if (!clienteId || !monto || monto <= 0) {
      return NextResponse.json({ success: false, error: 'Datos inválidos' }, { status: 400 });
    }

    const supabase = await createClient();
    
    // Obtener cliente
    const { data: cliente, error: errorCliente } = await supabase
      .from('clientes')
      .select('id, nombre, telefono, costo_total, total_pagado')
      .eq('id', clienteId)
      .single();
    
    if (errorCliente || !cliente) {
      return NextResponse.json({ success: false, error: 'Cliente no encontrado' }, { status: 404 });
    }
    
    const saldoAnterior = (cliente.costo_total || 0) - (cliente.total_pagado || 0);
    const nuevoTotalPagado = (cliente.total_pagado || 0) + monto;
    const nuevoSaldo = (cliente.costo_total || 0) - nuevoTotalPagado;
    const folio = `RV-${Date.now().toString().slice(-8)}`;
    
    const { data: { user } } = await supabase.auth.getUser();
    
    // Registrar abono
    const { error: errorAbono } = await supabase.from('abonos').insert([{
      cliente_id: clienteId,
      monto,
      metodo_pago: metodoPago || 'Efectivo',
      folio,
      usuario_id: user?.id || null
    }]);
    
    if (errorAbono) {
      return NextResponse.json({ success: false, error: errorAbono.message }, { status: 500 });
    }
    
    // Actualizar cliente
    const { error: errorUpdate } = await supabase
      .from('clientes')
      .update({ total_pagado: nuevoTotalPagado })
      .eq('id', clienteId);
    
    if (errorUpdate) {
      return NextResponse.json({ success: false, error: errorUpdate.message }, { status: 500 });
    }
    
    revalidatePath('/recepcion');
    
    return NextResponse.json({
      success: true,
      recibo: {
        folio,
        fecha: new Date().toISOString(),
        cliente: { nombre: cliente.nombre, telefono: cliente.telefono },
        costoTotal: cliente.costo_total || 0,
        saldoAnterior,
        montoAbonado: monto,
        nuevoSaldo,
        metodoPago: metodoPago || 'Efectivo'
      }
    });
  } catch (e) {
    return NextResponse.json({ success: false, error: 'Error del servidor' }, { status: 500 });
  }
}