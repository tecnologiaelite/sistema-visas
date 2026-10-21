import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { createAdminClient } from "@/utils/supabase/admin";
import { getSession, type SessionPayload } from "@/utils/auth";

export type MovementOperation = "abono" | "pago" | "editar_cliente" | "eliminar_cliente";

export interface MovementRequest {
  id: string;
  operation: MovementOperation;
  summary: Record<string, unknown>;
  status: "pending" | "approved" | "rejected";
  created_at: string;
  expires_at: string | null;
  token_expired?: boolean;
  requested_by?: string;
  requested_by_name?: string;
}

export async function requireReceptionSession(): Promise<SessionPayload> {
  const session = await getSession();
  if (!session || (session.rol !== "recepcion" && session.rol !== "admin")) {
    throw new Error("Se requiere una sesión de recepción o administración para solicitar esta autorización.");
  }
  return session;
}

export async function requireAdminSession(): Promise<SessionPayload> {
  const session = await getSession();
  if (!session || session.rol !== "admin") {
    throw new Error("Se requiere una sesión de administrador para gestionar autorizaciones.");
  }
  return session;
}

export async function createMovementRequest(
  session: SessionPayload,
  operation: MovementOperation,
  payload: Record<string, unknown>,
  summary: Record<string, unknown>,
) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("movement_authorizations")
    .insert({
      operation,
      requested_by: session.id,
      requested_by_name: session.nombre,
      payload,
      summary,
    })
    .select("id")
    .single();

  if (error) {
    console.error("Error al crear solicitud de autorización:", error.message);
    throw new Error("No se pudo crear la solicitud de autorización.");
  }

  return data.id as string;
}

export async function getReceptionMovementRequests(): Promise<MovementRequest[]> {
  const session = await requireReceptionSession();
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("movement_authorizations")
    .select("id, operation, summary, status, created_at, expires_at")
    .eq("requested_by", session.id)
    .in("status", ["pending", "approved", "rejected"])
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error al consultar solicitudes de recepción:", error.message);
    throw new Error("No se pudieron consultar las solicitudes de autorización.");
  }

  return (data || []) as MovementRequest[];
}

export async function getAdminMovementRequests(): Promise<MovementRequest[]> {
  await requireAdminSession();
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("movement_authorizations")
    .select("id, operation, summary, status, created_at, expires_at, requested_by, requested_by_name")
    .in("status", ["pending", "approved"])
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error al consultar solicitudes de autorización:", error.message);
    throw new Error("No se pudieron consultar las solicitudes de autorización.");
  }

  return (data || []).map((request) => ({
    ...request,
    token_expired: !request.expires_at || Date.parse(request.expires_at) <= Date.now(),
  })) as MovementRequest[];
}

export function hashMovementToken(token: string) {
  const normalized = token.trim().replace(/[-\s]/g, "").toLowerCase();
  if (!/^[a-f0-9]{24}$/.test(normalized)) {
    throw new Error("El token debe contener 24 caracteres hexadecimales.");
  }
  return createHash("sha256").update(normalized).digest("hex");
}

export function generateMovementToken() {
  const token = randomBytes(12).toString("hex").toUpperCase();
  return {
    value: token.match(/.{1,4}/g)?.join("-") || token,
    hash: createHash("sha256").update(token.toLowerCase()).digest("hex"),
  };
}
