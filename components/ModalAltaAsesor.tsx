// components/ModalAltaAsesor.tsx
'use client'
import { useState } from 'react'

interface ServicioItem {
  id: number;
  nombre: string;
}

interface ModalAltaAsesorProps {
  servicios: ServicioItem[];
  action: (formData: FormData) => Promise<{ success: boolean; error?: string }>;
}

export default function ModalAltaAsesor({ servicios, action }: ModalAltaAsesorProps) {
  const [serviciosSeleccionados, setServiciosSeleccionados] = useState<any[]>([
    { servicio_id: '', fecha_cas: '', fecha_consulado: '', no_aplica_cas: false, no_aplica_consulado: false }
  ]);
  const [familiares, setFamiliares] = useState<any[]>([]);

  const resetearModal = () => {
    const modal = document.getElementById('modal-alta-asesor');
    const form = document.getElementById('form-alta-asesor') as HTMLFormElement;
    if (modal) modal.classList.add('hidden');
    if (form) form.reset();
    setServiciosSeleccionados([
      { servicio_id: '', fecha_cas: '', fecha_consulado: '', no_aplica_cas: false, no_aplica_consulado: false }
    ]);
    setFamiliares([]);
  };

  const agregarServicio = () => {
    setServiciosSeleccionados([
      ...serviciosSeleccionados,
      { servicio_id: '', fecha_cas: '', fecha_consulado: '', no_aplica_cas: false, no_aplica_consulado: false }
    ]);
  };

  const eliminarServicio = (index: number) => {
    if (serviciosSeleccionados.length > 1) {
      setServiciosSeleccionados(serviciosSeleccionados.filter((_, i) => i !== index));
    }
  };

  const actualizarServicio = (index: number, campo: string, valor: any) => {
    const nuevos = [...serviciosSeleccionados];
    nuevos[index][campo] = valor;
    setServiciosSeleccionados(nuevos);
  };

  const agregarFamiliar = () => {
    setFamiliares([...familiares, { nombre: '', parentesco: '', edad: '', sexo: '' }]);
  };

  const eliminarFamiliar = (index: number) => {
    setFamiliares(familiares.filter((_, i) => i !== index));
  };

  const actualizarFamiliar = (index: number, campo: string, valor: string) => {
    const nuevos = [...familiares];
    nuevos[index][campo] = valor;
    setFamiliares(nuevos);
  };

  return (
    <>
      <button
        onClick={() => {
          const modal = document.getElementById('modal-alta-asesor');
          if (modal) modal.classList.remove('hidden');
        }}
        className="bg-indigo-600 text-white px-5 py-3 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-700 transition shadow-md whitespace-nowrap flex items-center gap-2"
      >
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
        Nuevo Cliente
      </button>

      <div
        id="modal-alta-asesor"
        className="hidden fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md"
      >
        <div className="bg-white w-full max-w-3xl rounded-[2.5rem] p-8 shadow-2xl relative border border-slate-100 text-left max-h-[90vh] overflow-y-auto">
          <button
            onClick={resetearModal}
            className="absolute top-6 right-6 text-slate-400 hover:text-rose-500 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter mb-6 italic">Nuevo Cliente</h3>
          <form
            action={async (formData) => {
              formData.set('servicios_json', JSON.stringify(serviciosSeleccionados));
              formData.set('familiares_json', JSON.stringify(familiares));
              const res = await action(formData);
              if (res?.success) {
                resetearModal();
              } else {
                alert(`Error al guardar: ${res?.error}`);
              }
            }}
            id="form-alta-asesor"
            className="space-y-6"
          >
            {/* DATOS DEL TITULAR */}
            <div className="bg-indigo-50 p-5 rounded-2xl border border-indigo-100">
              <h4 className="text-[10px] font-black text-indigo-600 uppercase tracking-widest mb-3">📋 Datos del Titular</h4>
              <div className="space-y-3">
                <div>
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Nombre Completo *</label>
                  <input type="text" name="nombre" required placeholder="MARÍA DEL CARMEN REYES" className="w-full p-3 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:border-indigo-500 uppercase" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">WhatsApp *</label>
                    <input type="tel" name="telefono" required placeholder="6641234567" className="w-full p-3 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:border-indigo-500" />
                  </div>
                  <div>
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Correo (Opcional)</label>
                    <input type="email" name="correo" placeholder="ejemplo@correo.com" className="w-full p-3 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:border-indigo-500" />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Edad</label>
                    <input type="number" name="edad" placeholder="32" className="w-full p-3 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:border-indigo-500" />
                  </div>
                  <div>
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Sexo</label>
                    <select name="sexo" className="w-full p-3 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-indigo-500">
                      <option value="">Selecciona...</option>
                      <option value="F">Femenino</option>
                      <option value="M">Masculino</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Costo Total ($)</label>
                    <input type="number" step="0.01" name="costo_total" required placeholder="3500" className="w-full p-3 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:border-indigo-500" />
                  </div>
                </div>
              </div>
            </div>

            {/* SERVICIOS MÚLTIPLES */}
            <div className="bg-purple-50 p-5 rounded-2xl border border-purple-100">
              <div className="flex justify-between items-center mb-3">
                <h4 className="text-[10px] font-black text-purple-600 uppercase tracking-widest">🎯 Servicios Contratados</h4>
                <button type="button" onClick={agregarServicio} className="text-[10px] font-black text-purple-600 hover:text-purple-800 uppercase tracking-wider flex items-center gap-1">
                  <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 4v16m8-8H4" />
                  </svg>
                  Agregar
                </button>
              </div>
              <div className="space-y-3">
                {serviciosSeleccionados.map((s, index) => (
                  <div key={index} className="bg-white p-4 rounded-xl border border-purple-200">
                    <div className="grid grid-cols-12 gap-2 items-end">
                      <div className="col-span-5">
                        <label className="text-[8px] font-black text-slate-400 uppercase block mb-1">Servicio</label>
                        <select
                          value={s.servicio_id}
                          onChange={(e) => actualizarServicio(index, 'servicio_id', e.target.value)}
                          required
                          className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-800 outline-none focus:border-purple-500"
                        >
                          <option value="">Seleccionar...</option>
                          {servicios.map((serv) => (
                            <option key={serv.id} value={serv.id}>{serv.nombre.toUpperCase()}</option>
                          ))}
                        </select>
                      </div>
                      <div className="col-span-3">
                        <label className="text-[8px] font-black text-slate-400 uppercase block mb-1">Fecha CAS</label>
                        <input
                          type="date"
                          value={s.fecha_cas}
                          onChange={(e) => actualizarServicio(index, 'fecha_cas', e.target.value)}
                          disabled={s.no_aplica_cas}
                          className={`w-full p-2 border rounded-lg text-xs font-bold outline-none ${s.no_aplica_cas ? 'bg-slate-100 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                        />
                        <label className="flex items-center gap-1 mt-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={s.no_aplica_cas}
                            onChange={(e) => {
                              actualizarServicio(index, 'no_aplica_cas', e.target.checked);
                              if (e.target.checked) actualizarServicio(index, 'fecha_cas', '');
                            }}
                            className="w-3 h-3 text-purple-600 rounded"
                          />
                          <span className="text-[8px] font-bold text-slate-600">No aplica</span>
                        </label>
                      </div>
                      <div className="col-span-3">
                        <label className="text-[8px] font-black text-slate-400 uppercase block mb-1">Consulado</label>
                        <input
                          type="date"
                          value={s.fecha_consulado}
                          onChange={(e) => actualizarServicio(index, 'fecha_consulado', e.target.value)}
                          disabled={s.no_aplica_consulado}
                          className={`w-full p-2 border rounded-lg text-xs font-bold outline-none ${s.no_aplica_consulado ? 'bg-slate-100 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                        />
                        <label className="flex items-center gap-1 mt-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={s.no_aplica_consulado}
                            onChange={(e) => {
                              actualizarServicio(index, 'no_aplica_consulado', e.target.checked);
                              if (e.target.checked) actualizarServicio(index, 'fecha_consulado', '');
                            }}
                            className="w-3 h-3 text-purple-600 rounded"
                          />
                          <span className="text-[8px] font-bold text-slate-600">No aplica</span>
                        </label>
                      </div>
                      <div className="col-span-1">
                        {serviciosSeleccionados.length > 1 && (
                          <button type="button" onClick={() => eliminarServicio(index)} className="w-full p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition">
                            <svg className="h-4 w-4 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* FAMILIARES */}
            <div className="bg-emerald-50 p-5 rounded-2xl border border-emerald-100">
              <div className="flex justify-between items-center mb-3">
                <h4 className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">‍👩‍👧 Familiares / Dependientes</h4>
                <button type="button" onClick={agregarFamiliar} className="text-[10px] font-black text-emerald-600 hover:text-emerald-800 uppercase tracking-wider flex items-center gap-1">
                  <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 4v16m8-8H4" />
                  </svg>
                  Agregar
                </button>
              </div>
              {familiares.length === 0 ? (
                <p className="text-xs text-slate-400 font-bold text-center py-4">Sin familiares registrados</p>
              ) : (
                <div className="space-y-2">
                  {familiares.map((f, index) => (
                    <div key={index} className="bg-white p-3 rounded-xl border border-emerald-200 grid grid-cols-12 gap-2 items-end">
                      <div className="col-span-4">
                        <label className="text-[8px] font-black text-slate-400 uppercase block mb-1">Nombre</label>
                        <input
                          type="text"
                          value={f.nombre}
                          onChange={(e) => actualizarFamiliar(index, 'nombre', e.target.value)}
                          placeholder="Nombre completo"
                          className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-800 outline-none focus:border-emerald-500 uppercase"
                        />
                      </div>
                      <div className="col-span-3">
                        <label className="text-[8px] font-black text-slate-400 uppercase block mb-1">Parentesco</label>
                        <input
                          type="text"
                          value={f.parentesco}
                          onChange={(e) => actualizarFamiliar(index, 'parentesco', e.target.value)}
                          placeholder="Ej: Esposo"
                          className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-800 outline-none focus:border-emerald-500 uppercase"
                        />
                      </div>
                      <div className="col-span-2">
                        <label className="text-[8px] font-black text-slate-400 uppercase block mb-1">Edad</label>
                        <input
                          type="number"
                          value={f.edad}
                          onChange={(e) => actualizarFamiliar(index, 'edad', e.target.value)}
                          placeholder="0"
                          className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-800 outline-none focus:border-emerald-500"
                        />
                      </div>
                      <div className="col-span-2">
                        <label className="text-[8px] font-black text-slate-400 uppercase block mb-1">Sexo</label>
                        <select
                          value={f.sexo}
                          onChange={(e) => actualizarFamiliar(index, 'sexo', e.target.value)}
                          className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-800 outline-none focus:border-emerald-500"
                        >
                          <option value="">--</option>
                          <option value="F">F</option>
                          <option value="M">M</option>
                        </select>
                      </div>
                      <div className="col-span-1">
                        <button type="button" onClick={() => eliminarFamiliar(index)} className="w-full p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition">
                          <svg className="h-4 w-4 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* NOTAS */}
            <div>
              <label className="text-[9px] font-black text-amber-600 uppercase tracking-widest block mb-1.5 ml-1">Notas del Expediente</label>
              <input type="text" name="notas" placeholder="Ej: Trae pasaporte, requiere atención rápida" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:border-indigo-500" />
            </div>

            <button type="submit" className="w-full bg-slate-900 text-white py-4 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-indigo-600 transition-all shadow-lg">
              Registrar Cliente
            </button>
          </form>
        </div>
      </div>
    </>
  );
}