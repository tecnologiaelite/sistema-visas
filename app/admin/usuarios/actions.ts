'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

export async function obtenerUsuarios() {
  const supabase = await createClient()
  const { data } = await supabase.from('usuarios').select('*').order('nombre')
  return data || []
}

export async function registrarUsuario(formData: FormData) {
  const supabase = await createClient()
  const nuevo = {
    nombre: formData.get('nombre'),
    username: formData.get('username'),
    password: formData.get('password'),
    rol: formData.get('rol'),
  }
  const { error } = await supabase.from('usuarios').insert([nuevo])
  if (error) return { success: false }
  revalidatePath('/admin/usuarios')
  return { success: true }
}

export async function actualizarUsuario(id: string, formData: FormData) {
  const supabase = await createClient()
  const updates = {
    nombre: formData.get('nombre'),
    username: formData.get('username'),
    password: formData.get('password'),
    rol: formData.get('rol'),
  }
  const { error } = await supabase.from('usuarios').update(updates).eq('id', id)
  if (error) return { success: false }
  revalidatePath('/admin/usuarios')
  return { success: true }
}

export async function eliminarUsuario(id: string) {
  const supabase = await createClient()
  const { error } = await supabase.from('usuarios').delete().eq('id', id)
  if (error) return { success: false }
  revalidatePath('/admin/usuarios')
  return { success: true }
}