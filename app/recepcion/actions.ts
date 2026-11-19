'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/utils/supabase/server'
import { createAdminClient } from '@/utils/supabase/admin'
import {
  createMovementRequest,
  hashMovementToken,
  requireReceptionSession,
} from '@/utils/movement-authorizations'

function parseJsonArray(formData: FormData, field: string) {
  const value = formData.get(field)
  if (typeof value !== 'string' || !value) return []

  const parsed: unknown = JSON.parse(value)
  if (!Array.isArray(parsed)) {
    throw new Error(`El campo ${field} no tiene un formato válido.`)
  }
  return parsed
}

export async function registrarCliente(formData: FormData) {
  const session = await requireReceptionSession()
  const supabase = await createClient()
  const id = String(formData.get('id') || '').trim() || null

  const dataCliente = {
    nombre: String(formData.get('nombre') || '').trim(),
    telefono: String(formData.get('telefono') || '').trim() || null,
    correo: String(formData.get('correo') || '').trim() || null,
    edad: formData.get('edad') ? Number.parseInt(String(formData.get('edad')), 10) : null,
    sexo: String(formData.get('sexo') || '') || null,
    agente_id: String(formData.get('agente_id') || '') || null,
    costo_total: Number.parseFloat(String(formData.get('costo_total') || '0')) || 0,
    notas: String(formData.get('notas') || '').trim() || null,
    no_aplica_cas: formData.get('no_aplica_cas') === 'true',
    no_aplica_consulado: formData.get('no_aplica_consulado') === 'true',
  }
  const tipoServicioInput = String(formData.get('tipo_servicio_id') || '').trim()
  const tipoServicioId = tipoServicioInput ? Number(tipoServicioInput) : null

  if (!dataCliente.nombre || !Number.isFinite(dataCliente.costo_total) || dataCliente.costo_total < 0) {
    return { success: false, error: 'Revisa el nombre y el costo total del cliente.' }
  }
  if (tipoServicioInput && (!Number.isInteger(tipoServicioId) || (tipoServicioId ?? 0) <= 0)) {
    return { success: false, error: 'Selecciona un tipo de servicio válido.' }
  }

  if (id) {
    try {
      const servicios = parseJsonArray(formData, 'servicios_json')
        .filter((item) => String((item as Record<string, unknown>).servicio_id || '').trim() !== '')
        .map((item) => {
        const servicio = item as Record<string, unknown>
        const servicioId = Number.parseInt(String(servicio.servicio_id || ''), 10)
        if (!Number.isInteger(servicioId) || servicioId <= 0) {
          throw new Error('Hay un servicio con identificador inválido.')
        }
        return {
          servicio_id: servicioId,
          fecha_cas: String(servicio.fecha_cas || '') || null,
          fecha_consulado: String(servicio.fecha_consulado || '') || null,
          no_aplica_cas: Boolean(servicio.no_aplica_cas),
          no_aplica_consulado: Boolean(servicio.no_aplica_consulado),
        }
        })
      const familiares = parseJsonArray(formData, 'familiares_json').map((item) => {
        const familiar = item as Record<string, unknown>
        const nombre = String(familiar.nombre || '').trim()
        if (!nombre) return null
        const edad = String(familiar.edad || '').trim()
        return {
          nombre,
          parentesco: String(familiar.parentesco || '').trim() || null,
          edad: edad ? Number.parseInt(edad, 10) : null,
          sexo: String(familiar.sexo || '') || null,
        }
      }).filter((familiar): familiar is NonNullable<typeof familiar> => familiar !== null)

      const supabaseAdmin = createAdminClient()
      const { data: clienteActual, error: errorCliente } = await supabaseAdmin
        .from('clientes')
        .select('id, nombre')
        .eq('id', id)
        .maybeSingle()

      if (errorCliente) {
        console.error('Error al consultar el cliente para editar:', errorCliente.message)
        return { success: false, error: 'No se pudo verificar el expediente seleccionado.' }
      }
      if (!clienteActual) return { success: false, error: 'El cliente seleccionado ya no existe.' }

      const authorizationRequestId = await createMovementRequest(
        session,
        'editar_cliente',
        { clienteId: id, cliente: dataCliente, servicios, familiares },
        {
          cliente: dataCliente.nombre,
          clienteAnterior: clienteActual.nombre,
          cambios: dataCliente,
          servicios,
          familiares,
        },
      )

      revalidatePath('/recepcion')
      revalidatePath('/admin/autorizaciones')
      return { success: true, authorizationRequestId }
    } catch (error) {
      console.error('Error al solicitar autorización para editar cliente:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'No se pudo crear la solicitud de autorización.',
      }
    }
  }

  const { data: cliente, error } = await supabase
    .from('clientes')
    .insert([{
      ...dataCliente,
      ...(tipoServicioId !== null ? { tipo_servicio_id: tipoServicioId } : {}),
      total_pagado: 0,
      estado_visa: 'Pendiente',
    }])
    .select('id')
    .single()

  if (error) {
    console.error('Error al registrar cliente:', error.message)
    return { success: false, error: error.message }
  }

  const serviciosJson = formData.get('servicios_json')
  if (typeof serviciosJson === 'string' && serviciosJson) {
    try {
      const servicios = parseJsonArray(formData, 'servicios_json')
      const serviciosConCliente = servicios.map((item) => {
        const servicio = item as Record<string, unknown>
        return {
          cliente_id: cliente.id,
          servicio_id: Number.parseInt(String(servicio.servicio_id), 10),
          fecha_cas: servicio.fecha_cas || null,
          fecha_consulado: servicio.fecha_consulado || null,
          no_aplica_cas: servicio.no_aplica_cas || false,
          no_aplica_consulado: servicio.no_aplica_consulado || false,
        }
      })
      if (serviciosConCliente.length > 0) {
        const { error: errorServicios } = await supabase.from('cliente_servicios').insert(serviciosConCliente)
        if (errorServicios) {
          console.error('Error al registrar servicios del cliente:', errorServicios.message)
          return { success: false, error: 'El cliente se registró, pero no se pudieron guardar sus servicios.' }
        }
      }
    } catch (error) {
      console.error('Error al procesar servicios del cliente:', error)
      return { success: false, error: 'El cliente se registró, pero sus servicios tienen un formato inválido.' }
    }
  }

  const familiaresJson = formData.get('familiares_json')
  if (typeof familiaresJson === 'string' && familiaresJson) {
    try {
      const familiares = parseJsonArray(formData, 'familiares_json')
      const familiaresConCliente = familiares.map((item) => {
        const familiar = item as Record<string, unknown>
        const edad = String(familiar.edad || '').trim()
        return {
          cliente_id: cliente.id,
          nombre: String(familiar.nombre || '').trim(),
          parentesco: String(familiar.parentesco || '').trim() || null,
          edad: edad ? Number.parseInt(edad, 10) : null,
          sexo: String(familiar.sexo || '') || null,
        }
      }).filter((familiar) => familiar.nombre)
      if (familiaresConCliente.length > 0) {
        const { error: errorFamiliares } = await supabase.from('cliente_familiares').insert(familiaresConCliente)
        if (errorFamiliares) {
          console.error('Error al registrar familiares del cliente:', errorFamiliares.message)
          return { success: false, error: 'El cliente se registró, pero no se pudieron guardar sus familiares.' }
        }
      }
    } catch (error) {
      console.error('Error al procesar familiares del cliente:', error)
      return { success: false, error: 'El cliente se registró, pero sus familiares tienen un formato inválido.' }
    }
  }

  revalidatePath('/recepcion')
  return { success: true }
}

export async function eliminarCliente(clienteId: string) {
  const session = await requireReceptionSession()
  const id = clienteId.trim()
  if (!id) return { success: false, error: 'Selecciona un cliente válido.' }

  const supabase = createAdminClient()
  const { data: cliente, error } = await supabase
    .from('clientes')
    .select('id, nombre')
    .eq('id', id)
    .maybeSingle()

  if (error) {
    console.error('Error al consultar el cliente para eliminar:', error.message)
    return { success: false, error: 'No se pudo verificar el expediente seleccionado.' }
  }
  if (!cliente) return { success: false, error: 'El cliente seleccionado ya no existe.' }

  const authorizationRequestId = await createMovementRequest(
    session,
    'eliminar_cliente',
    { clienteId: id },
    { cliente: cliente.nombre },
  )

  revalidatePath('/recepcion')
  revalidatePath('/admin/autorizaciones')
  return { success: true, authorizationRequestId }
}

export async function registrarPago(formData: FormData) {
  await requireReceptionSession()
  const clienteId = String(formData.get('cliente_id') || '').trim()
  const monto = Number.parseFloat(String(formData.get('monto') || ''))
  const metodoPago = String(formData.get('metodo') || 'Efectivo')
  const metodosPermitidos = ['Efectivo', 'Transferencia', 'Tarjeta']

  if (!clienteId || !Number.isFinite(monto) || monto <= 0 || !metodosPermitidos.includes(metodoPago)) {
    return { success: false, error: 'Los datos del pago no son válidos.' }
  }

  const supabase = createAdminClient()
  const { data: cliente, error } = await supabase
    .from('clientes')
    .select('id, nombre')
    .eq('id', clienteId)
    .maybeSingle()

  if (error) {
    console.error('Error al consultar el cliente para pago:', error.message)
    return { success: false, error: 'No se pudo verificar el cliente seleccionado.' }
  }
  if (!cliente) return { success: false, error: 'El cliente seleccionado ya no existe.' }

  const { error: errorPago } = await supabase
    .from('pagos')
    .insert({
      cliente_id: clienteId,
      monto,
      metodo_pago: metodoPago,
      fecha_pago: new Date().toISOString(),
    })

  if (errorPago) {
    console.error('Error al registrar pago de recepción:', errorPago.message)
    return { success: false, error: 'No se pudo registrar el pago.' }
  }

  revalidatePath('/recepcion')
  revalidatePath('/recepcion/pagos')
  revalidatePath('/admin')
  return { success: true }
}

export async function completarAutorizacion(requestId: string, formData: FormData) {
  const session = await requireReceptionSession()
  const token = String(formData.get('token') || '')

  let tokenHash: string
  try {
    tokenHash = hashMovementToken(token)
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'El token no tiene un formato válido.',
    }
  }

  const supabase = createAdminClient()
  const { data, error } = await supabase.rpc('complete_movement_authorization', {
    p_request_id: requestId,
    p_requested_by: session.id,
    p_token_hash: tokenHash,
  })

  if (error) {
    return { success: false, error: error.message }
  }

  revalidatePath('/recepcion')
  revalidatePath('/recepcion/pagos')
  revalidatePath('/admin')
  return { success: true, result: data }
}

export async function eliminarSolicitudRechazada(requestId: string) {
  const session = await requireReceptionSession()
  const id = requestId.trim()
  if (!id) {
    return { success: false, error: 'La solicitud seleccionada no es válida.' }
  }

  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('movement_authorizations')
    .delete()
    .eq('id', id)
    .eq('requested_by', session.id)
    .eq('status', 'rejected')
    .select('id')
    .maybeSingle()

  if (error) {
    console.error('Error al quitar solicitud rechazada:', error.message)
    return { success: false, error: 'No se pudo quitar la solicitud rechazada.' }
  }
  if (!data) {
    return { success: false, error: 'La solicitud ya no está disponible para quitarse.' }
  }

  revalidatePath('/recepcion')
  return { success: true }
}
