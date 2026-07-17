'use client'

import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { useState, useEffect } from 'react'

export default function FiltroFaltaCita() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const [checked, setChecked] = useState(searchParams.get('falta_cita') === 'true')

  useEffect(() => {
    const params = new URLSearchParams(searchParams.toString())
    if (checked) {
      params.set('falta_cita', 'true')
    } else {
      params.delete('falta_cita')
    }
    router.push(`${pathname}?${params.toString()}`)
  }, [checked])

  return (
    <div className="md:col-span-1 flex items-center gap-2 bg-amber-50 border border-amber-200 p-3 rounded-xl">
      <input 
        type="checkbox" 
        id="faltaCita"
        checked={checked}
        onChange={(e) => setChecked(e.target.checked)}
        className="w-4 h-4 text-amber-600 rounded focus:ring-amber-500"
      />
      <label htmlFor="faltaCita" className="text-[10px] font-black text-amber-800 uppercase tracking-wider cursor-pointer">
        Falta Cita
      </label>
    </div>
  )
}