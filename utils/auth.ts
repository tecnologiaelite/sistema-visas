import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const KEY = new TextEncoder().encode("tu_clave_secreta_super_segura");

export async function encrypt(payload: any) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(KEY);
}

export async function decrypt(input: string): Promise<any> {
  const { payload } = await jwtVerify(input, KEY, { algorithms: ["HS256"] });
  return payload;
}

export async function getSession() {
  const session = (await cookies()).get("session")?.value;
  if (!session) return null;
  return await decrypt(session);
}