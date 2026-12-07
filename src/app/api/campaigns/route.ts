import { NextResponse } from "next/server";
import { loadCampaigns, saveCampaign } from "@/lib/campaignStore";
import { CampanhaId } from "@/lib/types";
import { sendScmTelemetry } from "@/lib/scmTelemetry";

export const dynamic = "force-dynamic";

const VALID_IDS: CampanhaId[] = ["SKY", "FIBRA", "NOVA_PARABOLICA"];

export async function GET() {
  try {
    const campaigns = loadCampaigns();
    return NextResponse.json({ sucesso: true, campaigns });
  } catch (err: any) {
    return NextResponse.json(
      { sucesso: false, erro: err?.message || "Erro ao carregar campanhas." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const id = body?.id as CampanhaId;

    if (!VALID_IDS.includes(id)) {
      return NextResponse.json(
        { sucesso: false, erro: "Campanha inválida." },
        { status: 400 }
      );
    }

    const updated = saveCampaign(id, {
      imagemBase64:
        body.imagemBase64 !== undefined ? body.imagemBase64 : undefined,
      imagemNome: body.imagemNome !== undefined ? body.imagemNome : undefined,
      legenda: body.legenda !== undefined ? String(body.legenda) : undefined,
    });

    sendScmTelemetry({
      event: "edicao_campanha",
      detail: `Campanha ${id} atualizada`,
      path: "/api/campaigns",
    });

    return NextResponse.json({ sucesso: true, campaign: updated });
  } catch (err: any) {
    return NextResponse.json(
      { sucesso: false, erro: err?.message || "Erro ao salvar campanha." },
      { status: 500 }
    );
  }
}
