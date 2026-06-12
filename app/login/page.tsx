import { login } from './actions'
import Image from 'next/image' // Importamos el componente Image

// Definimos el tipo de Props para Next.js 15
interface LoginPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  // Desatamos searchParams
  const sParams = await searchParams;
  const error = sParams?.error;

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 font-sans">
      <div className="w-full max-w-md bg-white rounded-[3rem] shadow-2xl shadow-slate-200 p-12 animate-in fade-in zoom-in duration-500 relative overflow-hidden">
        
        {/* CABECERA CON TU LOGO */}
        <div className="text-center mb-10 flex flex-col items-center relative z-10">
          <div className="inline-block bg-slate-900 text-white p-2 rounded-[2.5rem] mb-6 shadow-xl shadow-slate-100 border-4 border-white">
            {/* Componente Image de Next.js */}
            <Image 
              src="/logo.png"       // Ruta relativa a la carpeta public
              alt="Logo Tramites Visa Tijuana"
              width={80}            // Ancho deseado
              height={80}           // Alto deseado
              className="rounded-[2.2rem] object-cover" // Clases para estilizar la imagen
              priority              // Carga la imagen con prioridad (importante para LCP)
            />
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tighter uppercase leading-none">
            <span className="italic">Tramites Visa</span> <br/>
            <span className="text-indigo-600">Tijuana</span>
          </h1>
          <p className="text-slate-400 font-bold text-[10px] uppercase tracking-[0.3em] mt-4 border-t pt-4 border-slate-100">Panel administrativo central</p>
        </div>

        {/* MENSAJE DE ERROR */}
        {error && (
          <div className="mb-6 bg-rose-50 border-2 border-rose-100 p-5 rounded-2xl flex items-center gap-3 animate-in slide-in-from-top-2 duration-300">
            <div className="bg-rose-500 text-white rounded-full p-1 flex-shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
              </svg>
            </div>
            <p className="text-rose-600 font-black text-[11px] uppercase italic leading-tight">Acceso denegado: Credenciales no válidas</p>
          </div>
        )}

        {/* FORMULARIO */}
        <form action={login} className="space-y-5 relative z-10">
          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-5">Nombre de Usuario</label>
            <input 
              name="username" 
              type="text" 
              placeholder="admin_tijuana"
              className="w-full bg-slate-50 border-2 border-slate-100 p-5 rounded-[1.5rem] font-bold outline-none focus:border-indigo-600 focus:bg-white transition-all text-slate-900 placeholder:normal-case" 
              required 
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-5">Contraseña</label>
            <input 
              name="password" 
              type="password" 
              placeholder="••••••••"
              className="w-full bg-slate-50 border-2 border-slate-100 p-5 rounded-[1.5rem] font-bold outline-none focus:border-indigo-600 focus:bg-white transition-all text-slate-900" 
              required 
            />
          </div>

          <div className="pt-4">
            <button 
              type="submit"
              className="w-full bg-slate-900 text-white py-6 rounded-[1.5rem] font-black text-xl hover:bg-indigo-600 transition-all flex items-center justify-center gap-3 active:scale-95 shadow-lg shadow-indigo-100"
            >
              INGRESAR AL PANEL
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-6 h-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
              </svg>
            </button>
          </div>
        </form>

        <footer className="mt-12 text-center relative z-10">
          <p className="text-[9px] font-black text-slate-300 uppercase tracking-[0.4em]">Gestión de Visados Tijuana 2026</p>
        </footer>
      </div>
    </div>
  )
}