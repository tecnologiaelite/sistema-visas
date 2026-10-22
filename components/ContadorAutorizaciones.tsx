'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { contarSolicitudesPendientes } from '@/app/admin/autorizaciones/actions'

export default function ContadorAutorizaciones() {
  const [count, setCount] = useState<number | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    const loadCount = async () => {
      try {
        const result = await contarSolicitudesPendientes()
        if (!active) return

        if (result.success) {
          setCount(result.count)
          setError('')
        } else {
          setError(result.error)
        }
      } catch {
        if (active) setError('No se pudo actualizar el contador de autorizaciones.')
      }
    }

    void loadCount()
    const interval = window.setInterval(() => void loadCount(), 30_000)

    return () => {
      active = false
      window.clearInterval(interval)
    }
  }, [])

  return (
    <Link
      href="/admin/autorizaciones"
      className="bg-amber-50 border-2 border-amber-200 text-amber-800 px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-amber-100 transition shadow-sm"
      title={error || undefined}
      aria-label={`Autorizar movimientos: ${count === null ? 'contador cargando' : `${count} pendientes`}`}
    >
      <span>Autorizar movimientos</span>
      <span
        aria-live="polite"
        className={`ml-2 inline-flex min-w-6 items-center justify-center rounded-full px-2 py-1 text-[10px] ${
          error
            ? 'bg-rose-100 text-rose-700'
            : 'bg-amber-200 text-amber-900'
        }`}
      >
        {error ? '!' : count ?? '…'}
      </span>
    </Link>
  )
}
