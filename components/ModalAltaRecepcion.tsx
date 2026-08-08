// components/ModalAltaRecepcion.tsx
'use client'
import { useState } from 'react'

interface ServicioItem {
  id: number;
  nombre: string;
}
interface AsesorItem {
  id: string;
  nombre: string;
}
interface ModalAltaRecepcionProps {
  servicios: ServicioItem[];
  asesores: AsesorItem[];
  action: (formData: FormData) => Promise<{ success: boolean; error?: string }>;
}

export default function ModalAltaRecepcion({ servicios, asesores, action }: ModalAltaRecepcionProps) {
  // NUEVO: Estados para los checkboxes "No aplica"
  const [noAplicaCas, setNoAplicaCas] = useState(false)
  const [noAplicaConsulado, setNoAplicaConsulado] = useState(false)

  const resetearModal = () => {
    const modal = document.getElementById('modal-alta-recepcion');
    const form = document.getElementById('form-recepcion-reseteable') as HTMLFormElement;
    if (modal) modal.classList.add('hidden');
    if (form) form.reset();
    setNoAplicaCas(false);
    setNoAplicaConsulado(false);
  }

  return (
    <>
      <button
        onClick={() => {
          const modal = document.getElementById('modal-alta-recepcion');
          if (modal) modal.classList.remove('hidden');
        }}
        className="bg-indigo-600 text-white px-6 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-700 transition shadow-md whitespace-nowrap"
      >
        + Registrar Cliente
      </button>
      <div 
        id="modal-alta-recepcion" 
        className="hidden fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md"
      >
        <div className="bg-white w-full max-w-xl rounded-[2.5rem] p-8 shadow-2xl relative border border-slate-100 text-left max-h-[90vh] overflow-y-auto">
          <button 
            onClick={resetearModal}
            className="absolute top-6 right-6 text-slate-400 hover:text-rose-500 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter mb-6 italic">Recepcionar Nuevo Cliente</h3>
          <form 
            action={async (formData) => {
              // NUEVO: Agregar los flags al FormData antes de enviar
              formData.set('no_aplica_cas', noAplicaCas ? 'true' : 'false');
              formData.set('no_aplica_consulado', noAplicaConsulado ? 'true' : 'false');
              
              const res = await action(formData);
              if (res?.success) {
                resetearModal();
              } else {
                alert(`Error al guardar: ${res?.error}`);
              }
            }}
            id="form-recepcion-reseteable"
            className="space-y-4"
          >
            <div>
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Nombre Completo</label>
              <input type="text" name="nombre" required placeholder="MARÍA DEL CARMEN REYES" className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500 uppercase transition-all" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">WhatsApp</label>
                <input type="tel" name="telefono" placeholder="6641234567" className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500 transition-all" />
              </div>
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Correo Electrónico (Opcional)</label>
                <input type="email" name="correo" placeholder="ejemplo@correo.com" className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500 transition-all" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Edad (Opcional)</label>
                <input type="number" name="edad" placeholder="32" className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500 transition-all" />
              </div>
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Sexo (Opcional)</label>
                <select name="sexo" className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:bg-white focus:border-indigo-500 transition-all cursor-pointer">
                  <option value="">Selecciona...</option>
                  <option value="F">Femenino</option>
                  <option value="M">Masculino</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Servicio Solicitado</label>
                <select name="tipo_servicio_id" required className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:bg-white focus:border-indigo-500 transition-all cursor-pointer">
                  <option value="">Selecciona servicio...</option>
                  {servicios.map((s) => (
                    <option key={s.id} value={s.id}>{s.nombre.toUpperCase()}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[9px] font-black text-indigo-600 uppercase tracking-widest block mb-1.5 ml-1">Asignar a Asesor</label>
                <select name="agente_id" className="w-full p-3.5 bg-slate-50 border border-indigo-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:bg-white focus:border-indigo-500 transition-all cursor-pointer">
                  <option value="">Sin Asignar (Ninguno)</option>
                  {asesores.map((a) => (
                    <option key={a.id} value={a.id}>{a.nombre.toUpperCase()}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Costo Total ($)</label>
              <input type="number" step="0.01" name="costo_total" required placeholder="3500" className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500 transition-all" />
            </div>
            
            {/* NUEVO: Sección de fechas con checkboxes "No aplica" */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Fecha CAS</label>
                <input 
                  type="date" 
                  name="fecha_cas" 
                  disabled={noAplicaCas}
                  className={`w-full p-3.5 border rounded-xl text-xs font-bold outline-none transition-all ${
                    noAplicaCas 
                      ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed opacity-60' 
                      : 'bg-slate-50 border-slate-200 text-slate-800 focus:bg-white focus:border-indigo-500'
                  }`} 
                />
                <label className="flex items-center gap-2 cursor-pointer group">
                  <input 
                    type="checkbox" 
                    checked={noAplicaCas}
                    onChange={(e) => {
                      setNoAplicaCas(e.target.checked);
                      if (e.target.checked) {
                        const input = document.querySelector('input[name="fecha_cas"]') as HTMLInputElement;
                        if (input) input.value = '';
                      }
                    }}
                    className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
                  />
                  <span className="text-[10px] font-bold text-slate-600 group-hover:text-indigo-600 transition">No aplica CAS</span>
                </label>
              </div>
              <div className="space-y-2">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Fecha Consulado</label>
                <input 
                  type="date" 
                  name="fecha_consulado" 
                  disabled={noAplicaConsulado}
                  className={`w-full p-3.5 border rounded-xl text-xs font-bold outline-none transition-all ${
                    noAplicaConsulado 
                      ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed opacity-60' 
                      : 'bg-slate-50 border-slate-200 text-slate-800 focus:bg-white focus:border-indigo-500'
                  }`} 
                />
                <label className="flex items-center gap-2 cursor-pointer group">
                  <input 
                    type="checkbox" 
                    checked={noAplicaConsulado}
                    onChange={(e) => {
                      setNoAplicaConsulado(e.target.checked);
                      if (e.target.checked) {
                        const input = document.querySelector('input[name="fecha_consulado"]') as HTMLInputElement;
                        if (input) input.value = '';
                      }
                    }}
                    className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
                  />
                  <span className="text-[10px] font-bold text-slate-600 group-hover:text-indigo-600 transition">No aplica Consulado</span>
                </label>
              </div>
            </div>

            <div>
              <label className="text-[9px] font-black text-amber-600 uppercase tracking-widest block mb-1.5 ml-1">Notas del Expediente</label>
              <input type="text" name="notas" placeholder="Ej: Trae pasaporte, requiere atención rápida" className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500 transition-all" />
            </div>
            <button type="submit" className="w-full bg-slate-900 text-white py-4 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-indigo-600 transition-all shadow-lg mt-4">
              Registrar Entrada de Expediente
            </button>
          </form>
        </div>
      </div>
    </>
  );
}