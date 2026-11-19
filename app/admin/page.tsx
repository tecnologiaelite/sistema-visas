// app/admin/page.tsx
'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import * as XLSX from 'xlsx'
import Link from 'next/link'
import ContadorAutorizaciones from '@/components/ContadorAutorizaciones'

// --- INTERFACES ---
interface Cliente {
  id: string;
  nombre: string;
  telefono: string;
  tipo_servicio_id: number | null;
  costo_total: number;
  total_pagado: number;
  saldo_pendiente: number;
  fecha_registro: string;
  estado_visa?: string;
  fecha_cas?: string;
  fecha_consulado?: string;
  notas?: string;
  observaciones_seguimiento?: string;
  servicios_config?: { nombre: string } | null;
  cliente_servicios?: {
    servicio_id: number;
    servicios_config?: { id: number; nombre: string } | null;
  }[] | null;
  usuarios?: { nombre: string } | null;
}

interface Servicio {
  id: number;
  nombre: string;
  precio_base: number;
}

interface EstructuraStats {
  name: string;
  trámites: number;
  recaudado: number;
}

interface TipoGasto {
  id: string;
  nombre: string;
}

interface Gasto {
  id: string;
  tipo_gasto_id: string | null;
  cantidad: number;
  fecha_pago: string;
  descripcion: string | null;
  created_at: string;
  tipo_nombre?: string;
}

// ✅ CORRECCIÓN: Interfaz Abono actualizada para incluir la relación clientes
interface Abono {
  id: string;
  cliente_id: string;
  monto: number;
  metodo_pago: string;
  folio: string;
  created_at: string;
  clientes?: {
    nombre: string;
    telefono: string;
    servicios_config?: { nombre: string } | null
  } | null;
}

export default function AdminDashboard() {
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [stats, setStats] = useState<EstructuraStats[]>([])
  const [totals, setTotals] = useState({
    clientes: 0,
    recaudado: 0,
    pendiente: 0,
    faltaCita: 0,
    deudores: 0,
    montoDeudores: 0,
    totalGastos: 0
  })

  const [mounted, setMounted] = useState(false)
  const [clienteExpandido, setClienteExpandido] = useState<string | null>(null)

  const [servicios, setServicios] = useState<Servicio[]>([])
  const [isServiciosModalOpen, setIsServiciosModalOpen] = useState(false)
  const [nuevoServicio, setNuevoServicio] = useState({ nombre: '', precio_base: '' })

  const [fechaInicio, setFechaInicio] = useState('')
  const [fechaFin, setFechaFin] = useState('')
  const [busqueda, setBusqueda] = useState('')

  const [mostrarSoloPendientes, setMostrarSoloPendientes] = useState(false)
  const [mostrarSoloFaltaCita, setMostrarSoloFaltaCita] = useState(false)
  const [mostrarSoloConPago, setMostrarSoloConPago] = useState(false)

  const [asesorFiltro, setAsesorFiltro] = useState<string | null>(null)
  const [servicioFiltro, setServicioFiltro] = useState<number | null>(null)
  const [mostrarSoloDeudores, setMostrarSoloDeudores] = useState(false)

  // Estados para módulo de gastos
  const [vistaActual, setVistaActual] = useState<'dashboard' | 'gastos'>('dashboard')
  const [tiposGasto, setTiposGasto] = useState<TipoGasto[]>([])
  const [gastos, setGastos] = useState<Gasto[]>([])
  const [filtroMesGastos, setFiltroMesGastos] = useState('')
  const [filtroTipoGasto, setFiltroTipoGasto] = useState<string>('')
  const [nuevoTipoGasto, setNuevoTipoGasto] = useState('')
  const [formGasto, setFormGasto] = useState({
    tipo_gasto_id: '',
    cantidad: '',
    fecha_pago: '',
    descripcion: ''
  })
  const [isTiposModalOpen, setIsTiposModalOpen] = useState(false)
  const [isGastoModalOpen, setIsGastoModalOpen] = useState(false)
  const [isEditGastoModalOpen, setIsEditGastoModalOpen] = useState(false)
  const [gastoEditando, setGastoEditando] = useState<Gasto | null>(null)
  const [formEditGasto, setFormEditGasto] = useState({
    tipo_gasto_id: '',
    cantidad: '',
    fecha_pago: '',
    descripcion: ''
  })

  // Estados para historial de abonos (por cliente)
  const [isAbonosModalOpen, setIsAbonosModalOpen] = useState(false)
  const [abonosCliente, setAbonosCliente] = useState<Abono[]>([])
  const [clienteAbonos, setClienteAbonos] = useState<Cliente | null>(null)

  // NUEVO: Estados para ABONOS RECIENTES (Tarjeta KPI)
  const [isAbonosRecientesOpen, setIsAbonosRecientesOpen] = useState(false)
  const [abonosRecientes, setAbonosRecientes] = useState<Abono[]>([])
  const [totalAbonosHoy, setTotalAbonosHoy] = useState(0)
  const [cantidadAbonosHoy, setCantidadAbonosHoy] = useState(0)

  const supabase = createClient()

  // Detectar si hay filtro de fechas activo
  const hayFiltroFechas = fechaInicio !== '' || fechaFin !== ''

  useEffect(() => {
    setMounted(true)
    fetchData()
    fetchServicios()
    if (vistaActual === 'gastos') {
      cargarGastos()
    }
  }, [fechaInicio, fechaFin, vistaActual, filtroMesGastos, filtroTipoGasto])

  async function fetchData() {
    let allData: any[] = []
    let page = 0
    const pageSize = 1000
    let hasMore = true

    while (hasMore) {
      let query = supabase
        .from('clientes')
        .select(`id, nombre, telefono, tipo_servicio_id, costo_total, total_pagado, saldo_pendiente, fecha_registro, estado_visa, fecha_cas, fecha_consulado, notas, observaciones_seguimiento, usuarios(nombre), servicios_config(nombre), cliente_servicios(servicio_id, servicios_config(id, nombre))`)
        .range(page * pageSize, (page + 1) * pageSize - 1)

      if (fechaInicio) query = query.gte('fecha_registro', `${fechaInicio}T00:00:00`)
      if (fechaFin) query = query.lte('fecha_registro', `${fechaFin}T23:59:59`)

      query = query.order('fecha_registro', { ascending: false })

      const { data, error } = await query
      if (error) {
        console.error("Error al traer clientes filtrados:", error)
        break
      }
      if (data && data.length > 0) {
        allData = [...allData, ...data]
        if (data.length < pageSize) {
          hasMore = false
        } else {
          page++
        }
      } else {
        hasMore = false
      }
    }

    const listaClientes = allData as unknown as Cliente[]
    const rec = listaClientes.reduce((acc, curr: any) => acc + (Number(curr.total_pagado) || 0), 0)
    const pen = listaClientes.reduce((acc, curr: any) => acc + (Number(curr.saldo_pendiente) || 0), 0)

    const deudoresList = listaClientes.filter(c => (Number(c.saldo_pendiente) || 0) > 0)
    const deudoresCount = deudoresList.length
    const montoDeudores = deudoresList.reduce((acc, c) => acc + (Number(c.saldo_pendiente) || 0), 0)

    setClientes(listaClientes)

    const faltaCitaCount = listaClientes.filter(c => {
      const nombreServicio = (c.servicios_config?.nombre || '').toLowerCase()
      const esVisa = nombreServicio.includes('visa') || nombreServicio.includes('primera vez') || nombreServicio.includes('renovación') || nombreServicio === ''
      return esVisa && (!c.fecha_cas || !c.fecha_consulado)
    }).length

    // Calcular total de gastos del mes actual
    const hoy = new Date()
    const year = hoy.getFullYear()
    const month = hoy.getMonth()
    const ultimoDiaMes = new Date(year, month + 1, 0).getDate()

    const inicioMes = `${year}-${String(month + 1).padStart(2, '0')}-01`
    const finMes = `${year}-${String(month + 1).padStart(2, '0')}-${ultimoDiaMes}`

    const { data: gastosData } = await supabase
      .from('gastos')
      .select('cantidad')
      .gte('fecha_pago', `${inicioMes}T00:00:00`)
      .lte('fecha_pago', `${finMes}T23:59:59`)

    const totalGastos = gastosData?.reduce((acc, g: any) => acc + (Number(g.cantidad) || 0), 0) || 0

    setTotals({
      clientes: listaClientes.length,
      recaudado: rec,
      pendiente: pen,
      faltaCita: faltaCitaCount,
      deudores: deudoresCount,
      montoDeudores: montoDeudores,
      totalGastos: totalGastos
    })

    const agrupado = listaClientes.reduce((acc: Record<string, EstructuraStats>, curr: any) => {
      const nombre = curr.usuarios?.nombre || 'Sin Asignar'
      if (!acc[nombre]) acc[nombre] = { name: nombre, trámites: 0, recaudado: 0 }
      acc[nombre].trámites += 1
      acc[nombre].recaudado += Number(curr.total_pagado) || 0
      return acc
    }, {})
    setStats(Object.values(agrupado))
  }

  // NUEVA FUNCIÓN: Cargar abonos recientes (para la tarjeta KPI)
  // NUEVA FUNCIÓN: Cargar abonos recientes (CORREGIDA PARA TRAER NOMBRES)
  async function cargarAbonosRecientes() {
    // 1. Determinar el rango de fechas
    let inicio: string;
    let fin: string;

    if (fechaInicio && fechaFin) {
      inicio = `${fechaInicio}T00:00:00`;
      fin = `${fechaFin}T23:59:59`;
    } else {
      const hoy = new Date().toISOString().split('T')[0];
      inicio = `${hoy}T00:00:00`;
      fin = `${hoy}T23:59:59`;
    }

    // 2. Consulta a Supabase solicitando explícitamente la relación
    // Nota: Usamos 'clientes!inner' para asegurar que solo traiga abonos con cliente válido
    // y especificamos los campos exactos que necesitamos.
    const { data, error } = await supabase
      .from('abonos')
      .select(`
      id, 
      cliente_id, 
      monto, 
      metodo_pago, 
      folio, 
      created_at,
      clientes!inner (
        nombre,
        telefono,
        servicios_config (
          nombre
        )
      )
    `)
      .gte('created_at', inicio)
      .lte('created_at', fin)
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) {
      console.error("Error al cargar abonos recientes:", error);
      alert("Error al cargar los abonos: " + error.message);
      return;
    }

    // 3. Transformación de datos
    // Supabase devuelve 'clientes' como un array [ {...} ] debido a la relación one-to-many potencial
    // o como objeto directo si es foreign key única. Lo manejamos de forma segura.
    const abonosTransformados = (data || []).map((item: any) => {
      // Extraer el primer cliente si viene en array, o usarlo directamente si es objeto
      const clienteData = Array.isArray(item.clientes) ? item.clientes[0] : item.clientes;

      return {
        ...item,
        clientes: clienteData || null
      };
    }) as unknown as Abono[];

    setAbonosRecientes(abonosTransformados);

    // 4. Calcular totales
    const total = abonosTransformados.reduce((acc, a) => acc + (Number(a.monto) || 0), 0);
    setTotalAbonosHoy(total);
    setCantidadAbonosHoy(abonosTransformados.length);
    setIsAbonosRecientesOpen(true);
  }

  // ✅ NUEVA FUNCIÓN: Eliminar abono desde el modal de recientes
  async function eliminarAbonoReciente(abonoId: string) {
    if (!confirm("¿Estás seguro de eliminar este abono? Esta acción no se puede deshacer.")) return

    const { error } = await supabase
      .from('abonos')
      .delete()
      .eq('id', abonoId)

    if (error) {
      alert('Error al eliminar el abono: ' + error.message)
    } else {
      // Actualizar la lista localmente eliminando el item borrado
      const nuevosAbonos = abonosRecientes.filter(a => a.id !== abonoId)
      setAbonosRecientes(nuevosAbonos)

      // Recalcular totales locales
      const nuevoTotal = nuevosAbonos.reduce((acc, a) => acc + (Number(a.monto) || 0), 0)
      setTotalAbonosHoy(nuevoTotal)
      setCantidadAbonosHoy(nuevosAbonos.length)

      // Refrescar datos generales del dashboard para actualizar KPIs principales
      fetchData()
    }
  }

  async function fetchServicios() {
    const { data } = await supabase.from('servicios_config').select('*').order('id', { ascending: true })
    if (data) setServicios(data)
  }

  async function agregarServicio() {
    if (!nuevoServicio.nombre || !nuevoServicio.precio_base) return
    const { error } = await supabase.from('servicios_config').insert([{
      nombre: nuevoServicio.nombre,
      precio_base: parseFloat(nuevoServicio.precio_base)
    }])
    if (!error) {
      setNuevoServicio({ nombre: '', precio_base: '' })
      fetchServicios()
    }
  }

  async function eliminarServicio(id: number) {
    if (!confirm("¿Eliminar este servicio?")) return
    await supabase.from('servicios_config').delete().eq('id', id)
    fetchServicios()
  }

  const exportarExcel = () => {
    const datosExcel = stats.map(s => ({
      'Asesor': s.name, 'Total Trámites': s.trámites, 'Recaudado ($)': s.recaudado,
      'Periodo': `${fechaInicio || 'Inicio'} al ${fechaFin || 'Hoy'}`
    }));
    const hoja = XLSX.utils.json_to_sheet(datosExcel);
    const libro = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(libro, hoja, 'Reporte Productividad');
    XLSX.writeFile(libro, `Reporte_Visa_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const tieneFaltaDeCita = (c: Cliente): boolean => {
    const nombreServicio = (c.servicios_config?.nombre || '').toLowerCase()
    const esVisa = nombreServicio.includes('visa') || nombreServicio.includes('primera vez') || nombreServicio.includes('renovación') || nombreServicio === ''
    return esVisa && (!c.fecha_cas || !c.fecha_consulado)
  }

  const handleBarClick = (data: any) => {
    if (data && data.name) {
      setAsesorFiltro(asesorFiltro === data.name ? null : data.name)
    }
  }

  const esDeudor = (c: Cliente): boolean => {
    return (Number(c.saldo_pendiente) || 0) > 0
  }

  const obtenerNombresServicios = (c: Cliente): string => {
    const nombresRelacionados = (c.cliente_servicios || [])
      .map((servicio) =>
        servicio.servicios_config?.nombre ||
        servicios.find(item => item.id === servicio.servicio_id)?.nombre
      )
      .filter((nombre): nombre is string => Boolean(nombre))

    if (nombresRelacionados.length > 0) return nombresRelacionados.join(', ')
    return c.servicios_config?.nombre ||
      servicios.find(servicio => servicio.id === c.tipo_servicio_id)?.nombre ||
      'SIN SERVICIO'
  }

  const clientesFiltrados = clientes.filter(c => {
    const coincideBusqueda =
      c.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
      (c.usuarios?.nombre?.toLowerCase() || '').includes(busqueda.toLowerCase())

    const montoPagadoReal = Number(c.total_pagado) || 0
    const tienePago = montoPagadoReal > 0

    const coincideFiltroPendiente = mostrarSoloPendientes ? esDeudor(c) : true
    const coincideFiltroConPago = mostrarSoloConPago ? tienePago : true
    const coincideFaltaCita = mostrarSoloFaltaCita ? tieneFaltaDeCita(c) : true

    const nombreAsesor = c.usuarios?.nombre || 'Sin Asignar'
    const coincideAsesor = asesorFiltro ? nombreAsesor === asesorFiltro : true

    const coincideServicio = servicioFiltro
      ? c.tipo_servicio_id === servicioFiltro ||
        (c.cliente_servicios || []).some(servicio =>
          servicio.servicio_id === servicioFiltro || servicio.servicios_config?.id === servicioFiltro
        )
      : true
    const coincideDeudor = mostrarSoloDeudores ? esDeudor(c) : true

    return coincideBusqueda && coincideFiltroPendiente && coincideFiltroConPago && coincideFaltaCita && coincideAsesor && coincideServicio && coincideDeudor
  })

  const toggleExpansión = (id: string) => {
    setClienteExpandido(clienteExpandido === id ? null : id)
  }

  const formatearFecha = (fecha: string) => {
    if (!fecha) return '—'
    try {
      return new Date(fecha).toLocaleDateString('es-MX', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      })
    } catch {
      return '—'
    }
  }

  const COLORS = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981']

  // ============ FUNCIONES PARA MÓDULO DE GASTOS ============
  async function cargarGastos() {
    await fetchTiposGasto()
    await fetchGastos()
  }

  async function fetchTiposGasto() {
    const { data } = await supabase.from('tipos_gasto').select('*').order('nombre', { ascending: true })
    if (data) setTiposGasto(data)
  }

  async function fetchGastos() {
    if (tiposGasto.length === 0) {
      await fetchTiposGasto()
    }

    let query = supabase
      .from('gastos')
      .select('id, tipo_gasto_id, cantidad, fecha_pago, descripcion, created_at')
      .order('fecha_pago', { ascending: false })

    if (filtroMesGastos) {
      const inicio = `${filtroMesGastos}-01`
      const fin = `${filtroMesGastos}-31`
      query = query.gte('fecha_pago', inicio).lte('fecha_pago', fin)
    }
    if (filtroTipoGasto) {
      query = query.eq('tipo_gasto_id', filtroTipoGasto)
    }

    const { data } = await query

    if (data) {
      const gastosConNombre = data.map((g: any) => {
        const tipoEncontrado = tiposGasto.find(t => t.id === g.tipo_gasto_id)
        return {
          ...g,
          tipo_nombre: tipoEncontrado?.nombre || 'Sin tipo'
        }
      })
      setGastos(gastosConNombre)
    }
  }

  async function agregarTipoGasto() {
    if (!nuevoTipoGasto.trim()) return
    const { error } = await supabase.from('tipos_gasto').insert([{ nombre: nuevoTipoGasto.trim().toUpperCase() }])
    if (!error) {
      setNuevoTipoGasto('')
      fetchTiposGasto()
    } else {
      alert('Error al agregar tipo de gasto: ' + error.message)
    }
  }

  async function eliminarTipoGasto(id: string) {
    if (!confirm("¿Eliminar este tipo de gasto?")) return
    const { error } = await supabase.from('tipos_gasto').delete().eq('id', id)
    if (!error) {
      fetchTiposGasto()
    }
  }

  async function agregarGasto() {
    if (!formGasto.tipo_gasto_id || !formGasto.cantidad || !formGasto.fecha_pago) {
      alert('Completa tipo de gasto, cantidad y fecha de pago')
      return
    }
    const { error } = await supabase.from('gastos').insert([{
      tipo_gasto_id: formGasto.tipo_gasto_id,
      cantidad: parseFloat(formGasto.cantidad),
      fecha_pago: formGasto.fecha_pago,
      descripcion: formGasto.descripcion || null
    }])
    if (!error) {
      setFormGasto({ tipo_gasto_id: '', cantidad: '', fecha_pago: '', descripcion: '' })
      setIsGastoModalOpen(false)
      fetchGastos()
      fetchData()
    } else {
      alert('Error al agregar gasto: ' + error.message)
    }
  }

  async function eliminarGasto(id: string) {
    if (!confirm("¿Eliminar este gasto?")) return
    const { error } = await supabase.from('gastos').delete().eq('id', id)
    if (!error) {
      fetchGastos()
      fetchData()
    }
  }

  const abrirEdicionGasto = (gasto: Gasto) => {
    setGastoEditando(gasto)
    setFormEditGasto({
      tipo_gasto_id: gasto.tipo_gasto_id || '',
      cantidad: String(gasto.cantidad),
      fecha_pago: gasto.fecha_pago,
      descripcion: gasto.descripcion || ''
    })
    setIsEditGastoModalOpen(true)
  }

  async function actualizarGasto() {
    if (!gastoEditando) return
    if (!formEditGasto.tipo_gasto_id || !formEditGasto.cantidad || !formEditGasto.fecha_pago) {
      alert('Completa tipo de gasto, cantidad y fecha de pago')
      return
    }
    const { error } = await supabase.from('gastos').update({
      tipo_gasto_id: formEditGasto.tipo_gasto_id,
      cantidad: parseFloat(formEditGasto.cantidad),
      fecha_pago: formEditGasto.fecha_pago,
      descripcion: formEditGasto.descripcion || null
    }).eq('id', gastoEditando.id)

    if (!error) {
      setGastoEditando(null)
      setFormEditGasto({ tipo_gasto_id: '', cantidad: '', fecha_pago: '', descripcion: '' })
      setIsEditGastoModalOpen(false)
      fetchGastos()
      fetchData()
    } else {
      alert('Error al actualizar gasto: ' + error.message)
    }
  }

  // ============ FUNCIÓN: Cargar abonos del cliente ============
  async function cargarAbonosCliente(cliente: Cliente) {
    const { data, error } = await supabase
      .from('abonos')
      .select('*')
      .eq('cliente_id', cliente.id)
      .order('created_at', { ascending: false })

    if (error) {
      console.error("Error al cargar abonos:", error)
      alert('Error al cargar el historial de abonos')
      return
    }

    setAbonosCliente(data || [])
    setClienteAbonos(cliente)
    setIsAbonosModalOpen(true)
  }

  const totalGastosFiltrados = gastos.reduce((acc, g) => acc + (Number(g.cantidad) || 0), 0)

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6 md:space-y-8 pb-20">
      {/* HEADER */}
      <header className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tighter uppercase italic">Trámites Visa Tijuana</h1>
            <p className="text-slate-400 font-bold text-xs uppercase tracking-widest mt-1">Panel administrativo central</p>
          </div>
          {vistaActual === 'gastos' && (
            <button
              onClick={() => setVistaActual('dashboard')}
              className="bg-slate-900 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-700 transition flex items-center gap-2"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Volver al Dashboard
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={() => setIsServiciosModalOpen(true)} className="bg-white border-2 border-indigo-100 text-indigo-600 px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-50 transition shadow-sm">
            Gestionar Servicios
          </button>
          <Link href="/admin/usuarios" className="bg-white border-2 border-slate-200 text-slate-700 px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-50 transition shadow-sm">
            Configurar Personal
          </Link>
          <ContadorAutorizaciones />
          <button onClick={exportarExcel} className="bg-slate-900 text-white px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-600 transition-all shadow-lg">
            Descargar Excel
          </button>
        </div>
      </header>

      {/* VISTA DASHBOARD */}
      {vistaActual === 'dashboard' && (
        <>
          {/* KPIS */}
          <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-3 md:gap-4">
            {/* Filtro Rango Fechas */}
            <div
              onClick={() => { if (hayFiltroFechas) { setFechaInicio(''); setFechaFin(''); } }}
              className={`bg-white p-4 md:p-5 rounded-2xl shadow-sm justify-center min-w-0 flex flex-col gap-2 transition-all cursor-pointer ${hayFiltroFechas
                ? 'border-2 border-indigo-300 bg-indigo-50/50 hover:bg-indigo-50'
                : 'border-2 border-slate-100'
                }`}
            >
              <div className="flex items-center justify-between">
                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Fecha de registro</h4>
                {hayFiltroFechas && (
                  <span className="text-[9px] font-black text-indigo-600 uppercase tracking-wider mr-1">* Activo</span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2" onClick={(e) => e.stopPropagation()}>
                <input type="date" value={fechaInicio} onChange={(e) => setFechaInicio(e.target.value)} className="text-xs font-bold p-2 bg-slate-50 rounded-lg outline-none text-slate-900 border border-slate-200 focus:border-indigo-500 min-w-0" />
                <input type="date" value={fechaFin} onChange={(e) => setFechaFin(e.target.value)} className="text-xs font-bold p-2 bg-slate-50 rounded-lg outline-none text-slate-900 border border-slate-200 focus:border-indigo-500 min-w-0" />
              </div>
              {hayFiltroFechas && (
                <div className="flex items-center justify-between mt-1">
                  <p className="text-[9px] font-black text-indigo-600 uppercase tracking-wider truncate">
                    {fechaInicio || 'Inicio'} → {fechaFin || 'Hoy'}
                  </p>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setFechaInicio('');
                      setFechaFin('');
                    }}
                    className="text-[9px] font-black text-indigo-600 uppercase tracking-wider hover:text-indigo-800 transition px-2 py-1 bg-indigo-100 rounded-lg hover:bg-indigo-200 flex items-center gap-1"
                    title="Limpiar filtro de fechas"
                  >
                    <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    Limpiar
                  </button>
                </div>
              )}
            </div>

            {/* ✅ NUEVA TARJETA: ABONOS RECIENTES */}
            <div
              onClick={cargarAbonosRecientes}
              className="bg-cyan-50 p-4 md:p-5 rounded-2xl border-2 border-cyan-200 shadow-sm cursor-pointer transition-all min-w-0 hover:bg-cyan-100 hover:border-cyan-300 group"
            >
              <p className="text-[10px] font-black text-cyan-700 uppercase tracking-widest mb-1 truncate">
                💵 Abonos {fechaInicio ? 'del Periodo' : 'de Hoy'}
              </p>
              <p className="text-xl md:text-2xl font-black text-cyan-800 tracking-tighter break-all leading-tight">
                Ver Detalle →
              </p>
              <p className="text-[9px] font-black text-cyan-600 mt-1 uppercase tracking-wider truncate group-hover:text-cyan-900">
                {fechaInicio ? `${fechaInicio} → ${fechaFin}` : new Date().toLocaleDateString('es-MX')}
              </p>
            </div>

            {/* Expedientes */}
            <div
              onClick={() => {
                setMostrarSoloConPago(false); setMostrarSoloPendientes(false); setMostrarSoloFaltaCita(false);
                setAsesorFiltro(null); setServicioFiltro(null); setMostrarSoloDeudores(false);
              }}
              className={`bg-white p-4 md:p-5 rounded-2xl border border-slate-200 shadow-sm cursor-pointer transition-all min-w-0 ${!mostrarSoloConPago && !mostrarSoloPendientes && !mostrarSoloFaltaCita && !asesorFiltro && !servicioFiltro && !mostrarSoloDeudores ? 'ring-2 ring-indigo-500 bg-indigo-50/50' : 'hover:bg-slate-50'}`}
            >
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 truncate">Expedientes</p>
              <p className="text-2xl md:text-3xl font-black text-slate-900 tracking-tighter break-all leading-tight">{totals.clientes}</p>
              {!mostrarSoloConPago && !mostrarSoloPendientes && !mostrarSoloFaltaCita && !asesorFiltro && !servicioFiltro && !mostrarSoloDeudores && (
                <p className="text-[9px] font-black text-indigo-600 mt-1 uppercase tracking-wider">* Todos</p>
              )}
            </div>

            {/* Caja */}
            <div
              onClick={() => {
                setMostrarSoloConPago(!mostrarSoloConPago);
                if (mostrarSoloPendientes) setMostrarSoloPendientes(false);
                if (mostrarSoloFaltaCita) setMostrarSoloFaltaCita(false);
                if (asesorFiltro) setAsesorFiltro(null);
                if (servicioFiltro) setServicioFiltro(null);
                if (mostrarSoloDeudores) setMostrarSoloDeudores(false);
              }}
              className={`bg-white p-4 md:p-5 rounded-2xl border border-slate-200 shadow-sm cursor-pointer transition-all min-w-0 ${mostrarSoloConPago ? 'ring-2 ring-emerald-500 bg-emerald-50/50' : 'hover:bg-slate-50'}`}
            >
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 truncate">Caja</p>
              <p className="text-xl md:text-2xl font-black text-emerald-600 tracking-tighter break-all leading-tight">${totals.recaudado.toLocaleString()}</p>
              {mostrarSoloConPago && (
                <p className="text-[9px] font-black text-emerald-600 mt-1 uppercase tracking-wider">* Filtrando</p>
              )}
            </div>

            {/* Pendiente */}
            <div
              onClick={() => {
                setMostrarSoloPendientes(!mostrarSoloPendientes);
                if (mostrarSoloConPago) setMostrarSoloConPago(false);
                if (mostrarSoloFaltaCita) setMostrarSoloFaltaCita(false);
                if (asesorFiltro) setAsesorFiltro(null);
                if (servicioFiltro) setServicioFiltro(null);
                if (mostrarSoloDeudores) setMostrarSoloDeudores(false);
              }}
              className={`bg-white p-4 md:p-5 rounded-2xl border border-slate-200 shadow-sm cursor-pointer transition-all min-w-0 ${mostrarSoloPendientes ? 'ring-2 ring-rose-500 bg-rose-50/50' : 'hover:bg-slate-50'}`}
            >
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 truncate">Pendiente</p>
              <p className="text-xl md:text-2xl font-black text-rose-600 tracking-tighter break-all leading-tight">${totals.pendiente.toLocaleString()}</p>
              {mostrarSoloPendientes && (
                <p className="text-[9px] font-black text-rose-600 mt-1 uppercase tracking-wider">* Filtrando</p>
              )}
            </div>

            {/* Falta Cita */}
            <div
              onClick={() => {
                setMostrarSoloFaltaCita(!mostrarSoloFaltaCita);
                if (mostrarSoloPendientes) setMostrarSoloPendientes(false);
                if (mostrarSoloConPago) setMostrarSoloConPago(false);
                if (asesorFiltro) setAsesorFiltro(null);
                if (servicioFiltro) setServicioFiltro(null);
                if (mostrarSoloDeudores) setMostrarSoloDeudores(false);
              }}
              className={`bg-white p-4 md:p-5 rounded-2xl border border-slate-200 shadow-sm cursor-pointer transition-all min-w-0 ${mostrarSoloFaltaCita ? 'ring-2 ring-amber-500 bg-amber-50/50' : 'hover:bg-slate-50'}`}
            >
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 truncate">Falta Cita</p>
              <p className="text-2xl md:text-3xl font-black text-amber-600 tracking-tighter break-all leading-tight">{totals.faltaCita}</p>
              {mostrarSoloFaltaCita && (
                <p className="text-[9px] font-black text-amber-600 mt-1 uppercase tracking-wider">* Filtrando</p>
              )}
            </div>

            {/* Deudores */}
            <div
              onClick={() => {
                setMostrarSoloDeudores(!mostrarSoloDeudores);
                if (mostrarSoloPendientes) setMostrarSoloPendientes(false);
                if (mostrarSoloConPago) setMostrarSoloConPago(false);
                if (mostrarSoloFaltaCita) setMostrarSoloFaltaCita(false);
                if (asesorFiltro) setAsesorFiltro(null);
                if (servicioFiltro) setServicioFiltro(null);
              }}
              className={`bg-white p-4 md:p-5 rounded-2xl border border-slate-200 shadow-sm cursor-pointer transition-all min-w-0 ${mostrarSoloDeudores ? 'ring-2 ring-red-500 bg-red-50/50' : 'hover:bg-slate-50'}`}
            >
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 truncate">Deudores</p>
              <p className="text-lg md:text-xl font-black text-red-600 tracking-tighter break-all leading-tight">${totals.montoDeudores.toLocaleString()}</p>
              <p className="text-[9px] font-black text-red-500 mt-0.5 uppercase tracking-wider truncate">{totals.deudores} cliente(s)</p>
              {mostrarSoloDeudores && (
                <p className="text-[9px] font-black text-red-600 mt-1 uppercase tracking-wider">* Filtrando</p>
              )}
            </div>

            {/* Gastos del Mes */}
            <div
              onClick={() => {
                setVistaActual('gastos')
                setFiltroMesGastos(new Date().toISOString().slice(0, 7))
              }}
              className="bg-white p-4 md:p-5 rounded-2xl border border-slate-200 shadow-sm cursor-pointer transition-all min-w-0 hover:bg-orange-50 hover:border-orange-300 group"
            >
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 truncate">Gastos del Mes</p>
              <p className="text-xl md:text-2xl font-black text-orange-600 tracking-tighter break-all leading-tight">${totals.totalGastos.toLocaleString()}</p>
              <p className="text-[9px] font-black text-orange-500 mt-1 uppercase tracking-wider truncate group-hover:text-orange-700">
                Ver lista →
              </p>
            </div>
          </section>

          {/* GRÁFICA */}
          <div className="bg-white p-6 md:p-10 rounded-3xl border border-slate-200 shadow-sm h-[400px] w-full min-w-0 flex flex-col">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h3 className="text-lg md:text-xl font-black text-slate-800 uppercase tracking-tighter">Productividad por Asesor</h3>
                <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider mt-0.5">* Haz clic en una barra para filtrar los clientes del asesor</p>
              </div>
              {asesorFiltro && (
                <button onClick={() => setAsesorFiltro(null)} className="bg-indigo-50 text-indigo-700 border border-indigo-200 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-100 transition flex items-center gap-2">
                  <span>Filtrando: {asesorFiltro}</span>
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              )}
            </div>
            <div className="flex-1 w-full min-w-0 relative">
              {mounted && stats.length > 0 ? (
                <ResponsiveContainer width="100%" height="95%">
                  <BarChart data={stats} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 'bold' }} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                    <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 10px 15px rgba(0,0,0,0.05)', fontWeight: 'bold' }} />
                    <Bar dataKey="trámites" radius={[10, 10, 10, 10]} barSize={50} onClick={handleBarClick} style={{ cursor: 'pointer' }}>
                      {stats.map((entry, index) => {
                        const isActive = !asesorFiltro || asesorFiltro === entry.name
                        return <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} opacity={isActive ? 1 : 0.3} />
                      })}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400 font-bold text-xs uppercase tracking-widest">
                  No hay datos disponibles en el rango de fechas seleccionado
                </div>
              )}
            </div>
          </div>

          {/* TABLA DE CLIENTES */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 md:p-8 border-b flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-50/30">
              <div className="min-w-0 flex-1">
                <h3 className="text-lg md:text-xl font-black text-slate-800 uppercase tracking-tighter flex flex-wrap items-center gap-2">
                  Listado de Expedientes
                  <span className="inline-block bg-slate-900 text-white px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">
                    Total: {clientesFiltrados.length.toLocaleString('es-MX')} cliente(s)
                  </span>
                  {asesorFiltro && <span className="inline-block bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">Asesor: {asesorFiltro}</span>}
                  {mostrarSoloConPago && <span className="inline-block bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">✓ Con pagos</span>}
                  {mostrarSoloPendientes && <span className="inline-block bg-rose-100 text-rose-700 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">Solo pendientes</span>}
                  {mostrarSoloFaltaCita && <span className="inline-block bg-amber-100 text-amber-700 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">⚠️ Falta cita</span>}
                  {servicioFiltro && (
                    <span className="inline-block bg-purple-100 text-purple-700 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">
                      Servicio: {servicios.find(s => s.id === servicioFiltro)?.nombre || 'Desconocido'}
                    </span>
                  )}
                  {mostrarSoloDeudores && (
                    <span className="inline-block bg-red-100 text-red-700 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">
                      Solo deudores
                    </span>
                  )}
                  {hayFiltroFechas && (
                    <span className="inline-block bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">
                      {fechaInicio || 'Inicio'} → {fechaFin || 'Hoy'}
                    </span>
                  )}
                </h3>
                <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider mt-1">* Haz clic en la fila de un cliente para ver su expediente completo</p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
                <select
                  value={servicioFiltro || ''}
                  onChange={(e) => setServicioFiltro(e.target.value ? Number(e.target.value) : null)}
                  className="px-4 py-3 bg-white border border-slate-200 rounded-2xl text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-purple-500 transition-all w-full sm:w-auto"
                >
                  <option value="">Todos los servicios</option>
                  {servicios.map(s => (
                    <option key={s.id} value={s.id}>{s.nombre}</option>
                  ))}
                </select>
                <input
                  type="text" placeholder="Buscar cliente o asesor..."
                  value={busqueda} onChange={(e) => setBusqueda(e.target.value)}
                  className="w-full sm:w-72 px-5 py-3 bg-white border border-slate-200 rounded-2xl text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                />
              </div>
            </div>
            <div className="overflow-x-auto">
              {/* ✅ TABLA CON 7 COLUMNAS INCLUYENDO FECHA DE INICIO */}
              <table className="w-full text-left table-fixed min-w-[1100px]">
                <thead className="bg-slate-50/50 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  <tr>
                    <th className="px-5 py-5 w-[20%]">Cliente</th>
                    <th className="px-5 py-5 w-[16%]">Asesor / Servicio</th>
                    <th className="px-5 py-5 w-[14%]">Estado / Cita</th>
                    <th className="px-5 py-5 w-[10%]">Saldo</th>
                    <th className="px-5 py-5 text-center w-[8%]">WhatsApp</th>
                    <th className="px-5 py-5 text-center w-[12%]">Acciones</th>
                    <th className="px-5 py-5 text-center w-[10%]">Fecha de Inicio</th>
                  </tr>
                </thead>
                {clientesFiltrados.length === 0 ? (
                  <tbody>
                    <tr>
                      <td colSpan={7} className="px-8 py-12 text-center text-slate-400 font-bold text-xs uppercase tracking-widest">
                        No hay clientes que coincidan con el filtro actual
                      </td>
                    </tr>
                  </tbody>
                ) : (
                  clientesFiltrados.map((c) => {
                    const faltaCita = tieneFaltaDeCita(c);
                    const costo = Number(c.costo_total) || 0;
                    const pagado = Number(c.total_pagado) || 0;
                    const saldo = Number(c.saldo_pendiente) || 0;
                    const esCompleto = saldo <= 0;
                    const esDeudorCliente = esDeudor(c);
                    return (
                      <tbody key={c.id} className="divide-y divide-slate-100 text-sm">
                        <tr
                          onClick={() => toggleExpansión(c.id)}
                          className={`hover:bg-slate-50/80 transition-colors cursor-pointer ${clienteExpandido === c.id ? 'bg-indigo-50/30' : ''} ${esDeudorCliente ? 'bg-red-50/20' : ''}`}
                        >
                          <td className="px-5 py-4">
                            <div className="flex flex-col">
                              <div className="flex items-center gap-2">
                                <span className="font-black text-slate-800 uppercase text-xs tracking-tight">{c.nombre}</span>
                                {esDeudorCliente && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-red-100 text-red-800 text-[8px] font-black uppercase tracking-wider rounded-full border border-red-300">
                                    💰 DEUDOR
                                  </span>
                                )}
                              </div>
                              <span className="text-[10px] text-slate-400 font-bold mt-0.5">{c.telefono}</span>
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex flex-col gap-1">
                              <span className="font-bold text-slate-600 text-xs">{c.usuarios?.nombre || 'Sin asignar'}</span>
                              <span className="text-[10px] font-black text-purple-600 uppercase tracking-tight bg-purple-50 px-2 py-0.5 rounded-md w-fit">
                                {obtenerNombresServicios(c)}
                              </span>
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex flex-col gap-1">
                              <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase inline-block w-fit ${esCompleto ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                                {esCompleto ? 'Liquidado' : 'Pendiente'}
                              </span>
                              {faltaCita && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-100 text-amber-800 text-[9px] font-black uppercase tracking-wider rounded-full border border-amber-300 w-fit animate-pulse">
                                  <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                                  FALTA CITA
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-5 py-4 text-right font-bold text-xs text-slate-600">
                            <div className="flex flex-col justify-end">
                              <div>Total: <span className="text-slate-900 font-black">${costo.toLocaleString()}</span></div>
                              <div className="text-[10px] text-slate-400 font-medium">Pagado: ${pagado.toLocaleString()}</div>
                              <div className={`text-[10px] font-black ${esCompleto ? 'text-emerald-600' : 'text-red-600'}`}>
                                {esCompleto ? 'Restan: $0' : `Restan: $${saldo.toLocaleString()}`}
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-4 text-center" onClick={(e) => e.stopPropagation()}>
                            {saldo > 0 && (
                              <a
                                href={`https://wa.me/${c.telefono}?text=${encodeURIComponent(`Hola ${c.nombre}, te recordamos tu saldo pendiente de $${saldo}.`)}`}
                                target="_blank" className="inline-flex p-2.5 bg-green-50 text-green-600 rounded-xl hover:bg-green-600 hover:text-white transition-all"
                              >
                                <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.438 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981z" /></svg>
                              </a>
                            )}
                          </td>
                          {/* COLUMNA ACCIONES */}
                          <td className="px-5 py-4 text-center" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={() => cargarAbonosCliente(c)}
                              className="inline-flex items-center gap-1 px-3 py-2 bg-indigo-50 text-indigo-700 rounded-xl hover:bg-indigo-600 hover:text-white transition-all text-[10px] font-black uppercase tracking-wider"
                              title="Ver historial de abonos"
                            >
                              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                              </svg>
                              Abonos
                            </button>
                          </td>
                          {/* ✅ NUEVA COLUMNA: FECHA DE INICIO */}
                          <td className="px-5 py-4 text-center">
                            <div className="inline-flex flex-col items-center bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                              <svg className="h-4 w-4 text-indigo-500 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                              <span className="text-[10px] font-black text-slate-700 uppercase tracking-wide">
                                {formatearFecha(c.fecha_registro)}
                              </span>
                            </div>
                          </td>
                        </tr>
                        {clienteExpandido === c.id && (
                          <tr className="bg-slate-50/50">
                            {/* ✅ colSpan ajustado a 7 */}
                            <td colSpan={7} className="px-8 py-6 border-l-4 border-indigo-600">
                              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 text-slate-800">
                                <div className="md:col-span-4 space-y-4">
                                  <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
                                    <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest block mb-1">Tipo de Servicio</span>
                                    <span className="text-xs font-black bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full uppercase inline-block">
                                      {obtenerNombresServicios(c)}
                                    </span>
                                  </div>
                                  <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
                                    <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest block mb-1">Estatus del Trámite</span>
                                    <span className="text-xs font-black text-slate-800 uppercase italic">
                                      {c.estado_visa ? ` ${c.estado_visa}` : '️ Sin estatus registrado'}
                                    </span>
                                  </div>
                                  <div className="grid grid-cols-2 gap-2">
                                    <div className={`p-3 rounded-xl border shadow-sm text-center ${!c.fecha_cas ? 'bg-amber-50 border-amber-300' : 'bg-white border-slate-100'}`}>
                                      <span className="text-[8px] font-black text-slate-400 uppercase block mb-0.5">Cita CAS</span>
                                      <span className={`text-xs font-bold ${!c.fecha_cas ? 'text-amber-700' : 'text-slate-700'}`}>{c.fecha_cas || '️ Sin asignar'}</span>
                                    </div>
                                    <div className={`p-3 rounded-xl border shadow-sm text-center ${!c.fecha_consulado ? 'bg-amber-50 border-amber-300' : 'bg-white border-slate-100'}`}>
                                      <span className="text-[8px] font-black text-slate-400 uppercase block mb-0.5">Consulado</span>
                                      <span className={`text-xs font-bold ${!c.fecha_consulado ? 'text-amber-700' : 'text-slate-700'}`}>{c.fecha_consulado || '️ Sin asignar'}</span>
                                    </div>
                                  </div>
                                </div>
                                <div className="md:col-span-8 grid grid-cols-1 gap-4">
                                  <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col">
                                    <span className="text-[8px] font-black text-amber-500 uppercase tracking-widest block mb-1">Notas Iniciales del Trámite</span>
                                    <p className="text-xs font-black text-slate-700 uppercase italic leading-relaxed">{c.notas || 'Sin notas registradas.'}</p>
                                  </div>
                                  <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col min-h-[100px]">
                                    <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest block mb-2">Bitácora y Observaciones de Seguimiento</span>
                                    <p className="text-xs font-medium text-slate-600 whitespace-pre-wrap leading-relaxed flex-1">{c.observaciones_seguimiento || 'No hay actualizaciones de seguimiento por parte del asesor todavía.'}</p>
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    );
                  })
                )}
              </table>
            </div>
          </div>
        </>
      )}

      {/* ✅ NUEVO MODAL: ABONOS RECIENTES CON ELIMINACIÓN */}
      {isAbonosRecientesOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md">
          <div className="bg-white w-full max-w-4xl rounded-3xl p-8 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button onClick={() => setIsAbonosRecientesOpen(false)} className="absolute top-6 right-6 text-slate-300 hover:text-rose-500">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>

            <div className="mb-6">
              <h2 className="text-2xl font-black mb-2 uppercase italic text-slate-800">
                💵 Abonos {fechaInicio ? 'del Periodo' : 'de Hoy'}
              </h2>
              <p className="text-sm font-bold text-slate-600">
                {fechaInicio
                  ? `${fechaInicio} → ${fechaFin}`
                  : new Date().toLocaleDateString('es-MX', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
                }
              </p>
              <div className="flex gap-4 mt-3">
                <div className="bg-cyan-50 px-4 py-2 rounded-xl">
                  <p className="text-[10px] font-black text-cyan-600 uppercase">Total Recaudado</p>
                  <p className="text-xl font-black text-cyan-700">${totalAbonosHoy.toLocaleString()}</p>
                </div>
                <div className="bg-indigo-50 px-4 py-2 rounded-xl">
                  <p className="text-[10px] font-black text-indigo-600 uppercase">Abonos Registrados</p>
                  <p className="text-xl font-black text-indigo-700">{cantidadAbonosHoy}</p>
                </div>
              </div>
            </div>

            {abonosRecientes.length === 0 ? (
              <div className="text-center py-12">
                <svg className="h-16 w-16 mx-auto text-slate-300 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p className="text-slate-400 font-bold text-sm uppercase tracking-wider">No hay abonos registrados en este periodo</p>
              </div>
            ) : (
              <div className="space-y-3">
                {abonosRecientes.map((abono: any) => {
                  const cliente = abono.clientes
                  return (
                    <div key={abono.id} className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex items-center justify-between hover:bg-cyan-50 transition group">
                      <div className="flex items-center gap-4 flex-1">
                        <div className="bg-cyan-100 p-3 rounded-xl">
                          <svg className="h-6 w-6 text-cyan-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </div>
                        <div className="flex-1">
                          {/* ✅ Ahora funciona correctamente gracias a la transformación */}
                          <p className="font-black text-slate-800 text-sm uppercase">{cliente?.nombre || 'Cliente desconocido'}</p>
                          <p className="text-[10px] text-slate-500 font-bold">
                            📞 {cliente?.telefono || 'Sin teléfono'}
                            {cliente?.servicios_config?.nombre && ` • ${cliente.servicios_config.nombre}`}
                          </p>
                          <p className="text-[10px] text-cyan-600 font-bold mt-0.5">
                            📅 {new Date(abono.created_at).toLocaleString('es-MX', {
                              day: '2-digit', month: 'short', year: 'numeric',
                              hour: '2-digit', minute: '2-digit'
                            })}
                          </p>
                          <p className="text-[9px] text-slate-400 font-bold uppercase mt-0.5">
                            Folio: {abono.folio} • Método: {abono.metodo_pago}
                          </p>
                        </div>
                      </div>

                      {/* ✅ CONTENEDOR DEL MONTO Y BOTÓN DE ELIMINAR */}
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="text-2xl font-black text-cyan-600">${Number(abono.monto).toLocaleString()}</p>
                        </div>

                        {/* ✅ BOTÓN DE ELIMINAR ABONO */}
                        <button
                          onClick={() => eliminarAbonoReciente(abono.id)}
                          // Cambiado: opacity-100 en móvil, opacity-0 solo en md (escritorio) con hover
                          className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors opacity-100 md:opacity-0 md:group-hover:opacity-100"
                          title="Eliminar este abono"
                        >
                          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            <div className="mt-6 pt-6 border-t border-slate-200">
              <button
                onClick={() => setIsAbonosRecientesOpen(false)}
                className="w-full bg-slate-900 text-white py-3 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-slate-700 transition"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VISTA GASTOS */}
      {vistaActual === 'gastos' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-orange-50 border-2 border-orange-200 p-6 rounded-2xl shadow-sm">
              <p className="text-[10px] font-black text-orange-600 uppercase tracking-widest mb-1">Total Gastos Filtrados</p>
              <p className="text-3xl font-black text-orange-700 tracking-tighter">${totalGastosFiltrados.toLocaleString()}</p>
              <p className="text-[9px] font-black text-orange-500 mt-2 uppercase tracking-wider">{gastos.length} registro(s)</p>
            </div>
            <div className="bg-white border-2 border-slate-200 p-6 rounded-2xl shadow-sm flex flex-col justify-center gap-3">
              <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Filtros</h4>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="month"
                  value={filtroMesGastos}
                  onChange={(e) => setFiltroMesGastos(e.target.value)}
                  className="text-xs font-bold p-2 bg-slate-50 rounded-lg outline-none text-slate-900 border border-slate-200 focus:border-orange-500"
                  placeholder="Mes"
                />
                <select
                  value={filtroTipoGasto}
                  onChange={(e) => setFiltroTipoGasto(e.target.value)}
                  className="text-xs font-bold p-2 bg-slate-50 rounded-lg outline-none text-slate-900 border border-slate-200 focus:border-orange-500"
                >
                  <option value="">Todos los tipos</option>
                  {tiposGasto.map(t => (
                    <option key={t.id} value={t.id}>{t.nombre}</option>
                  ))}
                </select>
              </div>
              {(filtroMesGastos || filtroTipoGasto) && (
                <button
                  onClick={() => { setFiltroMesGastos(''); setFiltroTipoGasto(''); }}
                  className="text-[10px] font-black text-orange-600 uppercase tracking-wider hover:text-orange-800"
                >
                  ✕ Limpiar filtros
                </button>
              )}
            </div>
            <div className="bg-white border-2 border-slate-200 p-6 rounded-2xl shadow-sm flex flex-col justify-center gap-3">
              <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Acciones</h4>
              <div className="flex gap-2">
                <button
                  onClick={() => setIsGastoModalOpen(true)}
                  className="flex-1 bg-orange-600 text-white py-3 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-orange-700 transition shadow-sm"
                >
                  + Nuevo Gasto
                </button>
                <button
                  onClick={() => setIsTiposModalOpen(true)}
                  className="flex-1 bg-slate-900 text-white py-3 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-slate-700 transition shadow-sm"
                >
                  Tipos
                </button>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 md:p-8 border-b bg-slate-50/30">
              <h3 className="text-lg md:text-xl font-black text-slate-800 uppercase tracking-tighter">
                Registro de Gastos
                {filtroMesGastos && (
                  <span className="ml-3 inline-block bg-orange-100 text-orange-700 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">
                    Mes: {filtroMesGastos}
                  </span>
                )}
                {filtroTipoGasto && (
                  <span className="ml-2 inline-block bg-purple-100 text-purple-700 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">
                    Tipo: {tiposGasto.find(t => t.id === filtroTipoGasto)?.nombre || 'Desconocido'}
                  </span>
                )}
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left table-fixed min-w-[700px]">
                <thead className="bg-slate-50/50 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  <tr>
                    <th className="px-6 py-4 w-[20%]">Fecha</th>
                    <th className="px-6 py-4 w-[20%]">Tipo</th>
                    <th className="px-6 py-4 w-[25%]">Descripción</th>
                    <th className="px-6 py-4 text-right w-[15%]">Cantidad</th>
                    <th className="px-6 py-4 text-center w-[20%]">Acciones</th>
                  </tr>
                </thead>
                {gastos.length === 0 ? (
                  <tbody>
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-slate-400 font-bold text-xs uppercase tracking-widest">
                        No hay gastos registrados con los filtros actuales
                      </td>
                    </tr>
                  </tbody>
                ) : (
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {gastos.map((g) => (
                      <tr key={g.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4">
                          <span className="font-bold text-slate-700 text-xs">
                            {new Date(g.fecha_pago).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="inline-block bg-purple-50 text-purple-700 px-2 py-1 rounded-md text-[10px] font-black uppercase tracking-wider">
                            {g.tipo_nombre || 'Sin tipo'}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-xs text-slate-600 font-medium">{g.descripcion || '—'}</span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <span className="font-black text-orange-600 text-sm">${Number(g.cantidad).toLocaleString()}</span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => abrirEdicionGasto(g)}
                              className="p-2 text-slate-400 hover:text-indigo-600 transition bg-indigo-50 rounded-lg hover:bg-indigo-100"
                              title="Editar gasto"
                            >
                              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                            </button>
                            <button
                              onClick={() => eliminarGasto(g.id)}
                              className="p-2 text-slate-400 hover:text-rose-600 transition bg-rose-50 rounded-lg hover:bg-rose-100"
                              title="Eliminar gasto"
                            >
                              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                )}
              </table>
            </div>
          </div>
        </>
      )}

      {/* MODAL SERVICIOS */}
      {isServiciosModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md">
          <div className="bg-white w-full max-w-2xl rounded-3xl p-10 shadow-2xl relative">
            <button onClick={() => setIsServiciosModalOpen(false)} className="absolute top-8 right-8 text-slate-300 hover:text-rose-500">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-9 w-9" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
            <h2 className="text-2xl font-black mb-8 uppercase italic text-slate-800">Servicios</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8 bg-slate-50 p-6 rounded-2xl">
              <div className="md:col-span-2">
                <input type="text" value={nuevoServicio.nombre} onChange={(e) => setNuevoServicio({ ...nuevoServicio, nombre: e.target.value })} placeholder="Nombre del servicio" className="w-full p-3 rounded-xl border text-slate-900 font-bold" />
              </div>
              <input type="number" value={nuevoServicio.precio_base} onChange={(e) => setNuevoServicio({ ...nuevoServicio, precio_base: e.target.value })} placeholder="Precio" className="w-full p-3 rounded-xl border text-slate-900 font-bold" />
              <button onClick={agregarServicio} className="md:col-span-3 bg-indigo-600 text-white py-3 rounded-xl font-black uppercase">Añadir</button>
            </div>
            <div className="max-h-60 overflow-y-auto space-y-3">
              {servicios.map(s => (
                <div key={s.id} className="flex justify-between items-center p-4 border rounded-2xl">
                  <div>
                    <p className="font-black text-slate-800 uppercase text-sm">{s.nombre}</p>
                    <p className="text-xs font-bold text-indigo-600">${s.precio_base}</p>
                  </div>
                  <button onClick={() => eliminarServicio(s.id)} className="p-2 text-slate-300 hover:text-rose-500">
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL TIPOS DE GASTO */}
      {isTiposModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md">
          <div className="bg-white w-full max-w-xl rounded-3xl p-8 shadow-2xl relative">
            <button onClick={() => setIsTiposModalOpen(false)} className="absolute top-6 right-6 text-slate-300 hover:text-rose-500">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
            <h2 className="text-xl font-black mb-6 uppercase italic text-slate-800">Tipos de Gasto</h2>
            <div className="flex gap-2 mb-6">
              <input
                type="text"
                value={nuevoTipoGasto}
                onChange={(e) => setNuevoTipoGasto(e.target.value)}
                placeholder="Nombre del tipo de gasto"
                className="flex-1 p-3 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 outline-none focus:border-orange-500"
              />
              <button
                onClick={agregarTipoGasto}
                className="bg-orange-600 text-white px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-orange-700 transition"
              >
                Añadir
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto space-y-2">
              {tiposGasto.length === 0 ? (
                <p className="text-center text-slate-400 text-xs font-bold uppercase tracking-widest py-8">Sin tipos de gasto</p>
              ) : (
                tiposGasto.map(t => (
                  <div key={t.id} className="flex justify-between items-center p-3 border border-slate-200 rounded-xl hover:bg-slate-50 transition">
                    <span className="font-black text-slate-800 text-sm uppercase">{t.nombre}</span>
                    <button
                      onClick={() => eliminarTipoGasto(t.id)}
                      className="p-2 text-slate-300 hover:text-rose-500 transition"
                    >
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL NUEVO GASTO */}
      {isGastoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md">
          <div className="bg-white w-full max-w-xl rounded-3xl p-8 shadow-2xl relative">
            <button onClick={() => setIsGastoModalOpen(false)} className="absolute top-6 right-6 text-slate-300 hover:text-rose-500">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
            <h2 className="text-xl font-black mb-6 uppercase italic text-slate-800">Registrar Nuevo Gasto</h2>
            <div className="space-y-4">
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Tipo de Gasto *</label>
                <select
                  value={formGasto.tipo_gasto_id}
                  onChange={(e) => setFormGasto({ ...formGasto, tipo_gasto_id: e.target.value })}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 outline-none focus:border-orange-500"
                >
                  <option value="">Selecciona tipo...</option>
                  {tiposGasto.map(t => (
                    <option key={t.id} value={t.id}>{t.nombre}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Cantidad ($) *</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formGasto.cantidad}
                    onChange={(e) => setFormGasto({ ...formGasto, cantidad: e.target.value })}
                    placeholder="0.00"
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Fecha de Pago *</label>
                  <input
                    type="date"
                    value={formGasto.fecha_pago}
                    onChange={(e) => setFormGasto({ ...formGasto, fecha_pago: e.target.value })}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 outline-none focus:border-orange-500"
                  />
                </div>
              </div>
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Descripción</label>
                <textarea
                  value={formGasto.descripcion}
                  onChange={(e) => setFormGasto({ ...formGasto, descripcion: e.target.value })}
                  placeholder="Detalles del gasto..."
                  rows={3}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 outline-none focus:border-orange-500 resize-none"
                />
              </div>
              <button
                onClick={agregarGasto}
                className="w-full bg-orange-600 text-white py-4 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-orange-700 transition-all shadow-lg mt-2"
              >
                Registrar Gasto
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL EDITAR GASTO */}
      {isEditGastoModalOpen && gastoEditando && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md">
          <div className="bg-white w-full max-w-xl rounded-3xl p-8 shadow-2xl relative">
            <button onClick={() => {
              setIsEditGastoModalOpen(false)
              setGastoEditando(null)
            }} className="absolute top-6 right-6 text-slate-300 hover:text-rose-500">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
            <h2 className="text-xl font-black mb-2 uppercase italic text-slate-800">Editar Gasto</h2>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-6">
              Modificando gasto del {new Date(gastoEditando.fecha_pago).toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric' })}
            </p>
            <div className="space-y-4">
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Tipo de Gasto *</label>
                <select
                  value={formEditGasto.tipo_gasto_id}
                  onChange={(e) => setFormEditGasto({ ...formEditGasto, tipo_gasto_id: e.target.value })}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 outline-none focus:border-orange-500"
                >
                  <option value="">Selecciona tipo...</option>
                  {tiposGasto.map(t => (
                    <option key={t.id} value={t.id}>{t.nombre}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Cantidad ($) *</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formEditGasto.cantidad}
                    onChange={(e) => setFormEditGasto({ ...formEditGasto, cantidad: e.target.value })}
                    placeholder="0.00"
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Fecha de Pago *</label>
                  <input
                    type="date"
                    value={formEditGasto.fecha_pago}
                    onChange={(e) => setFormEditGasto({ ...formEditGasto, fecha_pago: e.target.value })}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 outline-none focus:border-orange-500"
                  />
                </div>
              </div>
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5 ml-1">Descripción</label>
                <textarea
                  value={formEditGasto.descripcion}
                  onChange={(e) => setFormEditGasto({ ...formEditGasto, descripcion: e.target.value })}
                  placeholder="Detalles del gasto..."
                  rows={3}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 outline-none focus:border-orange-500 resize-none"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => {
                    setIsEditGastoModalOpen(false)
                    setGastoEditando(null)
                  }}
                  className="flex-1 bg-slate-200 text-slate-700 py-4 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-slate-300 transition-all"
                >
                  Cancelar
                </button>
                <button
                  onClick={actualizarGasto}
                  className="flex-1 bg-orange-600 text-white py-4 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-orange-700 transition-all shadow-lg"
                >
                  Guardar Cambios
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE HISTORIAL DE ABONOS (Por Cliente) */}
      {isAbonosModalOpen && clienteAbonos && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md">
          <div className="bg-white w-full max-w-3xl rounded-3xl p-8 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button onClick={() => {
              setIsAbonosModalOpen(false)
              setClienteAbonos(null)
              setAbonosCliente([])
            }} className="absolute top-6 right-6 text-slate-300 hover:text-rose-500">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
            <div className="mb-6">
              <h2 className="text-2xl font-black mb-2 uppercase italic text-slate-800">Historial de Abonos</h2>
              <p className="text-sm font-bold text-slate-600">Cliente: <span className="text-indigo-600">{clienteAbonos.nombre}</span></p>
              <div className="flex gap-4 mt-3">
                <div className="bg-emerald-50 px-4 py-2 rounded-xl">
                  <p className="text-[10px] font-black text-emerald-600 uppercase">Total Pagado</p>
                  <p className="text-xl font-black text-emerald-700">${Number(clienteAbonos.total_pagado).toLocaleString()}</p>
                </div>
                <div className="bg-rose-50 px-4 py-2 rounded-xl">
                  <p className="text-[10px] font-black text-rose-600 uppercase">Saldo Pendiente</p>
                  <p className="text-xl font-black text-rose-700">${Number(clienteAbonos.saldo_pendiente).toLocaleString()}</p>
                </div>
              </div>
            </div>
            {abonosCliente.length === 0 ? (
              <div className="text-center py-12">
                <svg className="h-16 w-16 mx-auto text-slate-300 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p className="text-slate-400 font-bold text-sm uppercase tracking-wider">No hay abonos registrados</p>
              </div>
            ) : (
              <div className="space-y-3">
                {abonosCliente.map((abono) => (
                  <div key={abono.id} className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="bg-emerald-100 p-3 rounded-xl">
                        <svg className="h-6 w-6 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      <div>
                        <p className="font-black text-slate-800 text-sm">Folio: {abono.folio}</p>
                        <p className="text-xs text-indigo-600 font-bold mt-0.5">
                          📅 {new Date(abono.created_at).toLocaleDateString('es-MX', {
                            day: '2-digit',
                            month: 'long',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                        <p className="text-[10px] text-slate-400 font-bold uppercase mt-1">
                          Método: {abono.metodo_pago}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-black text-emerald-600">${Number(abono.monto).toLocaleString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-6 pt-6 border-t border-slate-200">
              <button
                onClick={() => {
                  setIsAbonosModalOpen(false)
                  setClienteAbonos(null)
                  setAbonosCliente([])
                }}
                className="w-full bg-slate-900 text-white py-3 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-slate-700 transition"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}