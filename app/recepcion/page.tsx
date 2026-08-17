// app/recepcion/page.tsx
import { createClient } from '@/utils/supabase/server';
import { getSession } from '@/utils/auth';
import { redirect } from 'next/navigation';
import { registrarCliente, registrarAbono, eliminarCliente } from '@/app/recepcion/actions';
import ModalAltaRecepcion from '@/components/ModalAltaRecepcion';
import ModalAltaCliente from '@/components/ModalAltaCliente';
import AccionesCaja from '@/components/AccionesCaja';
import BotonEliminarCliente from '@/components/BotonEliminarCliente';

interface RecepcionPageProps {
  searchParams: Promise<{ q?: string; start?: string; end?: string; falta_cita?: string }>;
}

function tieneFaltaDeCita(c: any): boolean {
  // Si marcó "No aplica" en ambas, no cuenta como falta de cita
  if ((c.no_aplica_cas || false) && (c.no_aplica_consulado || false)) return false;
  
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

export default async function RecepcionPage({ searchParams }: RecepcionPageProps) {
  const sParams = await searchParams;
  const searchTerm = sParams.q || '';
  const fechaInicio = sParams.start || '';
  const fechaFin = sParams.end || '';
  const filtroFaltaCita = sParams.falta_cita === 'true';

  const session = await getSession();
  if (!session || (session.rol !== 'recepcion' && session.rol !== 'admin')) {
    redirect('/login');
  }

  const supabase = await createClient();

  const { data: dataServicios } = await supabase.from('servicios_config').select('id, nombre').order('nombre');
  const { data: dataAsesores } = await supabase.from('usuarios').select('id, nombre').eq('rol', 'asesor').order('nombre');
  const servicios = (dataServicios || []) as { id: number; nombre: string }[];
  const asesores = (dataAsesores || []) as { id: string; nombre: string }[];

  let query = supabase
    .from('clientes')
    .select(`id, nombre, telefono, correo, edad, sexo, agente_id, costo_total, total_pagado, fecha_registro, fecha_cas, fecha_consulado, no_aplica_cas, no_aplica_consulado, notas, estado_visa, usuarios!clientes_agente_id_fkey(nombre), servicios_config(nombre), cliente_servicios(servicio_id, fecha_cas, fecha_consulado, no_aplica_cas, no_aplica_consulado, servicios_config(id, nombre))`);

  if (searchTerm) {
    query = query.or(`nombre.ilike.%${searchTerm}%,telefono.ilike.%${searchTerm}%`);
  }
  if (fechaInicio) {
    query = query.gte('fecha_registro', `${fechaInicio}T00:00:00`);
  }
  if (fechaFin) {
    query = query.lte('fecha_registro', `${fechaFin}T23:59:59`);
  }

  const { data: clientes } = await query.order('fecha_registro', { ascending: false });

  const clientesFiltrados = filtroFaltaCita 
    ? (clientes || []).filter(c => tieneFaltaDeCita(c))
    : (clientes || []);

  // NUEVO: Detectar si hay filtros activos
  const hayFiltrosActivos = searchTerm !== '' || fechaInicio !== '' || fechaFin !== '' || filtroFaltaCita;

  async function manejarAbonoForm(formData: FormData) {
    'use server'
    const clienteId = formData.get('cliente_id') as string;
    const monto = parseFloat(formData.get('monto') as string) || 0;
    if (clienteId && monto > 0) {
      await registrarAbono(clienteId, monto);
    }
  }

  async function manejarEliminarForm(formData: FormData) {
    'use server'
    const clienteId = formData.get('cliente_id') as string;
    if (clienteId) {
      await eliminarCliente(clienteId);
    }
  }

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6 pb-20">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tighter uppercase italic">Módulo de Recepción</h1>
          <p className="text-slate-400 font-bold text-xs uppercase tracking-widest mt-1">Control y Registro de Expedientes</p>
        </div>
        <ModalAltaRecepcion 
          servicios={servicios} 
          asesores={asesores} 
          action={registrarCliente} 
        />
      </header>

      {/* FORMULARIO DE FILTROS */}
      <form method="GET" className="grid grid-cols-1 md:grid-cols-12 gap-4 bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm items-end">
        <div className="md:col-span-4 flex flex-col gap-1.5">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Buscar Expediente</label>
          <input 
            name="q"
            type="text" 
            placeholder="Buscar por nombre o celular..." 
            defaultValue={searchTerm}
            className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
          />
        </div>
        <div className="md:col-span-2 flex flex-col gap-1.5">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Fecha Inicio</label>
          <input 
            name="start" 
            type="date" 
            defaultValue={fechaInicio} 
            className="w-full text-xs font-bold p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-slate-900 focus:bg-white transition-all" 
          />
        </div>
        <div className="md:col-span-2 flex flex-col gap-1.5">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Fecha Fin</label>
          <input 
            name="end" 
            type="date" 
            defaultValue={fechaFin} 
            className="w-full text-xs font-bold p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-slate-900 focus:bg-white transition-all" 
          />
        </div>
        <div className="md:col-span-2 flex flex-col gap-1.5">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Filtros</label>
          <label className="flex items-center gap-2 p-3 bg-amber-50 border-2 border-amber-200 rounded-xl cursor-pointer hover:bg-amber-100 transition">
            <input 
              type="checkbox" 
              name="falta_cita"
              defaultChecked={filtroFaltaCita}
              value="true"
              className="w-4 h-4 text-amber-600 rounded focus:ring-amber-500"
            />
            <span className="text-xs font-black text-amber-800 uppercase">Falta Cita</span>
          </label>
        </div>
        <div className="md:col-span-1 flex flex-col gap-2">
          <button type="submit" className="w-full bg-slate-900 text-white p-3.5 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-indigo-600 transition shadow">
            Filtrar
          </button>
          {/* NUEVO: Botón para limpiar todos los filtros */}
          {hayFiltrosActivos && (
            <a 
              href="/recepcion"
              className="w-full bg-rose-600 text-white p-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-rose-700 transition shadow text-center flex items-center justify-center gap-1"
              title="Limpiar todos los filtros"
            >
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
              </svg>
              Limpiar
            </a>
          )}
        </div>
      </form>

      {/* NUEVO: Barra de filtros activos con botón grande de limpiar */}
      {hayFiltrosActivos && (
        <div className="bg-slate-50 border-2 border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <svg className="h-5 w-5 text-slate-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
            </svg>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-black text-slate-700 uppercase">Filtros activos</p>
              <p className="text-[10px] font-bold text-slate-500 mt-0.5 truncate">
                {searchTerm && `Búsqueda: "${searchTerm}" `}
                {fechaInicio && `Desde: ${fechaInicio} `}
                {fechaFin && `Hasta: ${fechaFin} `}
                {filtroFaltaCita && '⚠️ Falta cita '}
              </p>
            </div>
          </div>
          <a
            href="/recepcion"
            className="bg-slate-900 text-white px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-700 transition flex items-center gap-2 flex-shrink-0"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
            Limpiar todos los filtros
          </a>
        </div>
      )}

      {/* INDICADOR DE FILTRO ACTIVO (falta cita) */}
      {filtroFaltaCita && (
        <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <svg className="h-5 w-5 text-amber-600" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <div>
              <p className="text-sm font-black text-amber-900 uppercase">Mostrando solo expedientes con falta de cita</p>
              <p className="text-[10px] font-bold text-amber-700 mt-0.5">{clientesFiltrados?.length || 0} expediente(s) encontrado(s)</p>
            </div>
          </div>
          <a href="/recepcion" className="bg-amber-600 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-amber-700 transition">
            Quitar filtro
          </a>
        </div>
      )}

      <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left table-fixed min-w-[950px]">
            <thead className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b">
              <tr>
                <th className="px-6 py-5 w-[25%]">Cliente</th>
                <th className="px-6 py-5 w-[20%]">Servicio / Asesor</th>
                <th className="px-6 py-5 text-center w-[15%]">Estado Pago</th>
                <th className="px-6 py-5 text-right w-[15%]">Montos ($)</th>
                <th className="px-6 py-5 text-center w-[25%]">Acciones de Caja</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {clientesFiltrados && clientesFiltrados.length > 0 ? (
                clientesFiltrados.map((item) => {
                  const c = item as any;
                  const costo = c.costo_total || 0;
                  const pagado = c.total_pagado || 0;
                  const saldoRestante = costo - pagado;
                  const esCompleto = saldoRestante <= 0;
                  const nombreAsesor = Array.isArray(c.usuarios) ? c.usuarios[0]?.nombre : c.usuarios?.nombre;
                  const nombreServicio = Array.isArray(c.servicios_config) ? c.servicios_config[0]?.nombre : c.servicios_config?.nombre;
                  const faltaCita = tieneFaltaDeCita(c);
                  
                  const serviciosDelCliente = c.cliente_servicios || [];
                  const primeraVisa = serviciosDelCliente.find((s: any) => {
                    const nombre = s.servicios_config?.nombre?.toLowerCase() || '';
                    return nombre.includes('primera vez') || nombre.includes('visa americana');
                  });
                  const renovacion = serviciosDelCliente.find((s: any) => {
                    const nombre = s.servicios_config?.nombre?.toLowerCase() || '';
                    return nombre.includes('renovación') || nombre.includes('renovacion');
                  });
                  
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-5">
                        <div className="flex flex-col">
                          <div className="flex items-center gap-2">
                            <span className="font-black text-slate-800 uppercase text-xs tracking-tight">{c.nombre}</span>
                            <ModalAltaCliente 
                              cliente={c} 
                              servicios={servicios} 
                              asesores={asesores}
                              action={registrarCliente} 
                            />
                          </div>
                          <span className="text-[10px] text-slate-400 font-bold mt-0.5">{c.telefono || 'Sin teléfono'}</span>
                        </div>
                      </td>

                      <td className="px-6 py-5">
                        <div className="flex flex-col gap-1">
                          <span className="font-bold text-slate-700 text-xs uppercase">{nombreServicio || 'VISA'}</span>
                          <span className="text-[10px] text-indigo-500 font-bold">Asesor: {nombreAsesor || 'Sin Asignar'}</span>
                          
                          {faltaCita && (
                            <div className="flex items-center gap-1 mt-1">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-100 text-amber-800 text-[9px] font-black uppercase tracking-wider rounded-full border border-amber-300 animate-pulse">
                                <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                </svg>
                                FALTA CITA
                              </span>
                              {primeraVisa && !primeraVisa.fecha_cas && (
                                <span className="text-[8px] text-amber-600 font-bold">CAS</span>
                              )}
                              {renovacion && !renovacion.fecha_consulado && (
                                <span className="text-[8px] text-amber-600 font-bold">CONSULADO</span>
                              )}
                            </div>
                          )}
                        </div>
                      </td>

                      <td className="px-6 py-5 text-center">
                        {esCompleto ? (
                          <span className="inline-block px-3 py-1 bg-emerald-50 text-emerald-700 font-black text-[9px] uppercase tracking-wider rounded-full border border-emerald-200">
                            PAGADO COMPLETO
                          </span>
                        ) : (
                          <span className="inline-block px-3 py-1 bg-rose-50 text-rose-700 font-black text-[9px] uppercase tracking-wider rounded-full border border-rose-200">
                            PAGO PENDIENTE
                          </span>
                        )}
                      </td>

                      <td className="px-6 py-5 text-right font-bold text-xs text-slate-600">
                        <div className="flex flex-col justify-end">
                          <div>Total: <span className="text-slate-900 font-black">${costo.toLocaleString()}</span></div>
                          <div className="text-[10px] text-slate-400 font-medium">Pagado: ${pagado.toLocaleString()}</div>
                          <div className={`text-[10px] font-black ${esCompleto ? 'text-emerald-600' : 'text-rose-600'}`}>
                            {esCompleto ? 'Restan: $0' : `Restan: $${saldoRestante.toLocaleString()}`}
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-5 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <AccionesCaja 
                            clienteId={c.id}
                            clienteNombre={c.nombre}
                            telefono={c.telefono}
                            saldoRestante={saldoRestante}
                            esCompleto={esCompleto}
                            manejarAbonoAction={manejarAbonoForm}
                          />
                          <BotonEliminarCliente 
                            clienteId={c.id}
                            clienteNombre={c.nombre}
                            action={manejarEliminarForm}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-slate-400 font-bold text-xs uppercase tracking-widest">
                    {filtroFaltaCita ? 'No hay expedientes con falta de cita' : 'No se encontraron expedientes.'}
                    {hayFiltrosActivos && (
                      <a href="/recepcion" className="text-indigo-600 font-black text-xs uppercase underline mt-4 block">
                        Limpiar filtros y ver todos
                      </a>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}