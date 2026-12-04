import { NextResponse } from "next/server";
import { desconectarWhatsApp } from "@/lib/whatsappCampaignService";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const limparSessao = body?.limparSessao !== false;
    await desconectarWhatsApp(limparSessao);
    return NextResponse.json({ sucesso: true });
  } catch (err: any) {
    return NextResponse.json(
      { sucesso: false, erro: err?.message || "Erro ao desconectar." },
      { status: 500 }
    );
  }
}
