'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { aprobarSolicitud, rechazarSolicitud, renovarTokenSolicitud } from '@/app/admin/autorizaciones/actions'
import type { MovementRequest } from '@/utils/movement-authorizations'

interface Solicitud extends MovementRequest {
  requested_by_name?: string;
}

interface Props {
  solicitudes: Solicitud[];
}

const nombresOperacion: Record<string, string> = {
  abono: 'Registrar abono',
  pago: 'Registrar pago',
  editar_cliente: 'Editar expediente',
  eliminar_cliente: 'Eliminar expediente',
}

function mostrarValor(value: unknown) {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'object') return JSON.stringify(value, null, 2)
  return String(value)
}

export default function SolicitudesAutorizacion({ solicitudes }: Props) {
  const router = useRouter()
  const [tokens, setTokens] = useState<Record<string, { token: string; expiresAt: string }>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, setPending] = useState<string | null>(null)

  const aprobar = async (id: string) => {
    setPending(id)
    setErrors((current) => ({ ...current, [id]: '' }))
    try {
      const result = await aprobarSolicitud(id)
      if (result.success && result.token && result.expiresAt) {
        setTokens((current) => ({ ...current, [id]: { token: result.token, expiresAt: result.expiresAt } }))
        router.refresh()
      } else {
        setErrors((current) => ({ ...current, [id]: result.error || 'No se pudo aprobar la solicitud.' }))
      }
    } catch {
      setErrors((current) => ({ ...current, [id]: 'No se pudo conectar con el servidor para aprobar la solicitud.' }))
    } finally {
      setPending(null)
    }
  }

  const renovar = async (id: string) => {
    setPending(id)
    setErrors((current) => ({ ...current, [id]: '' }))
    try {
      const result = await renovarTokenSolicitud(id)
      if (result.success && result.token && result.expiresAt) {
        setTokens((current) => ({ ...current, [id]: { token: result.token, expiresAt: result.expiresAt } }))
        router.refresh()
      } else {
        setErrors((current) => ({ ...current, [id]: result.error || 'No se pudo renovar el token.' }))
      }
    } catch {
      setErrors((current) => ({ ...current, [id]: 'No se pudo conectar con el servidor para renovar el token.' }))
    } finally {
      setPending(null)
    }
  }

  const rechazar = async (id: string) => {
    if (!confirm('¿Rechazar esta solicitud? La operación no se realizará.')) return
    setPending(id)
    setErrors((current) => ({ ...current, [id]: '' }))
    try {
      const result = await rechazarSolicitud(id)
      if (result.success) {
        router.refresh()
      } else {
        setErrors((current) => ({ ...current, [id]: result.error || 'No se pudo rechazar la solicitud.' }))
      }
    } catch {
      setErrors((current) => ({ ...current, [id]: 'No se pudo conectar con el servidor para rechazar la solicitud.' }))
    } finally {
      setPending(null)
    }
  }

  const copiarToken = async (token: string) => {
    await navigator.clipboard.writeText(token)
  }

  if (solicitudes.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm font-bold text-slate-500">
        No hay solicitudes pendientes ni tokens activos.
      </div>
    )
  }

  return (
    <section className="space-y-4">
      {solicitudes.map((solicitud) => {
        const tokenGenerado = tokens[solicitud.id]
        return (
          <article key={solicitud.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  {nombresOperacion[solicitud.operation] || solicitud.operation}
                </h2>
                <p className="mt-1 text-xs font-bold text-slate-500">
                  Solicita: {solicitud.requested_by_name || 'Recepción'} ·{' '}
                  {new Date(solicitud.created_at).toLocaleString('es-MX')}
                </p>
              </div>
              <span className={`rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-widest ${
                solicitud.status === 'pending'
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-emerald-100 text-emerald-800'
              }`}>
                {solicitud.status === 'pending' ? 'Pendiente' : 'Token emitido'}
              </span>
            </div>

            <dl className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
              {Object.entries(solicitud.summary || {}).map(([key, value]) => (
                <div key={key} className="min-w-0">
                  <dt className="text-[10px] font-black uppercase tracking-wider text-slate-500">{key}</dt>
                  <dd className="mt-1 whitespace-pre-wrap break-words text-xs font-medium text-slate-800">
                    {mostrarValor(value)}
                  </dd>
                </div>
              ))}
            </dl>

            {tokenGenerado && (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <p className="text-xs font-bold text-emerald-900">
                  Comparte este token con el empleado que solicitó la operación. Es válido hasta{' '}
                  {new Date(tokenGenerado.expiresAt).toLocaleTimeString('es-MX')}.
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <code className="rounded-lg bg-white px-4 py-2 font-mono text-lg font-black tracking-widest text-emerald-900">
                    {tokenGenerado.token}
                  </code>
                  <button
                    type="button"
                    onClick={() => copiarToken(tokenGenerado.token)}
                    className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-black uppercase text-white hover:bg-emerald-800"
                  >
                    Copiar token
                  </button>
                </div>
                <p className="mt-2 text-[10px] font-bold text-emerald-800">
                  El código se muestra una sola vez; después no se puede recuperar.
                </p>
              </div>
            )}

            {solicitud.status === 'approved' && !tokenGenerado && (
              <>
                <p className="mt-4 rounded-xl bg-slate-100 p-3 text-xs font-bold text-slate-600">
                  El token solo se muestra al generarse. Si se perdió, podrá renovarse cuando expire.
                </p>
                {solicitud.token_expired && (
                  <button
                    type="button"
                    disabled={pending === solicitud.id}
                    onClick={() => renovar(solicitud.id)}
                    className="mt-3 rounded-xl bg-indigo-600 px-4 py-3 text-xs font-black uppercase text-white hover:bg-indigo-700 disabled:opacity-50"
                  >
                    Renovar token expirado
                  </button>
                )}
              </>
            )}

            {errors[solicitud.id] && (
              <p role="alert" className="mt-3 text-sm font-bold text-rose-700">{errors[solicitud.id]}</p>
            )}

            {solicitud.status === 'pending' && (
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  disabled={pending === solicitud.id}
                  onClick={() => rechazar(solicitud.id)}
                  className="rounded-xl bg-rose-50 px-4 py-3 text-xs font-black uppercase text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                >
                  Rechazar
                </button>
                <button
                  type="button"
                  disabled={pending === solicitud.id}
                  onClick={() => aprobar(solicitud.id)}
                  className="rounded-xl bg-indigo-600 px-4 py-3 text-xs font-black uppercase text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {pending === solicitud.id ? 'Procesando…' : 'Aprobar y generar token'}
                </button>
              </div>
            )}
          </article>
        )
      })}
    </section>
  )
}
