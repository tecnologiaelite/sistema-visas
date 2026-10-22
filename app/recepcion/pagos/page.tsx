// app/recepcion/pagos/page.tsx
import { createClient } from '@/utils/supabase/server';
import { redirect } from 'next/navigation';
import { registrarPago } from '@/app/recepcion/actions';
import { getSession } from '@/utils/auth';

interface RegistroPagosProps {
  searchParams: Promise<{ error?: string; registrado?: string }>;
}

export default async function RegistroPagos({ searchParams }: RegistroPagosProps) {
  const session = await getSession();
  if (!session || (session.rol !== 'recepcion' && session.rol !== 'admin')) redirect('/login');

  const supabase = await createClient();
  const sParams = await searchParams;

  // Traemos los clientes que aún tienen saldo pendiente
  const { data: clientes } = await supabase
    .from('clientes')
    .select('id, nombre, saldo_pendiente')
    .gt('saldo_pendiente', 0);

  async function guardarPago(formData: FormData) {
    'use server'
    const result = await registrarPago(formData);
    if (!result.success) {
      redirect(`/recepcion/pagos?error=${encodeURIComponent(result.error || 'No se pudo registrar el pago.')}`);
    }
    redirect('/recepcion/pagos?registrado=1');
  }

  return (
    <div className="p-10 max-w-lg mx-auto bg-white shadow-xl rounded-2xl border border-gray-100">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Registrar Abono / Pago</h1>
      {sParams.registrado && (
        <p role="status" className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm font-bold text-emerald-800">
          Pago registrado correctamente.
        </p>
      )}
      {sParams.error && (
        <p role="alert" className="mb-4 rounded-lg bg-rose-50 p-3 text-sm font-bold text-rose-700">
          {sParams.error}
        </p>
      )}
      <form action={guardarPago} className="flex flex-col gap-5">
        <div>
          <label className="block text-sm font-bold text-gray-600 mb-2">Seleccionar Cliente</label>
          <select name="cliente_id" className="w-full border p-3 rounded-lg bg-gray-50 shadow-sm" required>
            <option value="">-- Selecciona un cliente --</option>
            {clientes?.map(c => (
              <option key={c.id} value={c.id}>
                {c.nombre} (Debe: ${c.saldo_pendiente})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-bold text-gray-600 mb-2">Monto a Pagar</label>
          <div className="relative">
            <span className="absolute left-3 top-3 text-gray-400">$</span>
            <input 
              name="monto" 
              type="number" 
              step="0.01"
              className="w-full border p-3 pl-8 rounded-lg focus:border-green-500 outline-none" 
              placeholder="0.00" 
              required 
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-bold text-gray-600 mb-2">Método de Pago</label>
          <select name="metodo" className="w-full border p-3 rounded-lg bg-gray-50">
            <option value="Efectivo">Efectivo</option>
            <option value="Transferencia">Transferencia</option>
            <option value="Tarjeta">Tarjeta Débito/Crédito</option>
          </select>
        </div>

        <button type="submit" className="bg-green-600 text-white py-3 rounded-lg font-bold hover:bg-green-700 transition shadow-lg">
          Confirmar Pago
        </button>
      </form>
    </div>
  );
}