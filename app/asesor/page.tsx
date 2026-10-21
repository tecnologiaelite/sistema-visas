// app/asesor/page.tsx
export const dynamic = 'force-dynamic';
import { createClient } from '@/utils/supabase/server';
import { getSession } from '@/utils/auth';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import ModalAltaAsesor from '@/components/ModalAltaAsesor';
import SearchInput from '@/components/SearchInput';

interface AsesorPageProps {
  searchParams: Promise<{ q?: string; falta_cita?: string; estado?: string }>;
}

// Función helper para detectar si un cliente tiene falta de cita
function tieneFaltaDeCita(c: any): boolean {
  const serviciosDelCliente = c.cliente_servicios || [];
  
  if (serviciosDelCliente.length > 0) {
    const serviciosConVisa = serviciosDelCliente.filter((s: any) => {
      const nombreServicio = s.servicios_config?.nombre?.toLowerCase() || '';
      return nombreServicio.includes('visa') ||
             nombreServicio.includes('primera vez') ||
             nombreServicio.includes('renovación') ||
             nombreServicio.includes('renovacion');
    });
    
    if (serviciosConVisa.length > 0) {
      return serviciosConVisa.some((s: any) => {
        const faltaCas = !(s.no_aplica_cas || false) && !s.fecha_cas;
        const faltaConsulado = !(s.no_aplica_consulado || false) && !s.fecha_consulado;
        return faltaCas || faltaConsulado;
      });
    }
  }
  
  const nombreServicio = (c.servicios_config?.nombre || '').toLowerCase();
  const esVisa = nombreServicio.includes('visa') ||
                 nombreServicio.includes('primera vez') ||
                 nombreServicio.includes('renovación') ||
                 nombreServicio.includes('renovacion') ||
                 nombreServicio === '';
  
  const faltaCas = !(c.no_aplica_cas || false) && !c.fecha_cas;
  const faltaConsulado = !(c.no_aplica_consulado || false) && !c.fecha_consulado;
  
  return esVisa && (faltaCas || faltaConsulado);
}

// ✅ NUEVA FUNCIÓN: Obtener el nombre del servicio correctamente
function obtenerNombreServicio(c: any): string {
  const serviciosDelCliente = c.cliente_servicios || [];
  if (serviciosDelCliente.length > 0) {
    const primerServicio = serviciosDelCliente[0];
    if (primerServicio.servicios_config?.nombre) {
      return primerServicio.servicios_config.nombre;
    }
  }
  return c.servicios_config?.nombre || 'VISA';
}

export default async function AsesorPage({ searchParams }: AsesorPageProps) {
  const sParams = await searchParams;
  const searchTerm = sParams.q || '';
  const filtroFaltaCita = sParams.falta_cita === 'true';
  const filtroEstado = sParams.estado || ''; // ✅ NUEVO: filtro por estado

  const session = await getSession();
  if (!session || session.rol !== 'asesor') {
    redirect('/login');
  }

  const supabase = await createClient();

  // 1. Cargar catálogo de servicios configurados
  const { data: serviciosConfig } = await supabase
    .from('servicios_config')
    .select('id, nombre')
    .order('nombre', { ascending: true });
  const servicios = serviciosConfig || [];

  // 2. Consulta de clientes asignados al Asesor actual
  let query = supabase
    .from('clientes')
    .select(`id, nombre, telefono, estado_visa, fecha_cas, fecha_consulado, no_aplica_cas, no_aplica_consulado, costo_total, total_pagado, notas, observaciones_seguimiento, servicios_config(nombre), cliente_servicios(servicio_id, fecha_cas, fecha_consulado, no_aplica_cas, no_aplica_consulado, servicios_config(id, nombre))`)
    .eq('agente_id', session.id);

  if (searchTerm) {
    query = query.or(`nombre.ilike.%${searchTerm}%,telefono.ilike.%${searchTerm}%`);
  }
  
  // ✅ NUEVO: Filtrar por estado si viene el parámetro
  if (filtroEstado) {
    query = query.eq('estado_visa', filtroEstado);
  }

  const { data: clientes } = await query.order('fecha_registro', { ascending: false });

  // 3. Estadísticas rápidas (siempre se calculan sobre TODOS los clientes, no filtrados)
  const totalClientes = clientes?.length || 0;
  const clientesConFaltaCita = clientes?.filter(c => tieneFaltaDeCita(c)).length || 0;
  const clientesEnProceso = clientes?.filter(c => c.estado_visa === 'Proceso').length || 0;

  // 4. Filtrar clientes si los filtros están activos
  let clientesFiltrados = clientes || [];
  if (filtroFaltaCita) {
    clientesFiltrados = clientesFiltrados.filter(c => tieneFaltaDeCita(c));
  }

  // 5. Server Action: Crear Cliente (CON SERVICIOS Y FAMILIARES)
  async function crearCliente(formData: FormData) {
    'use server'
    const actionSession = await getSession();
    if (!actionSession || actionSession.rol !== 'asesor') {
      redirect('/login');
    }
    const supabase = await createClient();
    try {
      const costoTotal = parseFloat(formData.get('costo_total') as string) || 0;
      const edadInput = formData.get('edad') as string;

      const nuevoCliente = {
        nombre: (formData.get('nombre') as string).toUpperCase().trim(),
        telefono: (formData.get('telefono') as string || '').replace(/\s+/g, ''),
        correo: formData.get('correo') as string || null,
        edad: edadInput ? parseInt(edadInput) : null,
        sexo: formData.get('sexo') as string || null,
        costo_total: costoTotal,
        total_pagado: 0,
        estado_visa: 'Proceso',
        notas: formData.get('notas') ? (formData.get('notas') as string).toUpperCase().trim() : '',
        agente_id: actionSession.id,
      };

      const { data: clienteData, error: errorCliente } = await supabase
        .from('clientes')
        .insert([nuevoCliente])
        .select('id')
        .single();

      if (errorCliente || !clienteData) {
        console.error("Error al crear cliente:", errorCliente);
        throw errorCliente || new Error("No se pudo crear el cliente");
      }

      const clienteId = clienteData.id;

      const serviciosJson = formData.get('servicios_json') as string;
      if (serviciosJson) {
        try {
          const servicios = JSON.parse(serviciosJson);
          if (servicios.length > 0) {
            const serviciosConCliente = servicios
              .filter((s: any) => s.servicio_id)
              .map((s: any) => ({
                cliente_id: clienteId,
                servicio_id: parseInt(s.servicio_id),
                fecha_cas: s.fecha_cas || null,
                fecha_consulado: s.fecha_consulado || null,
                no_aplica_cas: s.no_aplica_cas || false,
                no_aplica_consulado: s.no_aplica_consulado || false
              }));

            if (serviciosConCliente.length > 0) {
              const { error: errorServicios } = await supabase
                .from('cliente_servicios')
                .insert(serviciosConCliente);
              if (errorServicios) console.error("Error servicios:", errorServicios);
            }
          }
        } catch (e) {
          console.error("Error al procesar servicios:", e);
        }
      }

      const familiaresJson = formData.get('familiares_json') as string;
      if (familiaresJson) {
        try {
          const familiares = JSON.parse(familiaresJson);
          if (familiares.length > 0) {
            const familiaresConCliente = familiares
              .filter((f: any) => f.nombre && f.nombre.trim())
              .map((f: any) => ({
                cliente_id: clienteId,
                nombre: f.nombre.toUpperCase().trim(),
                parentesco: f.parentesco ? f.parentesco.toUpperCase().trim() : null,
                edad: f.edad ? parseInt(f.edad) : null,
                sexo: f.sexo || null
              }));

            if (familiaresConCliente.length > 0) {
              const { error: errorFamiliares } = await supabase
                .from('cliente_familiares')
                .insert(familiaresConCliente);
              if (errorFamiliares) console.error("Error familiares:", errorFamiliares);
            }
          }
        } catch (e) {
          console.error("Error al procesar familiares:", e);
        }
      }

      revalidatePath('/asesor');
      return { success: true };
    } catch (err: any) {
      console.error("Error al crear cliente:", err);
      return { success: false, error: err.message || "Error interno del servidor" };
    }
  }

  // 6. Server Action: Actualizar desde las tarjetas
  async function actualizarTramite(formData: FormData) {
    'use server'
    const supabase = await createClient();
    const id = formData.get('cliente_id');
    const updates = {
      estado_visa: formData.get('estado_visa'),
      notas: formData.get('notas') ? (formData.get('notas') as string).toUpperCase().trim() : '',
      observaciones_seguimiento: formData.get('observaciones'),
      fecha_cas: formData.get('fecha_cas') || null,
      fecha_consulado: formData.get('fecha_consulado') || null,
    };
    await supabase.from('clientes').update(updates).eq('id', id);
    revalidatePath('/asesor');
  }

  // ✅ NUEVA FUNCIÓN: Construir URL con filtros
  const construirUrl = (params: Record<string, string | undefined>) => {
    const url = new URL('/asesor', 'http://localhost');
    Object.entries(params).forEach(([key, value]) => {
      if (value) url.searchParams.set(key, value);
    });
    return url.pathname + url.search;
  };

  return (
    <div className="p-4 md:p-8 bg-slate-50 min-h-screen pb-20">
      <div className="max-w-6xl mx-auto">
        {/* ENCABEZADO SUPERIOR */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
          <div className="flex items-center gap-4">
            <div className="bg-indigo-600 p-3 rounded-2xl shadow-lg shadow-indigo-200">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
            <div>
              <h1 className="text-3xl font-black text-slate-900 tracking-tight uppercase italic leading-none">Mis Trámites</h1>
              <p className="text-slate-500 font-bold text-[10px] uppercase tracking-widest mt-1">Asesor: <span className="text-indigo-600">{session.nombre}</span></p>
            </div>
          </div>
          <div className="w-full md:w-auto flex flex-col sm:flex-row gap-3 items-center">
            <ModalAltaAsesor
              servicios={servicios}
              action={crearCliente}
            />
            <div className="w-full md:w-80">
              <SearchInput defaultValue={searchTerm} />
            </div>
          </div>
        </header>

        {/* PANEL DE ESTADÍSTICAS RÁPIDAS */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          {/* Total de clientes */}
          <a
            href="/asesor"
            className={`bg-white p-5 rounded-2xl border-2 shadow-sm hover:border-indigo-300 transition-all flex items-center justify-between group ${
              !filtroFaltaCita && !filtroEstado ? 'border-indigo-300 ring-2 ring-indigo-100' : 'border-slate-100'
            }`}
          >
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Mis Expedientes</p>
              <p className="text-3xl font-black text-slate-900 tracking-tighter">{totalClientes}</p>
            </div>
            <div className="p-3 bg-indigo-50 rounded-xl group-hover:bg-indigo-100 transition">
              <svg className="h-6 w-6 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
          </a>

          {/* ✅ CORREGIDO: En proceso - AHORA ES CLICKEABLE */}
          <a
            href={filtroEstado === 'Proceso' ? "/asesor" : construirUrl({ estado: 'Proceso' })}
            className={`p-5 rounded-2xl border-2 shadow-sm flex items-center justify-between transition-all ${
              filtroEstado === 'Proceso'
                ? 'bg-amber-50 border-amber-400 ring-2 ring-amber-300'
                : 'bg-white border-slate-100 hover:border-amber-300'
            }`}
          >
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">En Proceso</p>
              <p className="text-3xl font-black text-amber-600 tracking-tighter">{clientesEnProceso}</p>
              {filtroEstado === 'Proceso' && (
                <p className="text-[9px] font-black text-amber-700 mt-1 uppercase tracking-wider">
                  * Filtrando (clic para quitar)
                </p>
              )}
            </div>
            <div className={`p-3 rounded-xl transition ${filtroEstado === 'Proceso' ? 'bg-amber-200' : 'bg-amber-50'}`}>
              <svg className="h-6 w-6 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </a>

          {/* Falta Cita */}
          <a
            href={filtroFaltaCita ? "/asesor" : construirUrl({ falta_cita: 'true' })}
            className={`p-5 rounded-2xl border-2 shadow-sm flex items-center justify-between transition-all ${
              filtroFaltaCita
                ? 'bg-rose-50 border-rose-400 ring-2 ring-rose-300'
                : 'bg-white border-slate-100 hover:border-rose-300'
            }`}
          >
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Falta Cita</p>
              <p className="text-3xl font-black text-rose-600 tracking-tighter">{clientesConFaltaCita}</p>
              {filtroFaltaCita && (
                <p className="text-[9px] font-black text-rose-700 mt-1 uppercase tracking-wider">
                  * Filtrando (clic para quitar)
                </p>
              )}
            </div>
            <div className={`p-3 rounded-xl transition ${filtroFaltaCita ? 'bg-rose-200' : 'bg-rose-50'}`}>
              <svg className="h-6 w-6 text-rose-600" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </div>
          </a>
        </section>

        {/* INDICADORES DE FILTROS ACTIVOS */}
        {(filtroFaltaCita || filtroEstado) && (
          <div className="mb-6 flex flex-wrap gap-3">
            {filtroFaltaCita && (
              <div className="bg-rose-50 border-l-4 border-rose-500 p-4 rounded-r-xl flex items-center justify-between flex-1 min-w-[200px]">
                <div className="flex items-center gap-3">
                  <svg className="h-5 w-5 text-rose-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  <div>
                    <p className="text-sm font-black text-rose-900 uppercase">Mostrando solo expedientes con falta de cita</p>
                    <p className="text-[10px] font-bold text-rose-700 mt-0.5">{clientesFiltrados.length} expediente(s) encontrado(s)</p>
                  </div>
                </div>
              </div>
            )}
            {filtroEstado && (
              <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-xl flex items-center justify-between flex-1 min-w-[200px]">
                <div className="flex items-center gap-3">
                  <svg className="h-5 w-5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div>
                    <p className="text-sm font-black text-amber-900 uppercase">Mostrando solo expedientes en proceso</p>
                    <p className="text-[10px] font-bold text-amber-700 mt-0.5">{clientesFiltrados.length} expediente(s) encontrado(s)</p>
                  </div>
                </div>
              </div>
            )}
            <a href="/asesor" className="bg-slate-900 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-700 transition self-center">
              Quitar todos los filtros
            </a>
          </div>
        )}

        {/* LISTADO DE CLIENTES */}
        <div className="grid grid-cols-1 gap-6">
          {!clientesFiltrados || clientesFiltrados.length === 0 ? (
            <div className="bg-white p-20 text-center rounded-[3rem] border-4 border-dashed border-slate-100">
              <p className="text-slate-400 font-black uppercase tracking-widest text-sm">
                {filtroFaltaCita ? 'No hay expedientes con falta de cita' : filtroEstado ? 'No hay expedientes en proceso' : 'Sin registros encontrados'}
              </p>
              {(searchTerm || filtroFaltaCita || filtroEstado) && (
                <a href="/asesor" className="text-indigo-600 font-black text-xs uppercase underline mt-4 block">Limpiar filtros</a>
              )}
            </div>
          ) : (
            clientesFiltrados.map((c) => {
              const costo = c.costo_total || 0;
              const pagado = c.total_pagado || 0;
              const saldoPendiente = costo - pagado;
              const faltaCita = tieneFaltaDeCita(c);
              const nombreServicio = obtenerNombreServicio(c);

              return (
                <div
                  key={c.id}
                  className={`bg-white border-2 rounded-[2.5rem] shadow-xl shadow-slate-200/40 overflow-hidden transition-all ${
                    faltaCita ? 'border-amber-300 ring-2 ring-amber-100' : 'border-slate-50'
                  }`}
                >
                  <form action={actualizarTramite} className="grid grid-cols-1 lg:grid-cols-12">
                    <div className="lg:col-span-4 p-8 bg-slate-50/50 border-r-2 border-slate-50">
                      <div className="flex justify-between items-start gap-2 mb-4">
                        <span className="text-[9px] font-black bg-indigo-600 text-white px-3 py-1 rounded-full uppercase tracking-widest">
                          {nombreServicio}
                        </span>
                        <a href={`https://wa.me/${c.telefono}?text=Hola ${c.nombre}, le atiende su asesor ${session.nombre}.`} target="_blank" rel="noopener noreferrer" className="p-2 bg-emerald-50 text-emerald-600 rounded-xl hover:bg-emerald-600 hover:text-white transition-all shadow-sm">
                          <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.438 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981z"/></svg>
                        </a>
                      </div>
                      <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tighter mb-1 leading-tight italic">{c.nombre}</h2>
                      <p className="text-slate-400 font-bold text-sm mb-4">{c.telefono}</p>
                      {faltaCita && (
                        <div className="mb-4 inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-100 text-amber-800 text-[10px] font-black uppercase tracking-wider rounded-full border border-amber-300 animate-pulse">
                          <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                          </svg>
                          FALTA CITA
                        </div>
                      )}
                      <div className="grid grid-cols-2 gap-2 mb-4">
                        <div className={`p-2 rounded-xl text-center border ${!c.fecha_cas ? 'bg-amber-50 border-amber-300' : 'bg-white border-slate-100'}`}>
                          <p className="text-[8px] font-black text-slate-400 uppercase">CAS</p>
                          <p className={`text-[10px] font-bold ${!c.fecha_cas ? 'text-amber-700' : 'text-slate-700'}`}>
                            {c.fecha_cas ? new Date(c.fecha_cas).toLocaleDateString('es-MX', { day: '2-digit', month: 'short' }) : '⚠️ Sin cita'}
                          </p>
                        </div>
                        <div className={`p-2 rounded-xl text-center border ${!c.fecha_consulado ? 'bg-amber-50 border-amber-300' : 'bg-white border-slate-100'}`}>
                          <p className="text-[8px] font-black text-slate-400 uppercase">Consulado</p>
                          <p className={`text-[10px] font-bold ${!c.fecha_consulado ? 'text-amber-700' : 'text-slate-700'}`}>
                            {c.fecha_consulado ? new Date(c.fecha_consulado).toLocaleDateString('es-MX', { day: '2-digit', month: 'short' }) : '⚠️ Sin cita'}
                          </p>
                        </div>
                      </div>
                      <div className="space-y-4">
                        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                          <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-2">Estatus</label>
                          <select name="estado_visa" defaultValue={c.estado_visa} className="w-full bg-slate-50 border-none p-3 rounded-xl font-black text-xs text-slate-800 outline-none cursor-pointer">
                            <option value="Proceso"> En Proceso</option>
                            <option value="Aprobado">✅ Aprobado</option>
                            <option value="Negado">❌ Negado</option>
                            <option value="Cancelado">🚫 Cancelado</option>
                          </select>
                        </div>
                      </div>
                    </div>
                    <div className="lg:col-span-8 p-8 flex flex-col justify-between gap-6">
                      <input type="hidden" name="cliente_id" value={c.id} />
                      <div className="space-y-6">
                        <input type="text" name="notas" placeholder="Notas adicionales..." defaultValue={c.notas} className="w-full bg-white border border-slate-100 px-4 py-3 rounded-xl text-xs font-black" />
                        <textarea name="observaciones" className="w-full h-36 border-2 border-slate-200 p-6 rounded-[2rem] text-sm font-bold text-slate-600 bg-slate-50/30" defaultValue={c.observaciones_seguimiento} />
                      </div>
                      <div className="flex justify-end">
                        <button type="submit" className="bg-slate-900 text-white px-10 py-5 rounded-2xl font-black text-xs uppercase hover:bg-indigo-600 transition-all">Actualizar</button>
                      </div>
                    </div>
                  </form>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}