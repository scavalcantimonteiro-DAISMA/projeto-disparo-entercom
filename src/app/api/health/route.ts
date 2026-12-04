import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "disparo-campanhas-entercom",
    timestamp: new Date().toISOString(),
  });
}
