import { NextRequest, NextResponse } from 'next/server'
import { decrypt } from '@/utils/auth'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  
  // 1. Obtener la cookie de sesión
  const sessionCookie = request.cookies.get('session')?.value

  // 2. Si intenta entrar a rutas protegidas sin sesión, al Login
  const isProtectedRoute = pathname.startsWith('/admin') || 
                           pathname.startsWith('/recepcion') || 
                           pathname.startsWith('/asesor')

  if (isProtectedRoute && !sessionCookie) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // 3. Si hay sesión, validar el ROL para evitar "saltos" entre paneles
  if (sessionCookie) {
    try {
      const payload = await decrypt(sessionCookie)
      const { rol } = payload

      // Bloquear si un Asesor intenta entrar a Admin o Recepción
      if (rol === 'asesor' && (pathname.startsWith('/admin') || pathname.startsWith('/recepcion'))) {
        return NextResponse.redirect(new URL('/asesor', request.url))
      }

      // Bloquear si un Recepcionista intenta entrar a Admin
      if (rol === 'recepcion' && pathname.startsWith('/admin')) {
        return NextResponse.redirect(new URL('/recepcion', request.url))
      }

      // Si ya está logueado e intenta ir al /login, mandarlo a su dashboard
      if (pathname === '/login') {
        return NextResponse.redirect(new URL(`/${rol}`, request.url))
      }

    } catch (e) {
      // Si el token es inválido o expiró, borrar cookie y al login
      const response = NextResponse.redirect(new URL('/login', request.url))
      response.cookies.delete('session')
      return response
    }
  }

  return NextResponse.next()
}

// Configuración para que el middleware no se ejecute en archivos estáticos ni imágenes
export const config = {
  matcher: [
    '/admin/:path*', 
    '/recepcion/:path*', 
    '/asesor/:path*', 
    '/login'
  ],
}