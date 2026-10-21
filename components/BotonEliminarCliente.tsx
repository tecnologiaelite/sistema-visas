'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface BotonEliminarClienteProps {
  clienteId: string;
  clienteNombre: string;
  action: (formData: FormData) => Promise<{ success: boolean; error?: string; authorizationRequestId?: string }>;
}

export default function BotonEliminarCliente({ 
  clienteId, 
  clienteNombre, 
  action 
}: BotonEliminarClienteProps) {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);

  const handleSubmit = async (formData: FormData) => {
    const confirmacion = confirm(
      `¿Estás seguro de que deseas eliminar permanentemente el expediente de "${clienteNombre}"?\n\nEsta acción no se puede deshacer.`
    );
    
    if (!confirmacion) return;

    setIsPending(true);
    try {
      const result = await action(formData);
      if (!result.success) {
        alert(result.error || 'No se pudo crear la solicitud de autorización.');
        return;
      }
      alert('Solicitud enviada al administrador. El expediente no se eliminará hasta que la operación sea autorizada.');
      router.refresh();
    } catch (error) {
      console.error("Error al eliminar:", error);
      alert("Ocurrió un error al solicitar la autorización del expediente.");
    } finally {
      setIsPending(false);
    }
  };

  return (
    <form action={handleSubmit}>
      <input type="hidden" name="cliente_id" value={clienteId} />
      <button
        type="submit"
        disabled={isPending}
        className="inline-flex p-2.5 bg-rose-50 text-rose-600 rounded-xl hover:bg-rose-600 hover:text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        title="Eliminar expediente"
      >
        {isPending ? (
          <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        ) : (
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        )}
      </button>
    </form>
  );
}