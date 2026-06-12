import { getSession } from '@/utils/auth';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';

export default async function Navbar() {
  const session = await getSession();

  if (!session) return null; // Si no hay sesión, no mostramos la barra

  async function logout() {
    'use server'
    const cookieStore = await cookies();
    cookieStore.delete('session');
    redirect('/login');
  }

  return (
    <nav className="bg-slate-900 text-white px-6 py-3 flex justify-between items-center shadow-lg border-b border-slate-800">
      <div className="flex items-center gap-10">
        {/* LOGO Y NOMBRE DEL SISTEMA */}
        <Link href="/" className="flex items-center gap-3 group transition-opacity hover:opacity-90">
          <img 
            src="/logo.png" 
            alt="Logo" 
            className="h-10 w-auto object-contain" 
          />
          <div className="flex flex-col">
            <span className="font-black text-lg tracking-tight leading-none text-white">
              Tramites Visas
            </span>
            <span className="font-bold text-sm tracking-widest text-blue-400 uppercase leading-none">
              Tijuana
            </span>
          </div>
        </Link>
        
        {/* LINKS DE NAVEGACIÓN SEGÚN ROL */}
        <div className="hidden md:flex gap-6 text-xs font-bold uppercase tracking-widest text-slate-400">
          {session.rol === 'admin' && (
            <Link href="/admin" className="hover:text-blue-400 transition-colors">Dashboard</Link>
          )}
          {session.rol === 'recepcion' && (
            <Link href="/recepcion" className="hover:text-blue-400 transition-colors">Recepción</Link>
          )}
          {session.rol === 'asesor' && (
            <Link href="/asesor" className="hover:text-blue-400 transition-colors">Mis Trámites</Link>
          )}
        </div>
      </div>

      <div className="flex items-center gap-5">
        {/* INFO DE USUARIO */}
        <div className="text-right hidden sm:block">
          <p className="text-[10px] font-black text-blue-500 uppercase tracking-tighter">
            {session.rol}
          </p>
          <p className="text-sm font-bold text-slate-200">
            {session.nombre}
          </p>
        </div>

        {/* BOTÓN CERRAR SESIÓN */}
        <form action={logout}>
          <button 
            title="Cerrar Sesión"
            className="bg-slate-800 hover:bg-red-600/20 hover:text-red-500 p-2.5 rounded-xl transition-all border border-slate-700 hover:border-red-600/50 group"
          >
            <svg 
              xmlns="http://www.w3.org/2000/svg" 
              className="h-5 w-5 group-hover:scale-110 transition-transform" 
              fill="none" 
              viewBox="0 0 24 24" 
              stroke="currentColor"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={2} 
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" 
              />
            </svg>
          </button>
        </form>
      </div>
    </nav>
  );
}