'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { completarAutorizacion, eliminarSolicitudRechazada } from '@/app/recepcion/actions'
import type { MovementRequest } from '@/utils/movement-authorizations'
import ReciboPago from '@/components/ReciboPago'

interface Props {
  solicitudes: MovementRequest[];
}

interface DatosRecibo {
  folio: string;
  fecha: string;
  cliente: { nombre: string; telefono: string | null };
  costoTotal: number;
  saldoAnterior: number;
  montoAbonado: number;
  nuevoSaldo: number;
  metodoPago: string;
}

const nombresOperacion: Record<string, string> = {
  abono: 'Abono',
  pago: 'Pago',
  editar_cliente: 'Edición de expediente',
  eliminar_cliente: 'Eliminación de expediente',
}

export default function AutorizacionesRecepcion({ solicitudes }: Props) {
  const router = useRouter()
  const [pending, setPending] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [notice, setNotice] = useState('')
  const [recibo, setRecibo] = useState<DatosRecibo | null>(null)

  if (solicitudes.length === 0 && !notice && !recibo) return null

  const completar = async (requestId: string, formData: FormData) => {
    setPending(requestId)
    setErrors((current) => ({ ...current, [requestId]: '' }))
    setNotice('')
    try {
      const result = await completarAutorizacion(requestId, formData)
      if (result.success) {
        const payload = result.result as { recibo?: DatosRecibo } | null
        setRecibo(payload?.recibo || null)
        setNotice('Operación autorizada y realizada correctamente.')
        router.refresh()
      } else {
        setErrors((current) => ({
          ...current,
          [requestId]: result.error || 'No se pudo completar la operación.',
        }))
      }
    } catch {
      setErrors((current) => ({
        ...current,
        [requestId]: 'No se pudo contactar al servidor. Verifica el token e inténtalo de nuevo.',
      }))
    } finally {
      setPending(null)
    }
  }

  const quitarSolicitudRechazada = async (requestId: string) => {
    setPending(requestId)
    setErrors((current) => ({ ...current, [requestId]: '' }))
    try {
      const result = await eliminarSolicitudRechazada(requestId)
      if (result.success) {
        router.refresh()
      } else {
        setErrors((current) => ({
          ...current,
          [requestId]: result.error || 'No se pudo quitar la solicitud.',
        }))
      }
    } catch {
      setErrors((current) => ({
        ...current,
        [requestId]: 'No se pudo contactar al servidor para quitar la solicitud.',
      }))
    } finally {
      setPending(null)
    }
  }

  return (
    <>
      <section className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-5">
        <h2 className="text-sm font-black uppercase tracking-widest text-indigo-950">
          Autorizaciones de movimientos
        </h2>
        <p className="mt-1 text-xs font-medium text-indigo-800">
          El token es de un solo uso y solo autoriza la operación revisada por el administrador.
        </p>

        {notice && (
          <p role="status" className="mt-3 rounded-lg bg-emerald-100 p-3 text-sm font-bold text-emerald-800">
            {notice}
          </p>
        )}

        <div className="mt-4 space-y-3">
          {solicitudes.map((solicitud) => (
            <article key={solicitud.id} className="rounded-xl border border-indigo-100 bg-white p-4">
              <div className="flex flex-wrap justify-between gap-2">
                <h3 className="text-sm font-black text-slate-900">
                  {nombresOperacion[solicitud.operation] || solicitud.operation}
                  {typeof solicitud.summary.cliente === 'string' ? ` · ${solicitud.summary.cliente}` : ''}
                </h3>
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                  {solicitud.status === 'pending'
                    ? 'Esperando aprobación'
                    : solicitud.status === 'rejected'
                      ? 'Rechazada'
                      : 'Aprobada'}
                </span>
              </div>

              {solicitud.status === 'pending' ? (
                <p className="mt-2 text-xs font-medium text-slate-600">
                  La solicitud está en revisión. Cuando el administrador la apruebe, ingresa aquí el token.
                </p>
              ) : solicitud.status === 'rejected' ? (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs font-medium text-rose-700">
                    El administrador rechazó esta operación. Consulta con el administrador si necesitas volver a solicitarla.
                  </p>
                  <button
                    type="button"
                    disabled={pending === solicitud.id}
                    onClick={() => quitarSolicitudRechazada(solicitud.id)}
                    className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-[10px] font-black uppercase tracking-wider text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {pending === solicitud.id ? 'Quitando…' : 'Quitar aviso'}
                  </button>
                  {errors[solicitud.id] && (
                    <p role="alert" className="w-full text-xs font-bold text-rose-700">
                      {errors[solicitud.id]}
                    </p>
                  )}
                </div>
              ) : (
                <>
                  <p className="mt-2 text-xs font-medium text-slate-600">
                    Token válido hasta{' '}
                    {solicitud.expires_at
                      ? new Date(solicitud.expires_at).toLocaleString('es-MX')
                      : 'la hora indicada por el administrador'}.
                  </p>
                  <form action={(formData) => completar(solicitud.id, formData)} className="mt-3 flex flex-wrap gap-2">
                    <input
                      name="token"
                      type="text"
                      autoComplete="one-time-code"
                      placeholder="Ingresa el token del administrador"
                      required
                      className="min-w-60 flex-1 rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm uppercase tracking-wider outline-none focus:border-indigo-500"
                    />
                    <button
                      type="submit"
                      disabled={pending === solicitud.id}
                      className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-black uppercase text-white hover:bg-indigo-700 disabled:opacity-50"
                    >
                      {pending === solicitud.id ? 'Validando…' : 'Autorizar y completar'}
                    </button>
                  </form>
                  {errors[solicitud.id] && (
                    <p role="alert" className="mt-2 text-xs font-bold text-rose-700">{errors[solicitud.id]}</p>
                  )}
                </>
              )}
            </article>
          ))}
        </div>
      </section>

      {recibo && (
        <ReciboPago
          datos={recibo}
          onClose={() => setRecibo(null)}
        />
      )}
    </>
  )
}
