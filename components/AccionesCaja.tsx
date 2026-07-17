'use client'

import { useState, useRef } from 'react';
import ReciboPago from './ReciboPago';

interface AccionesCajaProps {
  clienteId: string;
  clienteNombre: string;
  telefono: string | null;
  saldoRestante: number;
  esCompleto: boolean;
  manejarAbonoAction: (formData: FormData) => Promise<any>;
}

export default function AccionesCaja({ 
  clienteId, clienteNombre, telefono, saldoRestante, esCompleto, manejarAbonoAction 
}: AccionesCajaProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [reciboData, setReciboData] = useState<any>(null);
  const [error, setError] = useState('');
  const montoRef = useRef<HTMLInputElement>(null);
  const metodoRef = useRef<HTMLSelectElement>(null);

  const handleSubmit = async (formData: FormData) => {
    const montoStr = formData.get('monto') as string;
    const metodoPago = formData.get('metodo_pago') as string || 'Efectivo';
    const monto = parseFloat(montoStr) || 0;
    
    if (monto <= 0) {
      setError('Ingresa un monto válido');
      return;
    }
    if (monto > saldoRestante) {
      if (!confirm(`El monto ($${monto}) es mayor al saldo ($${saldoRestante}). ¿Continuar de todos modos?`)) {
        return;
      }
    }

    setError('');
    setIsPending(true);
    
    try {
      // Llamar directamente a la acción del servidor
      const response = await fetch('/api/abono', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clienteId, monto, metodoPago })
      });
      const result = await response.json();
      
      if (result.success && result.recibo) {
        setReciboData(result.recibo);
        setIsModalOpen(false);
      } else {
        setError(result.error || 'Error al registrar el abono');
      }
    } catch (e) {
      // Fallback: usar la Server Action directamente
      const fd = new FormData();
      fd.set('cliente_id', clienteId);
      fd.set('monto', monto.toString());
      fd.set('metodo_pago', metodoPago);
      await manejarAbonoAction(fd);
      
      // Como no tenemos el recibo del fallback, cerramos el modal
      setIsModalOpen(false);
      alert(`Abono de $${monto} registrado correctamente`);
    } finally {
      setIsPending(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setIsModalOpen(true)}
        disabled={esCompleto}
        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
          esCompleto 
            ? 'bg-slate-100 text-slate-400 cursor-not-allowed' 
            : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white border border-emerald-200'
        }`}
        title={esCompleto ? 'Expediente liquidado' : 'Registrar abono'}
      >
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
        Abono
      </button>

      {/* MODAL DE ABONO */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
          <div className="bg-white w-full max-w-md rounded-3xl p-8 shadow-2xl relative">
            <button 
              onClick={() => { setIsModalOpen(false); setError(''); }}
              className="absolute top-4 right-4 text-slate-400 hover:text-rose-500"
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter mb-1">Registrar Abono</h3>
            <p className="text-xs font-bold text-slate-500 mb-5">{clienteNombre}</p>

            <div className="bg-slate-50 rounded-2xl p-4 mb-5">
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-500 font-bold">Saldo actual:</span>
                <span className="font-black text-rose-600">${saldoRestante.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500 font-bold">Teléfono:</span>
                <span className="font-bold text-slate-700">{telefono || 'N/A'}</span>
              </div>
            </div>

            <form action={handleSubmit} className="space-y-4">
              <input type="hidden" name="cliente_id" value={clienteId} />
              
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Monto a abonar ($)</label>
                <input 
                  ref={montoRef}
                  type="number" 
                  name="monto" 
                  step="0.01"
                  min="0.01"
                  max={saldoRestante}
                  required 
                  autoFocus
                  placeholder="0.00"
                  className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-lg font-black text-slate-900 outline-none focus:bg-white focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Método de pago</label>
                <select 
                  ref={metodoRef}
                  name="metodo_pago"
                  defaultValue="Efectivo"
                  className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 outline-none focus:bg-white focus:border-indigo-500 cursor-pointer"
                >
                  <option value="Efectivo">💵 Efectivo</option>
                  <option value="Tarjeta">💳 Tarjeta</option>
                  <option value="Transferencia">🏦 Transferencia</option>
                  <option value="Cheque">📄 Cheque</option>
                </select>
              </div>

              {error && (
                <div className="bg-rose-50 text-rose-700 text-xs font-bold p-3 rounded-xl border border-rose-200">
                  {error}
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button 
                  type="button"
                  onClick={() => { setIsModalOpen(false); setError(''); }}
                  className="flex-1 bg-slate-100 text-slate-700 py-3 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-slate-200 transition"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  disabled={isPending}
                  className="flex-1 bg-emerald-600 text-white py-3 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-emerald-700 transition shadow-lg disabled:opacity-50"
                >
                  {isPending ? 'Procesando...' : 'Cobrar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DE RECIBO */}
      {reciboData && (
        <ReciboPago 
          datos={reciboData} 
          onClose={() => setReciboData(null)} 
        />
      )}
    </>
  );
}