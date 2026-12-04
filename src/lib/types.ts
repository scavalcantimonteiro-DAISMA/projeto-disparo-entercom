export type CampanhaId = "SKY" | "FIBRA" | "NOVA_PARABOLICA";

export interface CampanhaConfig {
  id: CampanhaId;
  nome: string;
  imagemBase64: string | null;
  imagemNome: string | null;
  legenda: string;
  atualizadoEm: string | null;
}

export const DEFAULT_CAMPAIGNS: Record<CampanhaId, CampanhaConfig> = {
  SKY: {
    id: "SKY",
    nome: "Campanha SKY",
    imagemBase64: null,
    imagemNome: null,
    legenda: "",
    atualizadoEm: null,
  },
  FIBRA: {
    id: "FIBRA",
    nome: "Campanha FIBRA",
    imagemBase64: null,
    imagemNome: null,
    legenda: "",
    atualizadoEm: null,
  },
  NOVA_PARABOLICA: {
    id: "NOVA_PARABOLICA",
    nome: "Campanha Nova Parabólica",
    imagemBase64: null,
    imagemNome: null,
    legenda: "",
    atualizadoEm: null,
  },
};

export type StatusContatoDisparo =
  | "PENDENTE"
  | "ENVIADO"
  | "SEM_WHATSAPP"
  | "ERRO";

export interface ContatoDisparo {
  id: string;
  original: string;
  normalizado: string;
  status: StatusContatoDisparo;
  erroDetalhe?: string;
  enviadoEm?: string;
}

export interface ResultadoImportacaoContatos {
  contatos: ContatoDisparo[];
  totalLinhasLidas: number;
  totalValidos: number;
  duplicadosRemovidos: number;
  invalidosRemovidos: number;
  arquivoNome: string;
}

export type EstadoFilaDisparo =
  | "OCIOSO"
  | "RODANDO"
  | "PAUSADO"
  | "CONCLUIDO"
  | "CANCELADO";

export interface AntiBanConfig {
  delayMinSeg: number;
  delayMaxSeg: number;
  pausaLoteQtd: number;
  pausaLoteSeg: number;
}

export interface DisparoJobStatus {
  id: string;
  campanhaId: CampanhaId;
  campanhaNome: string;
  estado: EstadoFilaDisparo;
  total: number;
  processados: number;
  enviados: number;
  semWhatsapp: number;
  erros: number;
  iniciadoEm: string;
  atualizadoEm: string;
  finalizadoEm?: string;
  antiBan: AntiBanConfig;
  mensagemStatus: string;
  contatos: ContatoDisparo[];
}

export interface HistoricoCampanhaItem {
  id: string;
  campanhaId: CampanhaId;
  campanhaNome: string;
  iniciadoEm: string;
  finalizadoEm: string;
  total: number;
  enviados: number;
  semWhatsapp: number;
  erros: number;
}
