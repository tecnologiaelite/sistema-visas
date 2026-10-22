'use server'

import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/utils/supabase/admin'
import { generateMovementToken, requireAdminSession } from '@/utils/movement-authorizations'

export async function contarSolicitudesPendientes() {
  await requireAdminSession()
  const supabase = createAdminClient()
  const { count, error } = await supabase
    .from('movement_authorizations')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'pending')

  if (error) {
    console.error('Error al contar solicitudes pendientes:', error.message)
    return { success: false as const, error: 'No se pudieron consultar las autorizaciones pendientes.' }
  }

  return { success: true as const, count: count ?? 0 }
}

export async function aprobarSolicitud(requestId: string) {
  const session = await requireAdminSession()
  const token = generateMovementToken()
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString()
  const supabase = createAdminClient()

  const { data, error } = await supabase
    .from('movement_authorizations')
    .update({
      status: 'approved',
      approved_by: session.id,
      approved_at: new Date().toISOString(),
      token_hash: token.hash,
      expires_at: expiresAt,
    })
    .eq('id', requestId)
    .eq('status', 'pending')
    .select('id')
    .maybeSingle()

  if (error) {
    console.error('Error al aprobar la solicitud:', error.message)
    return { success: false, error: 'No se pudo aprobar la solicitud.' }
  }
  if (!data) {
    return { success: false, error: 'La solicitud ya no está pendiente de aprobación.' }
  }

  revalidatePath('/admin/autorizaciones')
  revalidatePath('/recepcion')
  return {
    success: true,
    token: token.value,
    expiresAt,
  }
}

export async function renovarTokenSolicitud(requestId: string) {
  const session = await requireAdminSession()
  const token = generateMovementToken()
  const now = new Date()
  const expiresAt = new Date(now.getTime() + 15 * 60 * 1000).toISOString()
  const supabase = createAdminClient()

  const { data, error } = await supabase
    .from('movement_authorizations')
    .update({
      approved_by: session.id,
      approved_at: now.toISOString(),
      token_hash: token.hash,
      expires_at: expiresAt,
    })
    .eq('id', requestId)
    .eq('status', 'approved')
    .lt('expires_at', now.toISOString())
    .select('id')
    .maybeSingle()

  if (error) {
    console.error('Error al renovar el token:', error.message)
    return { success: false, error: 'No se pudo renovar el token.' }
  }
  if (!data) {
    return { success: false, error: 'El token todavía está activo o la solicitud ya fue completada.' }
  }

  revalidatePath('/admin/autorizaciones')
  revalidatePath('/recepcion')
  return { success: true, token: token.value, expiresAt }
}

export async function rechazarSolicitud(requestId: string) {
  const session = await requireAdminSession()
  const supabase = createAdminClient()

  const { data, error } = await supabase
    .from('movement_authorizations')
    .update({ status: 'rejected', rejected_by: session.id })
    .eq('id', requestId)
    .eq('status', 'pending')
    .select('id')
    .maybeSingle()

  if (error) {
    console.error('Error al rechazar la solicitud:', error.message)
    return { success: false, error: 'No se pudo rechazar la solicitud.' }
  }
  if (!data) {
    return { success: false, error: 'La solicitud ya no está pendiente de aprobación.' }
  }

  revalidatePath('/admin/autorizaciones')
  revalidatePath('/recepcion')
  return { success: true }
}
