import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getSession } from '@/utils/auth';
import { createAdminClient } from '@/utils/supabase/admin';
import { createMovementRequest } from '@/utils/movement-authorizations';

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || (session.rol !== 'recepcion' && session.rol !== 'admin')) {
    return NextResponse.json({ success: false, error: 'Se requiere una sesión de recepción.' }, { status: 401 });
  }

  let body: { clienteId?: unknown; monto?: unknown; metodoPago?: unknown };
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return NextResponse.json({ success: false, error: 'El cuerpo de la solicitud no es válido.' }, { status: 400 });
    }
    body = parsed as { clienteId?: unknown; monto?: unknown; metodoPago?: unknown };
  } catch {
    return NextResponse.json({ success: false, error: 'El cuerpo de la solicitud no es JSON válido.' }, { status: 400 });
  }

  const clienteId = typeof body.clienteId === 'string' ? body.clienteId.trim() : '';
  const monto = typeof body.monto === 'number' ? body.monto : Number(body.monto);
  const metodoPago = typeof body.metodoPago === 'string' ? body.metodoPago : 'Efectivo';
  const metodosPermitidos = ['Efectivo', 'Tarjeta', 'Transferencia', 'Cheque'];

  if (!clienteId || !Number.isFinite(monto) || monto <= 0 || !metodosPermitidos.includes(metodoPago)) {
    return NextResponse.json({ success: false, error: 'Datos inválidos' }, { status: 400 });
  }

  const supabase = createAdminClient();
  const { data: cliente, error: errorCliente } = await supabase
      .from('clientes')
      .select('id, nombre')
      .eq('id', clienteId)
      .maybeSingle();

  if (errorCliente) {
    console.error('Error al consultar cliente para abono:', errorCliente.message);
    return NextResponse.json({ success: false, error: 'No se pudo consultar el cliente.' }, { status: 500 });
  }
  if (!cliente) {
    return NextResponse.json({ success: false, error: 'Cliente no encontrado' }, { status: 404 });
  }

  try {
    const authorizationRequestId = await createMovementRequest(
      session,
      'abono',
      { clienteId, monto, metodoPago },
      { cliente: cliente.nombre, monto, metodoPago },
    );
    revalidatePath('/recepcion');
    revalidatePath('/admin/autorizaciones');
    return NextResponse.json({ success: true, authorizationRequestId }, { status: 202 });
  } catch (error) {
    console.error('Error al solicitar autorización para abono:', error);
    return NextResponse.json(
      { success: false, error: 'No se pudo crear la solicitud de autorización.' },
      { status: 500 },
    );
  }
}