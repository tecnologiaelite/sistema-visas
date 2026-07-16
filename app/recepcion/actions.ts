<<<<<<< HEAD
'use server'
import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

export async function registrarCliente(formData: FormData) {
  const supabase = await createClient()
  
  // Extraemos el ID si existe (esto viene del input hidden en tu Modal)
  const id = formData.get('id') as string | null;

  const data = {
    nombre: formData.get('nombre') as string,
    telefono: formData.get('telefono') as string || null,
    correo: formData.get('correo') as string || null,
    edad: formData.get('edad') ? parseInt(formData.get('edad') as string) : null,
    sexo: formData.get('sexo') as string || null,
    tipo_servicio_id: parseInt(formData.get('tipo_servicio_id') as string),
    agente_id: formData.get('agente_id') as string || null,
    costo_total: parseFloat(formData.get('costo_total') as string),
    notas: formData.get('notas') as string || null,
    fecha_cas: formData.get('fecha_cas') || null,
    fecha_consulado: formData.get('fecha_consulado') || null,
    // Solo asignamos valores iniciales si es un registro NUEVO
    ...(!id && { 
      total_pagado: 0, 
      estado_visa: 'Pendiente' 
    })
  }

  let error;
  if (id) {
    // Si hay ID, actualizamos el registro existente
    const result = await supabase.from('clientes').update(data).eq('id', id);
    error = result.error;
  } else {
    // Si NO hay ID, insertamos uno nuevo
    const result = await supabase.from('clientes').insert([data]);
    error = result.error;
  }

  if (error) return { success: false, error: error.message }
  
  revalidatePath('/recepcion')
  return { success: true }
}

export async function registrarAbono(clienteId: string, monto: number) {
  const supabase = await createClient()
  const { data: cliente } = await supabase.from('clientes').select('total_pagado').eq('id', clienteId).single()
  
  const nuevoTotal = (cliente?.total_pagado || 0) + monto
  const { error } = await supabase.from('clientes').update({ total_pagado: nuevoTotal }).eq('id', clienteId)
  
  if (error) return { success: false, error: error.message }
  
  revalidatePath('/recepcion')
  return { success: true }
}

export async function eliminarCliente(clienteId: string) {
  const supabase = await createClient()
  const { error } = await supabase.from('clientes').delete().eq('id', clienteId)
  
  if (error) return { success: false, error: error.message }
  
  revalidatePath('/recepcion')
  return { success: true }
=======
'use server'
import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

export async function registrarCliente(formData: FormData) {
  const supabase = await createClient()
  
  // Extraemos el ID si existe (esto viene del input hidden en tu Modal)
  const id = formData.get('id') as string | null;

  const data = {
    nombre: formData.get('nombre') as string,
    telefono: formData.get('telefono') as string || null,
    correo: formData.get('correo') as string || null,
    edad: formData.get('edad') ? parseInt(formData.get('edad') as string) : null,
    sexo: formData.get('sexo') as string || null,
    tipo_servicio_id: parseInt(formData.get('tipo_servicio_id') as string),
    agente_id: formData.get('agente_id') as string || null,
    costo_total: parseFloat(formData.get('costo_total') as string),
    notas: formData.get('notas') as string || null,
    fecha_cas: formData.get('fecha_cas') || null,
    fecha_consulado: formData.get('fecha_consulado') || null,
    // Solo asignamos valores iniciales si es un registro NUEVO
    ...(!id && { 
      total_pagado: 0, 
      estado_visa: 'Pendiente' 
    })
  }

  let error;
  if (id) {
    // Si hay ID, actualizamos el registro existente
    const result = await supabase.from('clientes').update(data).eq('id', id);
    error = result.error;
  } else {
    // Si NO hay ID, insertamos uno nuevo
    const result = await supabase.from('clientes').insert([data]);
    error = result.error;
  }

  if (error) return { success: false, error: error.message }
  
  revalidatePath('/recepcion')
  return { success: true }
}

export async function registrarAbono(clienteId: string, monto: number) {
  const supabase = await createClient()
  const { data: cliente } = await supabase.from('clientes').select('total_pagado').eq('id', clienteId).single()
  
  const nuevoTotal = (cliente?.total_pagado || 0) + monto
  const { error } = await supabase.from('clientes').update({ total_pagado: nuevoTotal }).eq('id', clienteId)
  
  if (error) return { success: false, error: error.message }
  
  revalidatePath('/recepcion')
  return { success: true }
}

export async function eliminarCliente(clienteId: string) {
  const supabase = await createClient()
  const { error } = await supabase.from('clientes').delete().eq('id', clienteId)
  
  if (error) return { success: false, error: error.message }
  
  revalidatePath('/recepcion')
  return { success: true }
>>>>>>> 79ce42c89c32ad37feb3b7db779b4076635e78da
}