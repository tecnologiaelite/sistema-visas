// components/ModalAltaCliente.tsx
'use client'

interface ModalAltaClienteProps {
  servicios: any[];
  action: (formData: FormData) => Promise<void>;
}

export default function ModalAltaCliente({ servicios, action }: ModalAltaClienteProps) {
  return (
    <>
      <button 
        onClick={() => {
          const modal = document.getElementById('modal-alta');
          if (modal) modal.classList.remove('hidden');
        }} 
        className="w-full sm:w-auto bg-indigo-600 text-white px-6 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-700 transition shadow-md whitespace-nowrap"
      >
        + Nuevo Expediente
      </button>

      <div 
        id="modal-alta" 
        className="hidden fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md"
      >
        <div className="bg-white w-full max-w-xl rounded-[2.5rem] p-8 shadow-2xl relative border border-slate-100 text-left">
          <button 
            onClick={() => {
              const modal = document.getElementById('modal-alta');
              if (modal) modal.classList.add('hidden');
            }} 
            className="absolute top-6 right-6 text-slate-400 hover:text-rose-500 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter mb-6 italic">Registrar Nuevo Cliente</h3>
          
          <form 
            action={async (formData) => {
              await action(formData);
              const modal = document.getElementById('modal-alta');
              const form = document.getElementById('form-alta-reseteable') as HTMLFormElement;
              if (modal) modal.classList.add('hidden');
              if (form) form.reset();
            }}
            id="form-alta-reseteable"
            className="space-y-4"
          >
            <div>
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Nombre Completo</label>
              <input type="text" name="nombre" required placeholder="JUAN PÉREZ LÓPEZ" className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500 uppercase transition-all" />
            </div>

            <div>
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Teléfono Móvil (WhatsApp)</label>
              <input type="tel" name="telefono" required placeholder="6641234567" className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500 transition-all" />
            </div>

            <div>
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Servicio Solicitado</label>
              <select name="servicio_id" required className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:bg-white focus:border-indigo-500 transition-all cursor-pointer">
                <option value="">Selecciona una opción...</option>
                {servicios.map((s) => (
                  <option key={s.id} value={s.id}>{s.nombre.toUpperCase()} (${s.precio_base})</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Costo Acordado ($)</label>
                <input type="number" name="costo_total" required placeholder="3500" className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500 transition-all" />
              </div>
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Anticipo / Primer Pago ($)</label>
                <input type="number" name="anticipo" defaultValue="0" placeholder="1500" className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500 transition-all" />
              </div>
            </div>

            <div>
              <label className="text-[9px] font-black text-amber-600 uppercase tracking-widest block mb-1.5 ml-1">Notas Iniciales</label>
              <input type="text" name="notas" placeholder="Ej: Trae pasaporte vencido, requiere renovación urgente" className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500 transition-all" />
            </div>

            <button type="submit" className="w-full bg-slate-900 text-white py-4 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-indigo-600 transition-all shadow-lg mt-4">
              Guardar y Registrar Expediente
            </button>
          </form>
        </div>
      </div>
    </>
  );
}