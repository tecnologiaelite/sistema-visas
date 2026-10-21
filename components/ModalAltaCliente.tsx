// components/ModalAltaCliente.tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

interface ServicioItem { id: number; nombre: string }
interface AsesorItem { id: string; nombre: string }

interface ModalAltaClienteProps {
  cliente?: any;
  servicios: ServicioItem[];
  asesores: AsesorItem[];
  action: (formData: FormData) => Promise<any>;
}

export default function ModalAltaCliente({ cliente, servicios, asesores, action }: ModalAltaClienteProps) {
  const router = useRouter()
  const modalId = cliente ? `modal-edit-${cliente.id}` : 'modal-alta-new';
  
  const [serviciosSeleccionados, setServiciosSeleccionados] = useState<any[]>(
    cliente?.cliente_servicios?.length > 0 
      ? cliente.cliente_servicios.map((s: any) => ({ 
          servicio_id: s.servicio_id, 
          fecha_cas: s.fecha_cas?.split('T')[0] || '', 
          fecha_consulado: s.fecha_consulado?.split('T')[0] || '',
          no_aplica_cas: s.no_aplica_cas || false,
          no_aplica_consulado: s.no_aplica_consulado || false
        }))
      : [{ servicio_id: '', fecha_cas: '', fecha_consulado: '', no_aplica_cas: false, no_aplica_consulado: false }]
  );
  
  const [familiares, setFamiliares] = useState<any[]>(
    cliente?.cliente_familiares || []
  );

  const agregarServicio = () => setServiciosSeleccionados([...serviciosSeleccionados, { servicio_id: '', fecha_cas: '', fecha_consulado: '', no_aplica_cas: false, no_aplica_consulado: false }]);
  const eliminarServicio = (index: number) => setServiciosSeleccionados(serviciosSeleccionados.filter((_, i) => i !== index));
  
  const agregarFamiliar = () => setFamiliares([...familiares, { nombre: '', parentesco: '', edad: '', sexo: '' }]);
  const eliminarFamiliar = (index: number) => setFamiliares(familiares.filter((_, i) => i !== index));

  const actualizarServicio = (index: number, campo: string, valor: any) => {
    const nuevos = [...serviciosSeleccionados];
    nuevos[index][campo] = valor;
    setServiciosSeleccionados(nuevos);
  };

  const actualizarFamiliar = (index: number, campo: string, valor: string) => {
    const nuevos = [...familiares];
    nuevos[index][campo] = valor;
    setFamiliares(nuevos);
  };

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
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

      <div id={modalId} className="hidden fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md">
        <div className="bg-white w-full max-w-2xl rounded-[2.5rem] p-8 shadow-2xl relative border border-slate-100 text-left max-h-[90vh] overflow-y-auto">
          <button 
            onClick={() => { const m = document.getElementById(modalId); if (m) m.classList.add('hidden'); }} 
            className="absolute top-6 right-6 text-slate-400 hover:text-rose-500 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          <form
            action={async (fd) => {
              fd.set('servicios_json', JSON.stringify(serviciosSeleccionados));
              fd.set('familiares_json', JSON.stringify(familiares));
              const result = await action(fd);
              if (!result?.success) {
                alert(`Error al guardar: ${result?.error || 'No se pudo completar la solicitud.'}`);
                return;
              }
              if (result.authorizationRequestId) {
                alert('Solicitud de edición enviada al administrador. Los cambios se aplicarán al ingresar el token aprobado.');
                const m = document.getElementById(modalId);
                if (m) m.classList.add('hidden');
                router.refresh();
              } else {
                const m = document.getElementById(modalId);
                if (m) m.classList.add('hidden');
              }
            }}
            className="space-y-5"
          >
            {cliente && <input type="hidden" name="id" value={cliente.id} />}

            <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter mb-4 italic">
              {cliente ? "Editar Expediente" : "Nuevo Expediente"}
            </h3>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-4">
              <h4 className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">Datos del Titular</h4>
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Nombre Completo</label>
                <input type="text" name="nombre" defaultValue={cliente?.nombre} required placeholder="MARÍA DEL CARMEN REYES" className="w-full p-3 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:border-indigo-500 uppercase" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">WhatsApp</label>
                  <input type="tel" name="telefono" defaultValue={cliente?.telefono} placeholder="6641234567" className="w-full p-3 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:border-indigo-500" />
                </div>
                <div>
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Correo (Opcional)</label>
                  <input type="email" name="correo" defaultValue={cliente?.correo} placeholder="ejemplo@correo.com" className="w-full p-3 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:border-indigo-500" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Edad</label>
                  <input type="number" name="edad" defaultValue={cliente?.edad} placeholder="32" className="w-full p-3 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:border-indigo-500" />
                </div>
                <div>
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Sexo</label>
                  <select name="sexo" defaultValue={cliente?.sexo || ''} className="w-full p-3 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-indigo-500">
                    <option value="">Selecciona...</option>
                    <option value="F">Femenino</option>
                    <option value="M">Masculino</option>
                  </select>
                </div>
                <div>
                  <label className="text-[9px] font-black text-indigo-600 uppercase tracking-widest block mb-1.5 ml-1">Asesor</label>
                  <select name="agente_id" defaultValue={cliente?.agente_id || ''} className="w-full p-3 bg-white border border-indigo-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-indigo-500">
                    <option value="">Sin Asignar</option>
                    {asesores.map((a) => <option key={a.id} value={a.id}>{a.nombre.toUpperCase()}</option>)}
                  </select>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Servicios Contratados</h4>
                <button type="button" onClick={agregarServicio} className="text-[10px] font-black text-indigo-600 hover:text-indigo-800 uppercase">+ Agregar Servicio</button>
              </div>
              {serviciosSeleccionados.map((s, index) => (
                <div key={index} className="grid grid-cols-12 gap-2 items-end bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div className="col-span-4">
                    <label className="text-[8px] font-black text-slate-400 uppercase block mb-1">Servicio</label>
                    <select value={s.servicio_id} onChange={(e) => actualizarServicio(index, 'servicio_id', e.target.value)} required className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-800 outline-none focus:border-indigo-500">
                      <option value="">Seleccionar...</option>
                      {servicios.map((serv) => <option key={serv.id} value={serv.id}>{serv.nombre.toUpperCase()}</option>)}
                    </select>
                  </div>
                  <div className="col-span-3">
                    <label className="text-[8px] font-black text-slate-400 uppercase block mb-1">Fecha CAS</label>
                    <input 
                      type="date" 
                      value={s.fecha_cas} 
                      onChange={(e) => actualizarServicio(index, 'fecha_cas', e.target.value)} 
                      disabled={s.no_aplica_cas}
                      className={`w-full p-2 border rounded-lg text-xs font-bold outline-none ${
                        s.no_aplica_cas ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-white border-slate-200 text-slate-800 focus:border-indigo-500'
                      }`} 
                    />
                    <label className="flex items-center gap-1 mt-1 cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={s.no_aplica_cas || false}
                        onChange={(e) => {
                          actualizarServicio(index, 'no_aplica_cas', e.target.checked);
                          if (e.target.checked) actualizarServicio(index, 'fecha_cas', '');
                        }}
                        className="w-3 h-3 text-indigo-600 rounded"
                      />
                      <span className="text-[8px] font-bold text-slate-600">No aplica</span>
                    </label>
                  </div>
                  <div className="col-span-4">
                    <label className="text-[8px] font-black text-slate-400 uppercase block mb-1">Consulado</label>
                    <input 
                      type="date" 
                      value={s.fecha_consulado} 
                      onChange={(e) => actualizarServicio(index, 'fecha_consulado', e.target.value)} 
                      disabled={s.no_aplica_consulado}
                      className={`w-full p-2 border rounded-lg text-xs font-bold outline-none ${
                        s.no_aplica_consulado ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-white border-slate-200 text-slate-800 focus:border-indigo-500'
                      }`} 
                    />
                    <label className="flex items-center gap-1 mt-1 cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={s.no_aplica_consulado || false}
                        onChange={(e) => {
                          actualizarServicio(index, 'no_aplica_consulado', e.target.checked);
                          if (e.target.checked) actualizarServicio(index, 'fecha_consulado', '');
                        }}
                        className="w-3 h-3 text-indigo-600 rounded"
                      />
                      <span className="text-[8px] font-bold text-slate-600">No aplica</span>
                    </label>
                  </div>
                  <div className="col-span-1">
                    {serviciosSeleccionados.length > 1 && (
                      <button type="button" onClick={() => eliminarServicio(index)} className="w-full p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition">
                        <svg className="h-4 w-4 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Familiares / Dependientes</h4>
                <button type="button" onClick={agregarFamiliar} className="text-[10px] font-black text-indigo-600 hover:text-indigo-800 uppercase">+ Agregar Familiar</button>
              </div>
              {familiares.map((f, index) => (
                <div key={index} className="grid grid-cols-12 gap-2 items-end bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div className="col-span-4">
                    <label className="text-[8px] font-black text-slate-400 uppercase block mb-1">Nombre</label>
                    <input type="text" value={f.nombre} onChange={(e) => actualizarFamiliar(index, 'nombre', e.target.value)} required placeholder="Nombre completo" className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-800 outline-none focus:border-indigo-500 uppercase" />
                  </div>
                  <div className="col-span-3">
                    <label className="text-[8px] font-black text-slate-400 uppercase block mb-1">Parentesco</label>
                    <input type="text" value={f.parentesco} onChange={(e) => actualizarFamiliar(index, 'parentesco', e.target.value)} placeholder="Ej: Esposo" className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-800 outline-none focus:border-indigo-500 uppercase" />
                  </div>
                  <div className="col-span-2">
                    <label className="text-[8px] font-black text-slate-400 uppercase block mb-1">Edad</label>
                    <input type="number" value={f.edad} onChange={(e) => actualizarFamiliar(index, 'edad', e.target.value)} placeholder="0" className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-800 outline-none focus:border-indigo-500" />
                  </div>
                  <div className="col-span-2">
                    <label className="text-[8px] font-black text-slate-400 uppercase block mb-1">Sexo</label>
                    <select value={f.sexo} onChange={(e) => actualizarFamiliar(index, 'sexo', e.target.value)} className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-800 outline-none focus:border-indigo-500">
                      <option value="">--</option>
                      <option value="F">F</option>
                      <option value="M">M</option>
                    </select>
                  </div>
                  <div className="col-span-1">
                    <button type="button" onClick={() => eliminarFamiliar(index)} className="w-full p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition">
                      <svg className="h-4 w-4 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Costo Total del Expediente ($)</label>
                <input type="number" step="0.01" name="costo_total" defaultValue={cliente?.costo_total} required placeholder="3500" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:border-indigo-500" />
              </div>
              <div>
                <label className="text-[9px] font-black text-amber-600 uppercase tracking-widest block mb-1.5 ml-1">Notas Generales</label>
                <input type="text" name="notas" defaultValue={cliente?.notas} placeholder="Observaciones..." className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:border-indigo-500" />
              </div>
            </div>

            <button type="submit" className="w-full bg-slate-900 text-white py-4 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-indigo-600 transition-all shadow-lg mt-2">
              {cliente ? "Guardar Cambios" : "Registrar Entrada de Expediente"}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}