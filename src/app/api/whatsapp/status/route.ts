import { NextResponse } from "next/server";
import { obterStatusWhatsApp } from "@/lib/whatsappCampaignService";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const status = obterStatusWhatsApp();
    return NextResponse.json({ sucesso: true, ...status });
  } catch (err: any) {
    return NextResponse.json(
      { sucesso: false, erro: err?.message || "Erro ao consultar status." },
      { status: 500 }
    );
  }
}
