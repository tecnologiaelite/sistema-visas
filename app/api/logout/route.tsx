import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

/**
 * En Next.js 15/16, las rutas de API deben exportar funciones 
 * con el nombre del método HTTP (GET, POST, etc.)
 */
export async function GET() {
  try {
    const cookieStore = await cookies();
    
    // Eliminamos la cookie de sesión
    cookieStore.delete('session');

    // Redirigimos al login usando una URL absoluta
    const loginUrl = new URL('/login', process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000');
    
    return NextResponse.redirect(loginUrl);
  } catch (error) {
    console.error('Error al cerrar sesión:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// Opcional: Si tu botón de logout hace un POST, añade esta función también:
export async function POST() {
  return GET();
}