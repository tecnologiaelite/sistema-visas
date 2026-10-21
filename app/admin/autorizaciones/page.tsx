import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getSession } from '@/utils/auth'
import { getAdminMovementRequests } from '@/utils/movement-authorizations'
import SolicitudesAutorizacion from '@/components/SolicitudesAutorizacion'

export default async function AutorizacionesPage() {
  const session = await getSession()
  if (!session || session.rol !== 'admin') redirect('/login')

  const solicitudes = await getAdminMovementRequests()

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-4 pb-20 md:p-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black uppercase italic tracking-tight text-slate-900">
            Autorizaciones de movimientos
          </h1>
          <p className="mt-1 text-xs font-bold uppercase tracking-widest text-slate-500">
            Revisa cada operación antes de generar un token de un solo uso
          </p>
        </div>
        <Link
          href="/admin"
          className="rounded-xl border border-slate-200 px-4 py-3 text-xs font-black uppercase tracking-widest text-slate-700 hover:bg-slate-50"
        >
          Volver al dashboard
        </Link>
      </header>

      <SolicitudesAutorizacion solicitudes={solicitudes} />
    </main>
  )
}
