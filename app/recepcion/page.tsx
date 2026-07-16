<<<<<<< HEAD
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
  searchParams: Promise<{ q?: string; start?: string; end?: string }>;
}

export default async function RecepcionPage({ searchParams }: RecepcionPageProps) {
  const sParams = await searchParams;
  const searchTerm = sParams.q || '';
  const fechaInicio = sParams.start || '';
  const fechaFin = sParams.end || '';

  const session = await getSession();
  if (!session || (session.rol !== 'recepcion' && session.rol !== 'admin')) {
    redirect('/login');
  }

  const supabase = await createClient();

  // 1. Catálogos dinámicos
  const { data: dataServicios } = await supabase.from('servicios_config').select('id, nombre').order('nombre');
  const { data: dataAsesores } = await supabase.from('usuarios').select('id, nombre').eq('rol', 'asesor').order('nombre');

  const servicios = (dataServicios || []) as { id: number; nombre: string }[];
  const asesores = (dataAsesores || []) as { id: string; nombre: string }[];

  // 2. Consulta de la Tabla
  let query = supabase
    .from('clientes')
    .select(`id, nombre, telefono, correo, edad, sexo, tipo_servicio_id, agente_id, costo_total, total_pagado, fecha_registro, fecha_cas, fecha_consulado, notas, estado_visa, usuarios!clientes_agente_id_fkey(nombre), servicios_config(nombre)`);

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

  // 3. Server Action intermedia para pasar al componente de caja
  async function manejarAbonoForm(formData: FormData) {
    'use server'
    const clienteId = formData.get('cliente_id') as string;
    const monto = parseFloat(formData.get('monto') as string) || 0;
    if (clienteId && monto > 0) {
      await registrarAbono(clienteId, monto);
    }
  }

  // 4. Server Action intermedia para ELIMINAR cliente
  async function manejarEliminarForm(formData: FormData) {
    'use server'
    const clienteId = formData.get('cliente_id') as string;
    if (clienteId) {
      await eliminarCliente(clienteId);
    }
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

      {/* FILTROS DE BÚSQUEDA MEDIANTE GET FORM */}
      <form method="GET" className="grid grid-cols-1 md:grid-cols-12 gap-4 bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm items-end">
        <div className="md:col-span-5 flex flex-col gap-1.5">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Buscar Expediente</label>
          <input 
            name="q"
            type="text" 
            placeholder="Buscar por nombre o celular y presiona Enter..." 
            defaultValue={searchTerm}
            className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
          />
        </div>

        <div className="md:col-span-3 flex flex-col gap-1.5">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Fecha Inicio</label>
          <input name="start" type="date" defaultValue={fechaInicio} className="w-full text-xs font-bold p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-slate-900 focus:bg-white transition-all" />
        </div>

        <div className="md:col-span-3 flex flex-col gap-1.5">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Fecha Fin</label>
          <input name="end" type="date" defaultValue={fechaFin} className="w-full text-xs font-bold p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-slate-900 focus:bg-white transition-all" />
        </div>

        <div className="md:col-span-1">
          <button type="submit" className="w-full bg-slate-900 text-white p-3.5 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-indigo-600 transition shadow">
            Filtrar
          </button>
        </div>
      </form>

      {/* TABLA PRINCIPAL */}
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
              {clientes && clientes.length > 0 ? (
                clientes.map((item) => {
                  const c = item as any;
                  const costo = c.costo_total || 0;
                  const pagado = c.total_pagado || 0;
                  const saldoRestante = costo - pagado;
                  const esCompleto = saldoRestante <= 0;

                  const nombreAsesor = Array.isArray(c.usuarios) ? c.usuarios[0]?.nombre : c.usuarios?.nombre;
                  const nombreServicio = Array.isArray(c.servicios_config) ? c.servicios_config[0]?.nombre : c.servicios_config?.nombre;

                  return (
                    <tr key={c.id} className="hover:bg-slate-50/50 transition-colors">
                      {/* CLIENTE */}
                      <td className="px-6 py-5">
                        <div className="flex flex-col">
                          <div className="flex items-center gap-2">
                            <span className="font-black text-slate-800 uppercase text-xs tracking-tight">{c.nombre}</span>
                            {/* Botón de Editar - PASANDO TODAS LAS PROPS */}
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

                      {/* SERVICIO */}
                      <td className="px-6 py-5">
                        <div className="flex flex-col">
                          <span className="font-bold text-slate-700 text-xs uppercase">{nombreServicio || 'VISA'}</span>
                          <span className="text-[10px] text-indigo-500 font-bold">Asesor: {nombreAsesor || 'Sin Asignar'}</span>
                        </div>
                      </td>

                      {/* ESTADO PAGO */}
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

                      {/* MONTOS */}
                      <td className="px-6 py-5 text-right font-bold text-xs text-slate-600">
                        <div className="flex flex-col justify-end">
                          <div>Total: <span className="text-slate-900 font-black">${costo.toLocaleString()}</span></div>
                          <div className="text-[10px] text-slate-400 font-medium">Pagado: ${pagado.toLocaleString()}</div>
                          <div className={`text-[10px] font-black ${esCompleto ? 'text-emerald-600' : 'text-rose-600'}`}>
                            {esCompleto ? 'Restan: $0' : `Restan: $${saldoRestante.toLocaleString()}`}
                          </div>
                        </div>
                      </td>

                      {/* ACCIONES DE CAJA CLIENTE */}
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

                          {/* BOTÓN ELIMINAR - Ahora usa el Client Component */}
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
                    No se encontraron expedientes.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
=======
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
  searchParams: Promise<{ q?: string; start?: string; end?: string }>;
}

export default async function RecepcionPage({ searchParams }: RecepcionPageProps) {
  const sParams = await searchParams;
  const searchTerm = sParams.q || '';
  const fechaInicio = sParams.start || '';
  const fechaFin = sParams.end || '';

  const session = await getSession();
  if (!session || (session.rol !== 'recepcion' && session.rol !== 'admin')) {
    redirect('/login');
  }

  const supabase = await createClient();

  // 1. Catálogos dinámicos
  const { data: dataServicios } = await supabase.from('servicios_config').select('id, nombre').order('nombre');
  const { data: dataAsesores } = await supabase.from('usuarios').select('id, nombre').eq('rol', 'asesor').order('nombre');

  const servicios = (dataServicios || []) as { id: number; nombre: string }[];
  const asesores = (dataAsesores || []) as { id: string; nombre: string }[];

  // 2. Consulta de la Tabla
  let query = supabase
    .from('clientes')
    .select(`id, nombre, telefono, correo, edad, sexo, tipo_servicio_id, agente_id, costo_total, total_pagado, fecha_registro, fecha_cas, fecha_consulado, notas, estado_visa, usuarios!clientes_agente_id_fkey(nombre), servicios_config(nombre)`);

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

  // 3. Server Action intermedia para pasar al componente de caja
  async function manejarAbonoForm(formData: FormData) {
    'use server'
    const clienteId = formData.get('cliente_id') as string;
    const monto = parseFloat(formData.get('monto') as string) || 0;
    if (clienteId && monto > 0) {
      await registrarAbono(clienteId, monto);
    }
  }

  // 4. Server Action intermedia para ELIMINAR cliente
  async function manejarEliminarForm(formData: FormData) {
    'use server'
    const clienteId = formData.get('cliente_id') as string;
    if (clienteId) {
      await eliminarCliente(clienteId);
    }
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

      {/* FILTROS DE BÚSQUEDA MEDIANTE GET FORM */}
      <form method="GET" className="grid grid-cols-1 md:grid-cols-12 gap-4 bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm items-end">
        <div className="md:col-span-5 flex flex-col gap-1.5">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Buscar Expediente</label>
          <input 
            name="q"
            type="text" 
            placeholder="Buscar por nombre o celular y presiona Enter..." 
            defaultValue={searchTerm}
            className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
          />
        </div>

        <div className="md:col-span-3 flex flex-col gap-1.5">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Fecha Inicio</label>
          <input name="start" type="date" defaultValue={fechaInicio} className="w-full text-xs font-bold p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-slate-900 focus:bg-white transition-all" />
        </div>

        <div className="md:col-span-3 flex flex-col gap-1.5">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Fecha Fin</label>
          <input name="end" type="date" defaultValue={fechaFin} className="w-full text-xs font-bold p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-slate-900 focus:bg-white transition-all" />
        </div>

        <div className="md:col-span-1">
          <button type="submit" className="w-full bg-slate-900 text-white p-3.5 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-indigo-600 transition shadow">
            Filtrar
          </button>
        </div>
      </form>

      {/* TABLA PRINCIPAL */}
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
              {clientes && clientes.length > 0 ? (
                clientes.map((item) => {
                  const c = item as any;
                  const costo = c.costo_total || 0;
                  const pagado = c.total_pagado || 0;
                  const saldoRestante = costo - pagado;
                  const esCompleto = saldoRestante <= 0;

                  const nombreAsesor = Array.isArray(c.usuarios) ? c.usuarios[0]?.nombre : c.usuarios?.nombre;
                  const nombreServicio = Array.isArray(c.servicios_config) ? c.servicios_config[0]?.nombre : c.servicios_config?.nombre;

                  return (
                    <tr key={c.id} className="hover:bg-slate-50/50 transition-colors">
                      {/* CLIENTE */}
                      <td className="px-6 py-5">
                        <div className="flex flex-col">
                          <div className="flex items-center gap-2">
                            <span className="font-black text-slate-800 uppercase text-xs tracking-tight">{c.nombre}</span>
                            {/* Botón de Editar - PASANDO TODAS LAS PROPS */}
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

                      {/* SERVICIO */}
                      <td className="px-6 py-5">
                        <div className="flex flex-col">
                          <span className="font-bold text-slate-700 text-xs uppercase">{nombreServicio || 'VISA'}</span>
                          <span className="text-[10px] text-indigo-500 font-bold">Asesor: {nombreAsesor || 'Sin Asignar'}</span>
                        </div>
                      </td>

                      {/* ESTADO PAGO */}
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

                      {/* MONTOS */}
                      <td className="px-6 py-5 text-right font-bold text-xs text-slate-600">
                        <div className="flex flex-col justify-end">
                          <div>Total: <span className="text-slate-900 font-black">${costo.toLocaleString()}</span></div>
                          <div className="text-[10px] text-slate-400 font-medium">Pagado: ${pagado.toLocaleString()}</div>
                          <div className={`text-[10px] font-black ${esCompleto ? 'text-emerald-600' : 'text-rose-600'}`}>
                            {esCompleto ? 'Restan: $0' : `Restan: $${saldoRestante.toLocaleString()}`}
                          </div>
                        </div>
                      </td>

                      {/* ACCIONES DE CAJA CLIENTE */}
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

                          {/* BOTÓN ELIMINAR - Ahora usa el Client Component */}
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
                    No se encontraron expedientes.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
>>>>>>> 79ce42c89c32ad37feb3b7db779b4076635e78da
}