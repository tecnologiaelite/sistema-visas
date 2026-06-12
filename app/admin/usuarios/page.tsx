'use client'

import { useState, useEffect } from 'react'
import { registrarUsuario, eliminarUsuario, actualizarUsuario, obtenerUsuarios } from './actions'
import { useRouter } from 'next/navigation'

export default function UsuariosPage() {
  const [usuarios, setUsuarios] = useState<any[]>([])
  const [isOpen, setIsOpen] = useState(false)
  const [editMode, setEditMode] = useState(false)
  const [currentUser, setCurrentUser] = useState<any>(null)
  const router = useRouter()

  // Cargar usuarios al iniciar
  useEffect(() => {
    fetchUsuarios()
  }, [])

  async function fetchUsuarios() {
    const data = await obtenerUsuarios()
    setUsuarios(data || [])
  }

  async function handleSubmit(formData: FormData) {
    let result;
    if (editMode && currentUser) {
      result = await actualizarUsuario(currentUser.id, formData)
    } else {
      result = await registrarUsuario(formData)
    }

    if (result?.success) {
      setIsOpen(false)
      setEditMode(false)
      setCurrentUser(null)
      fetchUsuarios()
    }
  }

  async function handleEliminar(id: string, nombre: string) {
    if (confirm(`¿Estás seguro de eliminar a ${nombre}? Esta acción no se puede deshacer.`)) {
      const result = await eliminarUsuario(id)
      if (result.success) fetchUsuarios()
    }
  }

  function abrirEdicion(user: any) {
    setCurrentUser(user)
    setEditMode(true)
    setIsOpen(true)
  }

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-10">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tighter">Personal</h1>
          <p className="text-slate-500 font-medium">Control de acceso al sistema</p>
        </div>
        
        <button 
          onClick={() => { setEditMode(false); setCurrentUser(null); setIsOpen(true); }}
          className="bg-blue-600 text-white px-8 py-4 rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-xl shadow-blue-100 flex items-center gap-2 active:scale-95"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
          </svg>
          Registrar Nuevo
        </button>
      </div>

      {/* TABLA DE USUARIOS */}
      <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead className="bg-slate-50/50 border-b border-slate-100">
            <tr>
              <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Nombre y Usuario</th>
              <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Rol</th>
              <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {usuarios.map((user) => (
              <tr key={user.id} className="hover:bg-slate-50/30 transition-colors group">
                <td className="px-8 py-5">
                  <div className="font-bold text-slate-800 text-lg">{user.nombre}</div>
                  <div className="text-slate-400 text-sm font-medium">@{user.username}</div>
                </td>
                <td className="px-8 py-5">
                  <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter border ${
                    user.rol === 'admin' ? 'bg-purple-50 text-purple-600 border-purple-100' : 
                    user.rol === 'recepcion' ? 'bg-orange-50 text-orange-600 border-orange-100' : 'bg-blue-50 text-blue-600 border-blue-100'
                  }`}>
                    {user.rol}
                  </span>
                </td>
                <td className="px-8 py-5 text-right">
                  <div className="flex justify-end gap-2">
                    <button onClick={() => abrirEdicion(user)} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                      </svg>
                    </button>
                    <button onClick={() => handleEliminar(user.id, user.nombre)} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* MODAL (CREAR / EDITAR) */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-10">
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-3xl font-black text-slate-800 leading-tight">
                  {editMode ? 'Editar Personal' : 'Nuevo Personal'}
                </h2>
                <button onClick={() => setIsOpen(false)} className="text-slate-300 hover:text-slate-600 transition p-2">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <form action={handleSubmit} className="space-y-5">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Nombre Completo</label>
                  <input name="nombre" defaultValue={currentUser?.nombre} type="text" className="w-full border border-slate-200 p-4 rounded-2xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm font-medium" placeholder="Ej. Alejandra Silva" required />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">ID Usuario</label>
                    <input name="username" defaultValue={currentUser?.username} type="text" className="w-full border border-slate-200 p-4 rounded-2xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm font-medium" placeholder="ale.silva" required />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Contraseña</label>
                    <input name="password" defaultValue={currentUser?.password} type="text" className="w-full border border-slate-200 p-4 rounded-2xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm font-medium" placeholder="••••••" required />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Rol Asignado</label>
                  <select name="rol" defaultValue={currentUser?.rol || 'asesor'} className="w-full border border-slate-200 p-4 rounded-2xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm font-black text-slate-700" required>
                    <option value="recepcion">Recepcionista</option>
                    <option value="asesor">Asesor de Visas</option>
                    <option value="admin">Administrador</option>
                  </select>
                </div>

                <button type="submit" className="w-full bg-slate-900 text-white py-5 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-blue-600 transition-all shadow-xl active:scale-95 mt-4">
                  {editMode ? 'Guardar Cambios' : 'Confirmar Registro'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}