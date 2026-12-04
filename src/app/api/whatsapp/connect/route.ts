import { NextResponse } from "next/server";
import {
  conectarWhatsApp,
  obterStatusWhatsApp,
} from "@/lib/whatsappCampaignService";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const forcarNovoQR = Boolean(body?.forcarNovoQR);
    await conectarWhatsApp(forcarNovoQR);
    const status = obterStatusWhatsApp();
    return NextResponse.json({ sucesso: true, ...status });
  } catch (err: any) {
    return NextResponse.json(
      { sucesso: false, erro: err?.message || "Erro ao conectar WhatsApp." },
      { status: 500 }
    );
  }
}
