// components/AccionesCaja.tsx
'use client'

import { useState, useEffect, useRef } from 'react'

interface AccionesCajaProps {
  clienteId: string;
  clienteNombre: string;
  telefono: string | null;
  saldoRestante: number;
  esCompleto: boolean;
  manejarAbonoAction: (formData: FormData) => Promise<void>;
}

export default function AccionesCaja({
  clienteId,
  clienteNombre,
  telefono,
  saldoRestante,
  esCompleto,
  manejarAbonoAction
}: AccionesCajaProps) {
  const [mounted, setMounted] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const abrirModal = () => {
    dialogRef.current?.showModal();
  };

  const cerrarModal = () => {
    dialogRef.current?.close();
  };

  if (!mounted) {
    return (
      <div className="flex items-center justify-center gap-2 invisible">
        <button className="px-3 py-2 text-[10px] uppercase tracking-wider">$ Abonar</button>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center gap-2">
      
      {/* BOTÓN RECEPTOR */}
      {!esCompleto ? (
        <>
          <button 
            type="button"
            onClick={abrirModal}
            className="px-3 py-2 bg-amber-50 text-amber-800 rounded-xl hover:bg-amber-600 hover:text-white font-black text-[10px] uppercase tracking-wider transition-all border border-amber-200 shadow-sm"
          >
            $ Abonar
          </button>

          {/* MODAL INLINE CORREGIDO (CENTRADISIMO EN PANTALLA) */}
          <dialog 
            ref={dialogRef}
            className="fixed inset-0 m-auto backdrop:bg-slate-900/40 p-0 rounded-[2.5rem] border border-slate-200 shadow-2xl w-full max-w-md bg-white outline-none open:animate-in open:fade-in open:zoom-in-95 duration-200"
          >
            <div className="p-6 md:p-8 space-y-6">
              
              {/* Encabezado del Modal */}
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-lg font-black text-slate-900 uppercase italic tracking-tight">Registrar Abono</h3>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Caja de Recepción</p>
                </div>
                <button 
                  type="button" 
                  onClick={cerrarModal}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-500 font-black text-xs p-2 rounded-xl h-8 w-8 flex items-center justify-center transition-all"
                >
                  ✕
                </button>
              </div>

              {/* Info del cliente */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-1 text-left">
                <div className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Cliente</div>
                <div className="text-xs font-black text-slate-800 uppercase tracking-tight">{clienteNombre}</div>
                <div className="text-xs font-bold text-rose-600 pt-1">
                  Saldo Restante Pendiente: <span className="font-black">${saldoRestante.toLocaleString()} MXN</span>
                </div>
              </div>

              {/* Formulario conectado al Server Action */}
              <form 
                action={async (formData) => {
                  setIsPending(true);
                  try {
                    await manejarAbonoAction(formData);
                    cerrarModal();
                  } catch (error) {
                    console.error(error);
                  } finally {
                    setIsPending(false);
                  }
                }} 
                className="space-y-4 text-left"
              >
                <input type="hidden" name="cliente_id" value={clienteId} />
                
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">
                    Monto a ingresar ($)
                  </label>
                  <input 
                    type="number" 
                    name="monto" 
                    min="1"
                    max={saldoRestante} 
                    required 
                    step="any"
                    placeholder={`Cantidad (Máx $${saldoRestante})`}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
                  />
                </div>

                {/* Botones de Control */}
                <div className="flex gap-3 pt-2">
                  <button 
                    type="button"
                    onClick={cerrarModal}
                    className="w-1/3 bg-slate-100 text-slate-500 font-black text-[10px] uppercase tracking-wider py-3.5 rounded-xl hover:bg-slate-200 transition-all"
                  >
                    Cancelar
                  </button>
                  <button 
                    type="submit" 
                    disabled={isPending}
                    className="w-2/3 bg-slate-900 text-white font-black text-[10px] uppercase tracking-wider py-3.5 rounded-xl hover:bg-emerald-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow"
                  >
                    {isPending ? 'Procesando...' : 'Confirmar Pago'}
                  </button>
                </div>
              </form>

            </div>
          </dialog>
        </>
      ) : (
        <span className="text-emerald-600 font-bold text-xs p-2">✓</span>
      )}

      {/* ENVIAR NOTIFICACIÓN POR WHATSAPP */}
      {telefono && (
        <a 
          href={`https://wa.me/${telefono.replace(/\s+/g, '')}?text=${encodeURIComponent(
            `Hola ${clienteNombre}, tu saldo actual es de $${saldoRestante.toLocaleString()} pesos de tu servicio en Trámites Visa Tijuana.`
          )}`}
          target="_blank" 
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-50 text-emerald-700 rounded-xl hover:bg-emerald-600 hover:text-white font-black text-[10px] uppercase tracking-wider transition-all shadow-sm"
        >
          Notificar
        </a>
      )}
    </div>
  );
}