// app/recepcion/page.tsx
import { createClient } from '@/utils/supabase/server';
import { getSession } from '@/utils/auth';
import { redirect } from 'next/navigation';
import { registrarCliente, eliminarCliente } from '@/app/recepcion/actions';
import ModalAltaRecepcion from '@/components/ModalAltaRecepcion';
import ModalAltaCliente from '@/components/ModalAltaCliente';
import AccionesCaja from '@/components/AccionesCaja';
import BotonEliminarCliente from '@/components/BotonEliminarCliente';
import AutorizacionesRecepcion from '@/components/AutorizacionesRecepcion';
import HistorialRecibosCliente from '@/components/HistorialRecibosCliente';
import { getReceptionMovementRequests } from '@/utils/movement-authorizations';
import { createAdminClient } from '@/utils/supabase/admin';

interface RecepcionPageProps {
  searchParams: Promise<{ q?: string; start?: string; end?: string; falta_cita?: string }>;
}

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
      return serviciosConVisa.some((s: any) => !s.fecha_cas || !s.fecha_consulado);
    }
  }
  
  // Fallback: verificar en el cliente mismo (estructura antigua)
  const nombreServicio = (c.servicios_config?.nombre || '').toLowerCase();
  const esVisa = nombreServicio.includes('visa') ||
                 nombreServicio.includes('primera vez') ||
                 nombreServicio.includes('renovación') ||
                 nombreServicio.includes('renovacion') ||
                 nombreServicio === '';
  
  return esVisa && (!c.fecha_cas || !c.fecha_consulado);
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
  const solicitudesAutorizacion = await getReceptionMovementRequests();

  const supabase = await createClient();

  // 1. Catálogos dinámicos
  const { data: dataServicios } = await supabase.from('servicios_config').select('id, nombre').order('nombre');
  const { data: dataAsesores } = await supabase.from('usuarios').select('id, nombre').eq('rol', 'asesor').order('nombre');
  const servicios = (dataServicios || []) as { id: number; nombre: string }[];
  const asesores = (dataAsesores || []) as { id: string; nombre: string }[];

  // 2. Consulta de la Tabla
  let query = supabase
    .from('clientes')
    .select(`id, nombre, telefono, correo, edad, sexo, agente_id, costo_total, total_pagado, fecha_registro, fecha_cas, fecha_consulado, notas, estado_visa, usuarios!clientes_agente_id_fkey(nombre), servicios_config(nombre), cliente_servicios(servicio_id, fecha_cas, fecha_consulado, servicios_config(id, nombre))`);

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
  const clienteIds = (clientes || []).map((cliente) => cliente.id);
  const recibosPorCliente = new Map<string, ReciboCliente[]>();

  if (clienteIds.length > 0) {
    const supabaseAdmin = createAdminClient();
    const movimientos: {
      id: string;
      clienteId: string;
      monto: number;
      metodoPago: string | null;
      folio: string;
      fecha: string;
    }[] = [];
    const tamanoLoteClientes = 50;
    const tamanoPaginaMovimientos = 500;

    for (let inicioLote = 0; inicioLote < clienteIds.length; inicioLote += tamanoLoteClientes) {
      const idsLote = clienteIds.slice(inicioLote, inicioLote + tamanoLoteClientes);
      let desde = 0;
      let hayMasAbonos = true;

      while (hayMasAbonos) {
        const { data: abonos, error } = await supabaseAdmin
          .from('abonos')
          .select('id, cliente_id, monto, metodo_pago, folio, created_at')
          .in('cliente_id', idsLote)
          .order('created_at', { ascending: true })
          .range(desde, desde + tamanoPaginaMovimientos - 1);

        if (error) {
          console.error('Error al cargar el historial de recibos de recepción:', {
            message: error.message,
            code: error.code,
            details: error.details,
            hint: error.hint,
          });
          throw new Error('No se pudo cargar el historial de recibos de pago.');
        }

        for (const abono of abonos || []) {
          movimientos.push({
            id: String(abono.id),
            clienteId: abono.cliente_id,
            monto: Number(abono.monto) || 0,
            metodoPago: abono.metodo_pago,
            folio: abono.folio || String(abono.id),
            fecha: abono.created_at,
          });
        }

        hayMasAbonos = (abonos?.length || 0) === tamanoPaginaMovimientos;
        desde += tamanoPaginaMovimientos;
      }

      desde = 0;
      let hayMasPagos = true;

      while (hayMasPagos) {
        const { data: pagos, error } = await supabaseAdmin
          .from('pagos')
          .select('id, cliente_id, monto, metodo_pago, fecha_pago')
          .in('cliente_id', idsLote)
          .order('fecha_pago', { ascending: true })
          .range(desde, desde + tamanoPaginaMovimientos - 1);

        if (error) {
          console.error('Error al cargar los pagos de recepción:', {
            message: error.message,
            code: error.code,
            details: error.details,
            hint: error.hint,
          });
          throw new Error('No se pudo cargar el historial de pagos.');
        }

        for (const pago of pagos || []) {
          movimientos.push({
            id: String(pago.id),
            clienteId: pago.cliente_id,
            monto: Number(pago.monto) || 0,
            metodoPago: pago.metodo_pago,
            folio: `PG-${String(pago.id).slice(-8).toUpperCase()}`,
            fecha: pago.fecha_pago,
          });
        }

        hayMasPagos = (pagos?.length || 0) === tamanoPaginaMovimientos;
        desde += tamanoPaginaMovimientos;
      }
    }

    movimientos.sort((a, b) => {
      const diferenciaFecha = new Date(a.fecha).getTime() - new Date(b.fecha).getTime();
      return diferenciaFecha || a.id.localeCompare(b.id);
    });

    const clientesPorId = new Map((clientes || []).map((cliente) => [cliente.id, cliente]));

    for (const movimiento of movimientos) {
      const cliente = clientesPorId.get(movimiento.clienteId);
      if (!cliente) continue;

      const recibos = recibosPorCliente.get(movimiento.clienteId) || [];
      const costoTotal = Number(cliente.costo_total) || 0;
      const montoAbonado = Number(movimiento.monto) || 0;
      const totalAbonadoAnterior = recibos.reduce((total, recibo) => total + recibo.montoAbonado, 0);
      const saldoAnterior = costoTotal - totalAbonadoAnterior;

      recibos.push({
        folio: movimiento.folio,
        fecha: movimiento.fecha,
        cliente: { nombre: cliente.nombre, telefono: cliente.telefono },
        costoTotal,
        saldoAnterior,
        montoAbonado,
        nuevoSaldo: saldoAnterior - montoAbonado,
        metodoPago: movimiento.metodoPago || 'Efectivo',
      });
      recibosPorCliente.set(movimiento.clienteId, recibos);
    }
  }

  // 3. Filtrar clientes si el filtro de falta de cita está activo
  const clientesFiltrados = filtroFaltaCita 
    ? clientes?.filter(c => tieneFaltaDeCita(c))
    : clientes;

  // Server Action intermedia para solicitar autorización de eliminación.
  async function manejarEliminarForm(formData: FormData) {
    'use server'
    const clienteId = String(formData.get('cliente_id') || '').trim();
    if (!clienteId) return { success: false, error: 'Selecciona un cliente válido.' };
    return await eliminarCliente(clienteId);
  }

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6 pb-20">
      {/* HEADER */}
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

      <AutorizacionesRecepcion solicitudes={solicitudesAutorizacion} />

      {/* FILTROS DE BÚSQUEDA - FORMULARIO */}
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
        <div className="md:col-span-3 flex flex-col gap-1.5">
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
        <div className="md:col-span-1">
          <button type="submit" className="w-full bg-slate-900 text-white p-3.5 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-indigo-600 transition shadow">
            Filtrar
          </button>
        </div>
      </form>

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
                  
                  // ✅ CORRECCIÓN: Obtener el nombre del servicio correctamente
                  let nombreServicio = '';
                  if (c.cliente_servicios && c.cliente_servicios.length > 0) {
                    // Nueva estructura: obtener desde cliente_servicios
                    nombreServicio = c.cliente_servicios[0]?.servicios_config?.nombre || '';
                  } 
                  if (!nombreServicio && c.servicios_config) {
                    // Estructura antigua: fallback a servicios_config directo
                    nombreServicio = Array.isArray(c.servicios_config) 
                      ? c.servicios_config[0]?.nombre 
                      : c.servicios_config.nombre;
                  }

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
                          {/* ✅ Ahora muestra el servicio real o "Sin servicio" en lugar de siempre "VISA" */}
                          <span className="font-bold text-slate-700 text-xs uppercase">{nombreServicio || 'Sin servicio'}</span>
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
                          />
                          <HistorialRecibosCliente
                            clienteNombre={c.nombre}
                            recibos={recibosPorCliente.get(c.id) || []}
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