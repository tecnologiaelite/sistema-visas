// app/recepcion/pagos/page.tsx
import { createClient } from '@/utils/supabase/server';
import { redirect } from 'next/navigation';

export default async function RegistroPagos() {
  const supabase = await createClient();

  // Traemos los clientes que aún tienen saldo pendiente
  const { data: clientes } = await supabase
    .from('clientes')
    .select('id, nombre, saldo_pendiente')
    .gt('saldo_pendiente', 0);

  async function registrarAbono(formData: FormData) {
    'use server'
    const supabase = await createClient();
    
    const pago = {
      cliente_id: formData.get('cliente_id'),
      monto: parseFloat(formData.get('monto') as string),
      metodo_pago: formData.get('metodo'),
      fecha_pago: new Date().toISOString(),
    };

    const { error } = await supabase.from('pagos').insert([pago]);

    if (error) {
      console.error("Error al registrar pago:", error.message);
      return;
    }

    // Redirigir a la lista de clientes para ver el saldo actualizado
    redirect('/recepcion');
  }

  return (
    <div className="p-10 max-w-lg mx-auto bg-white shadow-xl rounded-2xl border border-gray-100">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Registrar Abono / Pago</h1>
      
      <form action={registrarAbono} className="flex flex-col gap-5">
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