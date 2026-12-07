import { NextResponse } from "next/server";
import {
  createSessionToken,
  SESSION_COOKIE_NAME,
} from "@/lib/authSession";
import { sendScmTelemetry } from "@/lib/scmTelemetry";

export const dynamic = "force-dynamic";

const VALID_USER = process.env.APP_LOGIN_USER || "Enter.com";
const VALID_PASS = process.env.APP_LOGIN_PASS || "Enter.com@";

export async function POST(req: Request) {
  try {
    const { login, senha } = await req.json();

    if (
      String(login || "").trim() !== VALID_USER ||
      String(senha || "") !== VALID_PASS
    ) {
      return NextResponse.json(
        { sucesso: false, erro: "Login ou senha inválidos." },
        { status: 401 }
      );
    }

    const token = await createSessionToken(VALID_USER);
    sendScmTelemetry({ event: "login", user: VALID_USER, path: "/api/auth" });
    const res = NextResponse.json({ sucesso: true, user: VALID_USER });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });
    return res;
  } catch (err: any) {
    return NextResponse.json(
      { sucesso: false, erro: err?.message || "Erro na autenticação." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ sucesso: true });
  res.cookies.delete(SESSION_COOKIE_NAME);
  return res;
}
