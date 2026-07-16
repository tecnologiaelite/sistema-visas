<<<<<<< HEAD
// app/asesor/page.tsx
export const dynamic = 'force-dynamic';

import { createClient } from '@/utils/supabase/server';
import { getSession } from '@/utils/auth';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import ModalAltaAsesor from '@/components/ModalAltaAsesor';

interface AsesorPageProps {
  searchParams: Promise<{ q?: string }>;
}

export default async function AsesorPage({ searchParams }: AsesorPageProps) {
  const sParams = await searchParams;
  const searchTerm = sParams.q || '';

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
    .select(`
      id, 
      nombre, 
      telefono, 
      estado_visa, 
      fecha_cas, 
      fecha_consulado, 
      costo_total,
      total_pagado,
      notas, 
      observaciones_seguimiento,
      servicios_config(nombre)
    `)
    .eq('agente_id', session.id);

  if (searchTerm) {
    query = query.or(`nombre.ilike.%${searchTerm}%,telefono.ilike.%${searchTerm}%`);
  }

  const { data: clientes } = await query.order('fecha_registro', { ascending: false });

  // 3. Server Action: Crear Cliente
  async function crearCliente(formData: FormData) {
    'use server'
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
        tipo_servicio_id: formData.get('tipo_servicio_id') ? parseInt(formData.get('tipo_servicio_id') as string) : null,
        costo_total: costoTotal,
        total_pagado: 0,
        fecha_cas: formData.get('fecha_cas') as string || null,
        fecha_consulado: formData.get('fecha_consulado') as string || null,
        estado_visa: 'Proceso',
        notas: formData.get('notas') ? (formData.get('notas') as string).toUpperCase().trim() : '',
        agente_id: session.id,
      };

      const { error } = await supabase.from('clientes').insert([nuevoCliente]);
      
      if (error) {
        console.error("Error detallado de Supabase:", error);
        throw error;
      }

      revalidatePath('/asesor');
      return { success: true };
    } catch (err: any) {
      console.error("Error al recepcionar cliente desde panel asesor:", err);
      return { success: false, error: err.message || "Error interno del servidor" };
    }
  }

  // 4. Server Action: Actualizar desde las tarjetas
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

  return (
    <div className="p-4 md:p-8 bg-slate-50 min-h-screen pb-20">
      <div className="max-w-6xl mx-auto">
        
        {/* ENCABEZADO SUPERIOR */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10">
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

            <div className="w-full md:w-80 relative">
              <input 
                id="buscador-input"
                type="text"
                placeholder="Buscar por nombre o cel..."
                defaultValue={searchTerm}
                className="w-full border-2 border-slate-100 pl-11 pr-4 py-4 rounded-2xl shadow-sm focus:border-indigo-500 outline-none bg-white font-bold text-sm transition-all"
              />
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-slate-300 absolute left-4 top-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <script dangerouslySetInnerHTML={{ __html: `
                document.getElementById('buscador-input').addEventListener('input', function(e) {
                  const val = e.target.value;
                  const url = new URL(window.location.href);
                  if (val) { url.searchParams.set('q', val); } else { url.searchParams.delete('q'); }
                  window.history.replaceState({}, '', url);
                  const link = document.createElement('a');
                  link.href = url.pathname + url.search;
                  link.setAttribute('data-discover', 'true');
                  document.body.appendChild(link);
                  link.click();
                  link.remove();
                  e.target.focus();
                });
              `}} />
            </div>
          </div>
        </header>

        {/* LISTADO DE CLIENTES */}
        <div className="grid grid-cols-1 gap-6">
          {clientes?.length === 0 ? (
            <div className="bg-white p-20 text-center rounded-[3rem] border-4 border-dashed border-slate-100">
              <p className="text-slate-400 font-black uppercase tracking-widest text-sm">Sin registros encontrados</p>
              {searchTerm && <a href="/asesor" className="text-indigo-600 font-black text-xs uppercase underline mt-4 block">Limpiar búsqueda</a>}
            </div>
          ) : (
            clientes?.map((c) => {
              const costo = c.costo_total || 0;
              const pagado = c.total_pagado || 0;
              const saldoPendiente = costo - pagado;

              return (
                <div key={c.id} className="bg-white border-2 border-slate-50 rounded-[2.5rem] shadow-xl shadow-slate-200/40 overflow-hidden">
                  <form action={actualizarTramite} className="grid grid-cols-1 lg:grid-cols-12">
                    <div className="lg:col-span-4 p-8 bg-slate-50/50 border-r-2 border-slate-50">
                      <div className="flex justify-between items-start gap-2 mb-4">
                        <span className="text-[9px] font-black bg-indigo-600 text-white px-3 py-1 rounded-full uppercase tracking-widest">
                          {(c.servicios_config as any)?.nombre || 'VISA'}
                        </span>
                        <a href={`https://wa.me/${c.telefono}?text=Hola ${c.nombre}, le atiende su asesor ${session.nombre}.`} target="_blank" rel="noopener noreferrer" className="p-2 bg-emerald-50 text-emerald-600 rounded-xl hover:bg-emerald-600 hover:text-white transition-all shadow-sm">
                          <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.438 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981z"/></svg>
                        </a>
                      </div>
                      <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tighter mb-1 leading-tight italic">{c.nombre}</h2>
                      <p className="text-slate-400 font-bold text-sm mb-6">{c.telefono}</p>
                      
                      <div className="space-y-4">
                        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                          <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-2">Estatus</label>
                          <select name="estado_visa" defaultValue={c.estado_visa} className="w-full bg-slate-50 border-none p-3 rounded-xl font-black text-xs text-slate-800 outline-none cursor-pointer">
                            <option value="Proceso">⏳ En Proceso</option>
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
=======
// app/asesor/page.tsx
export const dynamic = 'force-dynamic';

import { createClient } from '@/utils/supabase/server';
import { getSession } from '@/utils/auth';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import ModalAltaAsesor from '@/components/ModalAltaAsesor';

interface AsesorPageProps {
  searchParams: Promise<{ q?: string }>;
}

export default async function AsesorPage({ searchParams }: AsesorPageProps) {
  const sParams = await searchParams;
  const searchTerm = sParams.q || '';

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
    .select(`
      id, 
      nombre, 
      telefono, 
      estado_visa, 
      fecha_cas, 
      fecha_consulado, 
      costo_total,
      total_pagado,
      notas, 
      observaciones_seguimiento,
      servicios_config(nombre)
    `)
    .eq('agente_id', session.id);

  if (searchTerm) {
    query = query.or(`nombre.ilike.%${searchTerm}%,telefono.ilike.%${searchTerm}%`);
  }

  const { data: clientes } = await query.order('fecha_registro', { ascending: false });

  // 3. Server Action: Crear Cliente
  async function crearCliente(formData: FormData) {
    'use server'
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
        tipo_servicio_id: formData.get('tipo_servicio_id') ? parseInt(formData.get('tipo_servicio_id') as string) : null,
        costo_total: costoTotal,
        total_pagado: 0,
        fecha_cas: formData.get('fecha_cas') as string || null,
        fecha_consulado: formData.get('fecha_consulado') as string || null,
        estado_visa: 'Proceso',
        notas: formData.get('notas') ? (formData.get('notas') as string).toUpperCase().trim() : '',
        agente_id: session.id,
      };

      const { error } = await supabase.from('clientes').insert([nuevoCliente]);
      
      if (error) {
        console.error("Error detallado de Supabase:", error);
        throw error;
      }

      revalidatePath('/asesor');
      return { success: true };
    } catch (err: any) {
      console.error("Error al recepcionar cliente desde panel asesor:", err);
      return { success: false, error: err.message || "Error interno del servidor" };
    }
  }

  // 4. Server Action: Actualizar desde las tarjetas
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

  return (
    <div className="p-4 md:p-8 bg-slate-50 min-h-screen pb-20">
      <div className="max-w-6xl mx-auto">
        
        {/* ENCABEZADO SUPERIOR */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10">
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

            <div className="w-full md:w-80 relative">
              <input 
                id="buscador-input"
                type="text"
                placeholder="Buscar por nombre o cel..."
                defaultValue={searchTerm}
                className="w-full border-2 border-slate-100 pl-11 pr-4 py-4 rounded-2xl shadow-sm focus:border-indigo-500 outline-none bg-white font-bold text-sm transition-all"
              />
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-slate-300 absolute left-4 top-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <script dangerouslySetInnerHTML={{ __html: `
                document.getElementById('buscador-input').addEventListener('input', function(e) {
                  const val = e.target.value;
                  const url = new URL(window.location.href);
                  if (val) { url.searchParams.set('q', val); } else { url.searchParams.delete('q'); }
                  window.history.replaceState({}, '', url);
                  const link = document.createElement('a');
                  link.href = url.pathname + url.search;
                  link.setAttribute('data-discover', 'true');
                  document.body.appendChild(link);
                  link.click();
                  link.remove();
                  e.target.focus();
                });
              `}} />
            </div>
          </div>
        </header>

        {/* LISTADO DE CLIENTES */}
        <div className="grid grid-cols-1 gap-6">
          {clientes?.length === 0 ? (
            <div className="bg-white p-20 text-center rounded-[3rem] border-4 border-dashed border-slate-100">
              <p className="text-slate-400 font-black uppercase tracking-widest text-sm">Sin registros encontrados</p>
              {searchTerm && <a href="/asesor" className="text-indigo-600 font-black text-xs uppercase underline mt-4 block">Limpiar búsqueda</a>}
            </div>
          ) : (
            clientes?.map((c) => {
              const costo = c.costo_total || 0;
              const pagado = c.total_pagado || 0;
              const saldoPendiente = costo - pagado;

              return (
                <div key={c.id} className="bg-white border-2 border-slate-50 rounded-[2.5rem] shadow-xl shadow-slate-200/40 overflow-hidden">
                  <form action={actualizarTramite} className="grid grid-cols-1 lg:grid-cols-12">
                    <div className="lg:col-span-4 p-8 bg-slate-50/50 border-r-2 border-slate-50">
                      <div className="flex justify-between items-start gap-2 mb-4">
                        <span className="text-[9px] font-black bg-indigo-600 text-white px-3 py-1 rounded-full uppercase tracking-widest">
                          {(c.servicios_config as any)?.nombre || 'VISA'}
                        </span>
                        <a href={`https://wa.me/${c.telefono}?text=Hola ${c.nombre}, le atiende su asesor ${session.nombre}.`} target="_blank" rel="noopener noreferrer" className="p-2 bg-emerald-50 text-emerald-600 rounded-xl hover:bg-emerald-600 hover:text-white transition-all shadow-sm">
                          <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.438 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981z"/></svg>
                        </a>
                      </div>
                      <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tighter mb-1 leading-tight italic">{c.nombre}</h2>
                      <p className="text-slate-400 font-bold text-sm mb-6">{c.telefono}</p>
                      
                      <div className="space-y-4">
                        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                          <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-2">Estatus</label>
                          <select name="estado_visa" defaultValue={c.estado_visa} className="w-full bg-slate-50 border-none p-3 rounded-xl font-black text-xs text-slate-800 outline-none cursor-pointer">
                            <option value="Proceso">⏳ En Proceso</option>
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
>>>>>>> 79ce42c89c32ad37feb3b7db779b4076635e78da
}