<<<<<<< HEAD
'use client';

interface BotonEliminarClienteProps {
  clienteId: string;
  clienteNombre: string;
  action: (formData: FormData) => void;
}

export default function BotonEliminarCliente({ clienteId, clienteNombre, action }: BotonEliminarClienteProps) {
  return (
    <form 
      action={action}
      onSubmit={(e) => {
        if (!confirm(`¿Estás seguro de eliminar el expediente de "${clienteNombre}"?\n\nEsta acción no se puede deshacer.`)) {
          e.preventDefault();
        }
      }}
    >
      <input type="hidden" name="cliente_id" value={clienteId} />
      <button
        type="submit"
        title="Eliminar expediente"
        className="group flex items-center justify-center w-9 h-9 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-600 hover:text-white hover:border-rose-600 transition-all shadow-sm hover:shadow-md"
      >
        <svg 
          xmlns="http://www.w3.org/2000/svg" 
          className="w-4 h-4" 
          viewBox="0 0 24 24" 
          fill="none" 
          stroke="currentColor" 
          strokeWidth="2.2" 
          strokeLinecap="round" 
          strokeLinejoin="round"
        >
          <path d="M3 6h18" />
          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
          <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          <line x1="10" y1="11" x2="10" y2="17" />
          <line x1="14" y1="11" x2="14" y2="17" />
        </svg>
      </button>
    </form>
  );
=======
'use client';

interface BotonEliminarClienteProps {
  clienteId: string;
  clienteNombre: string;
  action: (formData: FormData) => void;
}

export default function BotonEliminarCliente({ clienteId, clienteNombre, action }: BotonEliminarClienteProps) {
  return (
    <form 
      action={action}
      onSubmit={(e) => {
        if (!confirm(`¿Estás seguro de eliminar el expediente de "${clienteNombre}"?\n\nEsta acción no se puede deshacer.`)) {
          e.preventDefault();
        }
      }}
    >
      <input type="hidden" name="cliente_id" value={clienteId} />
      <button
        type="submit"
        title="Eliminar expediente"
        className="group flex items-center justify-center w-9 h-9 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-600 hover:text-white hover:border-rose-600 transition-all shadow-sm hover:shadow-md"
      >
        <svg 
          xmlns="http://www.w3.org/2000/svg" 
          className="w-4 h-4" 
          viewBox="0 0 24 24" 
          fill="none" 
          stroke="currentColor" 
          strokeWidth="2.2" 
          strokeLinecap="round" 
          strokeLinejoin="round"
        >
          <path d="M3 6h18" />
          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
          <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          <line x1="10" y1="11" x2="10" y2="17" />
          <line x1="14" y1="11" x2="14" y2="17" />
        </svg>
      </button>
    </form>
  );
>>>>>>> 79ce42c89c32ad37feb3b7db779b4076635e78da
}