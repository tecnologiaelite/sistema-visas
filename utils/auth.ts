import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import { cookies } from "next/headers";

export type SessionRole = "admin" | "recepcion" | "asesor";

export interface SessionPayload extends JWTPayload {
  id: string;
  rol: SessionRole;
  nombre: string;
}

function getKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET debe estar configurada y contener al menos 32 caracteres.");
  }
  return new TextEncoder().encode(secret);
}

export async function encrypt(payload: SessionPayload) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(getKey());
}

export async function decrypt(input: string): Promise<SessionPayload> {
  const { payload } = await jwtVerify(input, getKey(), { algorithms: ["HS256"] });
  if (
    typeof payload.id !== "string" ||
    typeof payload.nombre !== "string" ||
    !["admin", "recepcion", "asesor"].includes(String(payload.rol))
  ) {
    throw new Error("La sesión no contiene datos válidos.");
  }
  return payload as SessionPayload;
}

export async function getSession() {
  const session = (await cookies()).get("session")?.value;
  if (!session) return null;
  try {
    return await decrypt(session);
  } catch {
    return null;
  }
}