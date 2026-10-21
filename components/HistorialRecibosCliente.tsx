'use client'

import { useState } from 'react'
import ReciboPago from '@/components/ReciboPago'

interface ReciboCliente {
  folio: string;
  fecha: string;
  cliente: { nombre: string; telefono: string | null };
  costoTotal: number;
  saldoAnterior: number;
  montoAbonado: number;
  nuevoSaldo: number;
  metodoPago: string;
}

interface Props {
  clienteNombre: string;
  recibos: ReciboCliente[];
}

export default function HistorialRecibosCliente({ clienteNombre, recibos }: Props) {
  const [abierto, setAbierto] = useState(false)
  const [reciboSeleccionado, setReciboSeleccionado] = useState<ReciboCliente | null>(null)

  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto(true)}
        disabled={recibos.length === 0}
        className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-black uppercase tracking-wider text-indigo-700 transition hover:bg-indigo-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
        title={recibos.length ? 'Ver e imprimir recibos anteriores' : 'Este cliente no tiene abonos registrados'}
      >
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4H9v4zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
        </svg>
        Recibos ({recibos.length})
      </button>

      {abierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="historial-recibos-titulo"
            className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl"
          >
            <header className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 id="historial-recibos-titulo" className="text-xl font-black uppercase tracking-tight text-slate-900">
                  Recibos de pago
                </h2>
                <p className="mt-1 text-xs font-bold text-slate-500">{clienteNombre}</p>
              </div>
              <button
                type="button"
                onClick={() => setAbierto(false)}
                aria-label="Cerrar historial de recibos"
                className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </header>

            <div className="space-y-3">
              {recibos.map((recibo) => (
                <article
                  key={recibo.folio}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4"
                >
                  <div>
                    <p className="text-sm font-black text-slate-900">Folio: {recibo.folio}</p>
                    <p className="mt-1 text-xs font-bold text-slate-500">
                      {new Date(recibo.fecha).toLocaleString('es-MX')}
                    </p>
                    <p className="mt-1 text-[10px] font-black uppercase tracking-wider text-slate-500">
                      {recibo.metodoPago}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-lg font-black text-emerald-700">
                      ${recibo.montoAbonado.toLocaleString('es-MX')}
                    </span>
                    <button
                      type="button"
                      onClick={() => setReciboSeleccionado(recibo)}
                      className="rounded-xl bg-indigo-600 px-4 py-3 text-[10px] font-black uppercase tracking-widest text-white hover:bg-indigo-700"
                    >
                      Reimprimir
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      )}

      {reciboSeleccionado && (
        <ReciboPago
          datos={reciboSeleccionado}
          onClose={() => setReciboSeleccionado(null)}
          titulo="Reimpresión de recibo"
        />
      )}
    </>
  )
}
