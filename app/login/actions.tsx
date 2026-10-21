'use server'

import { createClient } from '@/utils/supabase/server'
import { encrypt } from '@/utils/auth'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

export async function login(formData: FormData) {
  const supabase = await createClient()
  const username = formData.get('username') as string
  const password = formData.get('password') as string

  // 1. Buscamos al usuario
  const { data: user, error } = await supabase
    .from('usuarios')
    .select('*')
    .eq('username', username)
    .eq('password', password)
    .single()

  // 2. Si hay error o no existe, mandamos de vuelta al login con el error en la URL
  if (error || !user) {
    redirect('/login?error=invalid-credentials')
  }
  if (!['admin', 'recepcion', 'asesor'].includes(user.rol)) {
    redirect('/login?error=invalid-credentials')
  }

  // 3. Preparamos la sesión
  const expires = new Date(Date.now() + 24 * 60 * 60 * 1000)
  const sessionToken = await encrypt({ 
    id: user.id, 
    rol: user.rol, 
    nombre: user.nombre 
  })

  // 4. Guardamos la cookie
  const cookieStore = await cookies();
  cookieStore.set("session", sessionToken, { 
    expires, 
    httpOnly: true,
    path: '/', // Asegura que la cookie sea visible en todas las rutas
    secure: process.env.NODE_ENV === 'production' 
  });

  // 5. Redirigir según el rol guardado en DB
  let targetPath = '/asesor' // Por defecto
  if (user.rol === 'admin') targetPath = '/admin'
  if (user.rol === 'recepcion') targetPath = '/recepcion'

  redirect(targetPath)
}