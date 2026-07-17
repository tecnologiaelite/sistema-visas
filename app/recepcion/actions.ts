'use server'
import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

export async function registrarCliente(formData: FormData) {
  const supabase = await createClient()
  const id = formData.get('id') as string | null;

  // 1. Datos principales del cliente (Titular)
  const dataCliente = {
    nombre: formData.get('nombre') as string,
    telefono: formData.get('telefono') as string || null,
    correo: formData.get('correo') as string || null,
    edad: formData.get('edad') ? parseInt(formData.get('edad') as string) : null,
    sexo: formData.get('sexo') as string || null,
    agente_id: formData.get('agente_id') as string || null,
    costo_total: parseFloat(formData.get('costo_total') as string) || 0,
    notas: formData.get('notas') as string || null,
    ...(!id && { total_pagado: 0, estado_visa: 'Pendiente' })
  }

  let clienteId = id;

  // 2. Insertar o Actualizar el cliente titular
  if (id) {
    const { error } = await supabase.from('clientes').update(dataCliente).eq('id', id);
    if (error) return { success: false, error: error.message };
  } else {
    const { data, error } = await supabase.from('clientes').insert([dataCliente]).select('id').single();
    if (error) return { success: false, error: error.message };
    clienteId = data.id;
  }

  // 3. Procesar Servicios Múltiples (desde JSON oculto)
  const serviciosJson = formData.get('servicios_json') as string;
  if (serviciosJson) {
    try {
      const servicios = JSON.parse(serviciosJson);
      if (id) {
        await supabase.from('cliente_servicios').delete().eq('cliente_id', clienteId);
      }
      if (servicios.length > 0) {
        const serviciosConCliente = servicios.map((s: any) => ({
          cliente_id: clienteId,
          servicio_id: parseInt(s.servicio_id),
          fecha_cas: s.fecha_cas || null,
          fecha_consulado: s.fecha_consulado || null
        }));
        await supabase.from('cliente_servicios').insert(serviciosConCliente);
      }
    } catch (e) {
      console.error("Error al procesar servicios:", e);
    }
  }

  // 4. Procesar Familiares (desde JSON oculto)
  const familiaresJson = formData.get('familiares_json') as string;
  if (familiaresJson) {
    try {
      const familiares = JSON.parse(familiaresJson);
      if (id) {
        await supabase.from('cliente_familiares').delete().eq('cliente_id', clienteId);
      }
      if (familiares.length > 0) {
        const familiaresConCliente = familiares.map((f: any) => ({
          cliente_id: clienteId,
          nombre: f.nombre,
          parentesco: f.parentesco,
          edad: f.edad ? parseInt(f.edad) : null,
          sexo: f.sexo
        }));
        await supabase.from('cliente_familiares').insert(familiaresConCliente);
      }
    } catch (e) {
      console.error("Error al procesar familiares:", e);
    }
  }

  revalidatePath('/recepcion')
  return { success: true }
}

export async function registrarAbono(clienteId: string, monto: number, metodoPago: string = 'Efectivo') {
  const supabase = await createClient()
  
  // 1. Obtener datos actuales del cliente
  const { data: cliente, error: errorCliente } = await supabase
    .from('clientes')
    .select('id, nombre, telefono, costo_total, total_pagado')
    .eq('id', clienteId)
    .single()
  
  if (errorCliente || !cliente) return { success: false, error: 'Cliente no encontrado' }
  
  const saldoAnterior = (cliente.costo_total || 0) - (cliente.total_pagado || 0)
  const nuevoTotalPagado = (cliente.total_pagado || 0) + monto
  const nuevoSaldo = (cliente.costo_total || 0) - nuevoTotalPagado
  
  // 2. Generar folio único
  const folio = `RV-${Date.now().toString().slice(-8)}`
  
  // 3. Obtener usuario actual
  const { data: { user } } = await supabase.auth.getUser()
  
  // 4. Registrar el abono en historial
  const { error: errorAbono } = await supabase.from('abonos').insert([{
    cliente_id: clienteId,
    monto: monto,
    metodo_pago: metodoPago,
    folio: folio,
    usuario_id: user?.id || null
  }])
  
  if (errorAbono) return { success: false, error: errorAbono.message }
  
  // 5. Actualizar el total pagado del cliente
  const { error: errorUpdate } = await supabase
    .from('clientes')
    .update({ total_pagado: nuevoTotalPagado })
    .eq('id', clienteId)
  
  if (errorUpdate) return { success: false, error: errorUpdate.message }
  
  revalidatePath('/recepcion')
  
  // 6. Devolver datos para el recibo
  return { 
    success: true, 
    recibo: {
      folio,
      fecha: new Date().toISOString(),
      cliente: {
        nombre: cliente.nombre,
        telefono: cliente.telefono
      },
      costoTotal: cliente.costo_total || 0,
      saldoAnterior,
      montoAbonado: monto,
      nuevoSaldo,
      metodoPago
    }
  }
}

export async function eliminarCliente(clienteId: string) {
  const supabase = await createClient()
  const { error } = await supabase.from('clientes').delete().eq('id', clienteId)
  
  if (error) return { success: false, error: error.message }
  
  revalidatePath('/recepcion')
  return { success: true }
}