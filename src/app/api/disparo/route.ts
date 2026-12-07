import { NextResponse } from "next/server";
import { loadCampaigns, loadHistory } from "@/lib/campaignStore";
import {
  cancelarDisparo,
  iniciarDisparoCampanha,
  obterStatusDisparo,
  pausarDisparo,
  retomarDisparo,
} from "@/lib/whatsappCampaignService";
import { CampanhaId } from "@/lib/types";
import { sendScmTelemetry } from "@/lib/scmTelemetry";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const job = obterStatusDisparo();
    const history = loadHistory();
    return NextResponse.json({ sucesso: true, job, history });
  } catch (err: any) {
    return NextResponse.json(
      { sucesso: false, erro: err?.message || "Erro ao consultar disparo." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const action = String(body?.action || "start");

    if (action === "pause") {
      const job = pausarDisparo();
      sendScmTelemetry({ event: "disparo_pausado", path: "/api/disparo" });
      return NextResponse.json({ sucesso: true, job });
    }
    if (action === "resume") {
      const job = retomarDisparo();
      sendScmTelemetry({ event: "disparo_retomado", path: "/api/disparo" });
      return NextResponse.json({ sucesso: true, job });
    }
    if (action === "cancel") {
      const job = cancelarDisparo();
      sendScmTelemetry({ event: "disparo_cancelado", path: "/api/disparo" });
      return NextResponse.json({ sucesso: true, job });
    }

    // action === "start"
    sendScmTelemetry({
      event: "disparo_iniciado",
      detail: `Campanha ${String(body?.campanhaId || body?.id || "")}`,
      path: "/api/disparo",
    });
    const campanhaId = body?.campanhaId as CampanhaId;
    const campaigns = loadCampaigns();
    const camp = campaigns[campanhaId];
    if (!camp) {
      return NextResponse.json(
        { sucesso: false, erro: "Campanha não encontrada." },
        { status: 400 }
      );
    }

    const imagemBase64 = body?.imagemBase64 || camp.imagemBase64;
    const legenda =
      body?.legenda !== undefined ? String(body.legenda) : camp.legenda;

    if (!imagemBase64) {
      return NextResponse.json(
        {
          sucesso: false,
          erro: `Carregue uma imagem para a ${camp.nome} antes de disparar.`,
        },
        { status: 400 }
      );
    }

    const contatos = Array.isArray(body?.contatos) ? body.contatos : [];
    if (contatos.length === 0) {
      return NextResponse.json(
        {
          sucesso: false,
          erro: "Carregue uma planilha de contatos válida antes de disparar.",
        },
        { status: 400 }
      );
    }

    const antiBan = {
      delayMinSeg: Math.max(3, Number(body?.antiBan?.delayMinSeg) || 8),
      delayMaxSeg: Math.max(5, Number(body?.antiBan?.delayMaxSeg) || 18),
      pausaLoteQtd: Math.max(0, Number(body?.antiBan?.pausaLoteQtd) || 20),
      pausaLoteSeg: Math.max(10, Number(body?.antiBan?.pausaLoteSeg) || 45),
    };

    const job = await iniciarDisparoCampanha({
      campanhaId,
      campanhaNome: camp.nome,
      imagemBase64,
      legenda,
      contatos,
      antiBan,
    });

    return NextResponse.json({ sucesso: true, job });
  } catch (err: any) {
    return NextResponse.json(
      { sucesso: false, erro: err?.message || "Erro ao controlar disparo." },
      { status: 400 }
    );
  }
}
