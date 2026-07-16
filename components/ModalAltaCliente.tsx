<<<<<<< HEAD
// components/ModalAltaCliente.tsx
'use client'

interface ServicioItem {
  id: number;
  nombre: string;
}

interface AsesorItem {
  id: string;
  nombre: string;
}

interface ModalAltaClienteProps {
  cliente?: any;
  servicios: ServicioItem[];
  asesores: AsesorItem[];
  action: (formData: FormData) => Promise<any>;
}

export default function ModalAltaCliente({ cliente, servicios, asesores, action }: ModalAltaClienteProps) {
  // ID dinámico por cliente para evitar conflictos cuando hay varios modales en la tabla
  const modalId = cliente ? `modal-edit-${cliente.id}` : 'modal-alta-new';

  return (
    <>
      <button
        onClick={() => {
          const modal = document.getElementById(modalId);
          if (modal) modal.classList.remove('hidden');
        }}
        className={
          cliente
            ? "text-blue-600 hover:text-blue-800 font-bold text-xs flex items-center gap-1"
            : "w-full sm:w-auto bg-indigo-600 text-white px-6 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-700 transition shadow-md whitespace-nowrap"
        }
      >
        {cliente ? (
          <>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            Editar
          </>
        ) : (
          "+ Nuevo Expediente"
        )}
      </button>

      <div
        id={modalId}
        className="hidden fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md"
      >
        <div className="bg-white w-full max-w-xl rounded-[2.5rem] p-8 shadow-2xl relative border border-slate-100 text-left max-h-[90vh] overflow-y-auto">
          {/* BOTÓN DE CERRAR */}
          <button 
            onClick={() => {
              const modal = document.getElementById(modalId);
              if (modal) modal.classList.add('hidden');
            }} 
            className="absolute top-6 right-6 text-slate-400 hover:text-rose-500 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          <form
            action={async (fd) => {
              await action(fd);
              const m = document.getElementById(modalId);
              if (m) m.classList.add('hidden');
            }}
            className="space-y-4"
          >
            {/* Campo oculto con el ID del cliente para identificar que es edición */}
            {cliente && <input type="hidden" name="id" value={cliente.id} />}

            <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter mb-6 italic">
              {cliente ? "Editar Expediente" : "Nuevo Expediente"}
            </h3>

            {/* NOMBRE */}
            <div>
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Nombre Completo</label>
              <input 
                type="text" 
                name="nombre" 
                defaultValue={cliente?.nombre}
                required 
                placeholder="MARÍA DEL CARMEN REYES" 
                className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500 uppercase transition-all" 
              />
            </div>

            {/* TELÉFONO Y CORREO */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">WhatsApp</label>
                <input 
                  type="tel" 
                  name="telefono" 
                  defaultValue={cliente?.telefono}
                  placeholder="6641234567" 
                  className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500 transition-all" 
                />
              </div>
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Correo Electrónico (Opcional)</label>
                <input 
                  type="email" 
                  name="correo" 
                  defaultValue={cliente?.correo}
                  placeholder="ejemplo@correo.com" 
                  className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500 transition-all" 
                />
              </div>
            </div>

            {/* EDAD Y SEXO */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Edad (Opcional)</label>
                <input 
                  type="number" 
                  name="edad" 
                  defaultValue={cliente?.edad}
                  placeholder="32" 
                  className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500 transition-all" 
                />
              </div>
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Sexo (Opcional)</label>
                <select 
                  name="sexo" 
                  defaultValue={cliente?.sexo || ''}
                  className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:bg-white focus:border-indigo-500 transition-all cursor-pointer"
                >
                  <option value="">Selecciona...</option>
                  <option value="F">Femenino</option>
                  <option value="M">Masculino</option>
                </select>
              </div>
            </div>

            {/* SERVICIO Y ASESOR */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Servicio Solicitado</label>
                <select 
                  name="tipo_servicio_id" 
                  defaultValue={cliente?.tipo_servicio_id || ''}
                  required 
                  className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:bg-white focus:border-indigo-500 transition-all cursor-pointer"
                >
                  <option value="">Selecciona servicio...</option>
                  {servicios.map((s) => (
                    <option key={s.id} value={s.id}>{s.nombre.toUpperCase()}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[9px] font-black text-indigo-600 uppercase tracking-widest block mb-1.5 ml-1">Asignar a Asesor</label>
                <select 
                  name="agente_id" 
                  defaultValue={cliente?.agente_id || ''}
                  className="w-full p-3.5 bg-slate-50 border border-indigo-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:bg-white focus:border-indigo-500 transition-all cursor-pointer"
                >
                  <option value="">Sin Asignar (Ninguno)</option>
                  {asesores.map((a) => (
                    <option key={a.id} value={a.id}>{a.nombre.toUpperCase()}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* COSTO TOTAL */}
            <div>
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Costo Total ($)</label>
              <input 
                type="number" 
                step="0.01" 
                name="costo_total" 
                defaultValue={cliente?.costo_total}
                required 
                placeholder="3500" 
                className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500 transition-all" 
              />
            </div>

            {/* FECHA CAS Y CONSULADO */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Fecha CAS (Opcional)</label>
                <input 
                  type="date" 
                  name="fecha_cas" 
                  defaultValue={cliente?.fecha_cas ? cliente.fecha_cas.split('T')[0] : ''}
                  className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:bg-white focus:border-indigo-500 transition-all" 
                />
              </div>
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Fecha Consulado (Opcional)</label>
                <input 
                  type="date" 
                  name="fecha_consulado" 
                  defaultValue={cliente?.fecha_consulado ? cliente.fecha_consulado.split('T')[0] : ''}
                  className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:bg-white focus:border-indigo-500 transition-all" 
                />
              </div>
            </div>

            {/* NOTAS */}
            <div>
              <label className="text-[9px] font-black text-amber-600 uppercase tracking-widest block mb-1.5 ml-1">Notas del Expediente</label>
              <input 
                type="text" 
                name="notas" 
                defaultValue={cliente?.notas}
                placeholder="Ej: Trae pasaporte, requiere atención rápida" 
                className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500 transition-all" 
              />
            </div>

            {/* BOTÓN GUARDAR */}
            <button 
              type="submit" 
              className="w-full bg-slate-900 text-white py-4 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-indigo-600 transition-all shadow-lg mt-4"
            >
              {cliente ? "Guardar Cambios" : "Registrar Entrada de Expediente"}
            </button>
          </form>
        </div>
      </div>
    </>
  );
=======
// components/ModalAltaCliente.tsx
'use client'

interface ServicioItem {
  id: number;
  nombre: string;
}

interface AsesorItem {
  id: string;
  nombre: string;
}

interface ModalAltaClienteProps {
  cliente?: any;
  servicios: ServicioItem[];
  asesores: AsesorItem[];
  action: (formData: FormData) => Promise<any>;
}

export default function ModalAltaCliente({ cliente, servicios, asesores, action }: ModalAltaClienteProps) {
  // ID dinámico por cliente para evitar conflictos cuando hay varios modales en la tabla
  const modalId = cliente ? `modal-edit-${cliente.id}` : 'modal-alta-new';

  return (
    <>
      <button
        onClick={() => {
          const modal = document.getElementById(modalId);
          if (modal) modal.classList.remove('hidden');
        }}
        className={
          cliente
            ? "text-blue-600 hover:text-blue-800 font-bold text-xs flex items-center gap-1"
            : "w-full sm:w-auto bg-indigo-600 text-white px-6 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-700 transition shadow-md whitespace-nowrap"
        }
      >
        {cliente ? (
          <>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            Editar
          </>
        ) : (
          "+ Nuevo Expediente"
        )}
      </button>

      <div
        id={modalId}
        className="hidden fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md"
      >
        <div className="bg-white w-full max-w-xl rounded-[2.5rem] p-8 shadow-2xl relative border border-slate-100 text-left max-h-[90vh] overflow-y-auto">
          {/* BOTÓN DE CERRAR */}
          <button 
            onClick={() => {
              const modal = document.getElementById(modalId);
              if (modal) modal.classList.add('hidden');
            }} 
            className="absolute top-6 right-6 text-slate-400 hover:text-rose-500 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          <form
            action={async (fd) => {
              await action(fd);
              const m = document.getElementById(modalId);
              if (m) m.classList.add('hidden');
            }}
            className="space-y-4"
          >
            {/* Campo oculto con el ID del cliente para identificar que es edición */}
            {cliente && <input type="hidden" name="id" value={cliente.id} />}

            <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter mb-6 italic">
              {cliente ? "Editar Expediente" : "Nuevo Expediente"}
            </h3>

            {/* NOMBRE */}
            <div>
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Nombre Completo</label>
              <input 
                type="text" 
                name="nombre" 
                defaultValue={cliente?.nombre}
                required 
                placeholder="MARÍA DEL CARMEN REYES" 
                className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500 uppercase transition-all" 
              />
            </div>

            {/* TELÉFONO Y CORREO */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">WhatsApp</label>
                <input 
                  type="tel" 
                  name="telefono" 
                  defaultValue={cliente?.telefono}
                  placeholder="6641234567" 
                  className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500 transition-all" 
                />
              </div>
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Correo Electrónico (Opcional)</label>
                <input 
                  type="email" 
                  name="correo" 
                  defaultValue={cliente?.correo}
                  placeholder="ejemplo@correo.com" 
                  className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500 transition-all" 
                />
              </div>
            </div>

            {/* EDAD Y SEXO */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Edad (Opcional)</label>
                <input 
                  type="number" 
                  name="edad" 
                  defaultValue={cliente?.edad}
                  placeholder="32" 
                  className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500 transition-all" 
                />
              </div>
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Sexo (Opcional)</label>
                <select 
                  name="sexo" 
                  defaultValue={cliente?.sexo || ''}
                  className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:bg-white focus:border-indigo-500 transition-all cursor-pointer"
                >
                  <option value="">Selecciona...</option>
                  <option value="F">Femenino</option>
                  <option value="M">Masculino</option>
                </select>
              </div>
            </div>

            {/* SERVICIO Y ASESOR */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Servicio Solicitado</label>
                <select 
                  name="tipo_servicio_id" 
                  defaultValue={cliente?.tipo_servicio_id || ''}
                  required 
                  className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:bg-white focus:border-indigo-500 transition-all cursor-pointer"
                >
                  <option value="">Selecciona servicio...</option>
                  {servicios.map((s) => (
                    <option key={s.id} value={s.id}>{s.nombre.toUpperCase()}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[9px] font-black text-indigo-600 uppercase tracking-widest block mb-1.5 ml-1">Asignar a Asesor</label>
                <select 
                  name="agente_id" 
                  defaultValue={cliente?.agente_id || ''}
                  className="w-full p-3.5 bg-slate-50 border border-indigo-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:bg-white focus:border-indigo-500 transition-all cursor-pointer"
                >
                  <option value="">Sin Asignar (Ninguno)</option>
                  {asesores.map((a) => (
                    <option key={a.id} value={a.id}>{a.nombre.toUpperCase()}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* COSTO TOTAL */}
            <div>
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Costo Total ($)</label>
              <input 
                type="number" 
                step="0.01" 
                name="costo_total" 
                defaultValue={cliente?.costo_total}
                required 
                placeholder="3500" 
                className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500 transition-all" 
              />
            </div>

            {/* FECHA CAS Y CONSULADO */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Fecha CAS (Opcional)</label>
                <input 
                  type="date" 
                  name="fecha_cas" 
                  defaultValue={cliente?.fecha_cas ? cliente.fecha_cas.split('T')[0] : ''}
                  className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:bg-white focus:border-indigo-500 transition-all" 
                />
              </div>
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Fecha Consulado (Opcional)</label>
                <input 
                  type="date" 
                  name="fecha_consulado" 
                  defaultValue={cliente?.fecha_consulado ? cliente.fecha_consulado.split('T')[0] : ''}
                  className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:bg-white focus:border-indigo-500 transition-all" 
                />
              </div>
            </div>

            {/* NOTAS */}
            <div>
              <label className="text-[9px] font-black text-amber-600 uppercase tracking-widest block mb-1.5 ml-1">Notas del Expediente</label>
              <input 
                type="text" 
                name="notas" 
                defaultValue={cliente?.notas}
                placeholder="Ej: Trae pasaporte, requiere atención rápida" 
                className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500 transition-all" 
              />
            </div>

            {/* BOTÓN GUARDAR */}
            <button 
              type="submit" 
              className="w-full bg-slate-900 text-white py-4 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-indigo-600 transition-all shadow-lg mt-4"
            >
              {cliente ? "Guardar Cambios" : "Registrar Entrada de Expediente"}
            </button>
          </form>
        </div>
      </div>
    </>
  );
>>>>>>> 79ce42c89c32ad37feb3b7db779b4076635e78da
}