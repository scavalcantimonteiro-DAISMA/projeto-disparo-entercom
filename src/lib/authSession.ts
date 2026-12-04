export const SESSION_COOKIE_NAME = "entercom_disparo_session";

const AUTH_SECRET =
  process.env.AUTH_SECRET || "scm-tech-entercom-disparo-campanhas-2026-secret";

export interface SessionPayload {
  user: string;
  exp: number;
}

async function hmacSign(data: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(AUTH_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(data));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function createSessionToken(user: string): Promise<string> {
  const payload: SessionPayload = {
    user,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7 dias
  };
  const data = btoa(JSON.stringify(payload));
  const sig = await hmacSign(data);
  return `${data}.${sig}`;
}

export async function verifySessionToken(
  token?: string
): Promise<SessionPayload | null> {
  if (!token || !token.includes(".")) return null;
  try {
    const [data, sig] = token.split(".");
    if (!data || !sig) return null;
    const expected = await hmacSign(data);
    if (sig !== expected) return null;
    const payload = JSON.parse(atob(data)) as SessionPayload;
    if (!payload.user || !payload.exp || payload.exp < Date.now()) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}
