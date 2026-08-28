// components/SearchInput.tsx
'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useState, useEffect } from 'react'

export default function SearchInput({ defaultValue }: { defaultValue: string }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [value, setValue] = useState(defaultValue)

  useEffect(() => {
    // Debounce de 500ms para no saturar el enrutador al escribir
    const timer = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString())
      if (value) {
        params.set('q', value)
      } else {
        params.delete('q')
      }
      router.replace(`${pathname}?${params.toString()}`, { scroll: false })
    }, 500)

    return () => clearTimeout(timer)
  }, [value, pathname, router, searchParams])

  return (
    <div className="relative w-full">
      <input
        type="text"
        placeholder="Buscar por nombre o cel..."
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="w-full border-2 border-slate-100 pl-11 pr-4 py-4 rounded-2xl shadow-sm focus:border-indigo-500 outline-none bg-white font-bold text-sm transition-all"
      />
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-slate-300 absolute left-4 top-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
      </svg>
    </div>
  )
}