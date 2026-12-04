import * as XLSX from "xlsx";
import { ContatoDisparo, ResultadoImportacaoContatos } from "./types";
import { normalizarTelefoneWhatsApp } from "./phoneUtils";

/**
 * Lê planilha (.xlsx, .xls, .csv) contendo apenas números de contato
 * e retorna contatos válidos, normalizados e sem duplicidade.
 */
export async function importarPlanilhaContatos(
  file: File
): Promise<ResultadoImportacaoContatos> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array", raw: false });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new Error("A planilha não possui abas válidas.");
  }

  const sheet = workbook.Sheets[sheetName];
  const rows: any[][] = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    defval: "",
    raw: false,
  });

  if (!rows || rows.length === 0) {
    throw new Error("A planilha está vazia.");
  }

  const contatos: ContatoDisparo[] = [];
  const vistos = new Set<string>();
  let totalLinhasLidas = 0;
  let duplicadosRemovidos = 0;
  let invalidosRemovidos = 0;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (!Array.isArray(row)) continue;

    // Pega a primeira célula não vazia da linha (suporta coluna A ou qualquer coluna única)
    const celula = row.find(
      (c) => c !== null && c !== undefined && String(c).trim() !== ""
    );
    if (celula === undefined) continue;

    const bruto = String(celula).trim();
    // Ignora cabeçalhos comuns na primeira linha
    if (
      i === 0 &&
      /^(telefone|contato|celular|whatsapp|numero|número|fone)/i.test(bruto)
    ) {
      continue;
    }

    totalLinhasLidas++;
    const normalizado = normalizarTelefoneWhatsApp(bruto);
    if (!normalizado) {
      invalidosRemovidos++;
      continue;
    }

    if (vistos.has(normalizado)) {
      duplicadosRemovidos++;
      continue;
    }

    vistos.add(normalizado);
    contatos.push({
      id: `${normalizado}_${contatos.length + 1}`,
      original: bruto,
      normalizado,
      status: "PENDENTE",
    });
  }

  return {
    contatos,
    totalLinhasLidas,
    totalValidos: contatos.length,
    duplicadosRemovidos,
    invalidosRemovidos,
    arquivoNome: file.name,
  };
}

/**
 * Gera e baixa a planilha modelo (base) com exemplos de preenchimento de números
 */
export function baixarPlanilhaBaseContatos() {
  const dados = [
    ["CONTATO"],
    ["84999998888"],
    ["(84) 98888-7777"],
    ["5584999996666"],
    ["81987654321"],
  ];

  const ws = XLSX.utils.aoa_to_sheet(dados);
  ws["!cols"] = [{ wch: 24 }];

  // Aba secundária com instruções rápidas
  const instrucoes = [
    ["INSTRUÇÕES DE PREENCHIMENTO — DISPARO DE CAMPANHAS"],
    [""],
    ["1. Preencha apenas 1 número de telefone por linha na coluna A da aba 'Contatos'."],
    ["2. Pode colocar com DDD (ex: 84999998888), formatado (ex: (84) 98888-7777) ou com 55 (ex: 5584999996666)."],
    ["3. O sistema remove números repetidos automaticamente e verifica quais possuem WhatsApp."],
    ["4. Apague os números de exemplo da aba 'Contatos' antes de subir sua lista oficial."],
  ];
  const wsInfo = XLSX.utils.aoa_to_sheet(instrucoes);
  wsInfo["!cols"] = [{ wch: 90 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Contatos");
  XLSX.utils.book_append_sheet(wb, wsInfo, "Como Preencher");

  XLSX.writeFile(wb, "planilha_base_contatos_entercom.xlsx");
}

/**
 * Exporta o relatório completo do disparo em Excel (.xlsx), incluindo aba separada de números sem WhatsApp
 */
export function exportarRelatorioDisparoExcel(
  contatos: ContatoDisparo[],
  campanhaNome: string
) {
  const resumoLinhas = [
    ["RELATÓRIO DE DISPARO DE CAMPANHA"],
    ["Campanha", campanhaNome],
    ["Exportado em", new Date().toLocaleString("pt-BR")],
    ["Total de Contatos", contatos.length],
    ["Enviados com Sucesso", contatos.filter((c) => c.status === "ENVIADO").length],
    ["Sem WhatsApp", contatos.filter((c) => c.status === "SEM_WHATSAPP").length],
    ["Erros no Envio", contatos.filter((c) => c.status === "ERRO").length],
    ["Pendentes", contatos.filter((c) => c.status === "PENDENTE").length],
  ];

  const wsResumo = XLSX.utils.aoa_to_sheet(resumoLinhas);
  wsResumo["!cols"] = [{ wch: 26 }, { wch: 32 }];

  const todosLinhas = [
    ["Número Original", "Número WhatsApp", "Status", "Detalhe / Erro", "Horário"],
    ...contatos.map((c) => [
      c.original,
      c.normalizado,
      c.status,
      c.erroDetalhe || "",
      c.enviadoEm ? new Date(c.enviadoEm).toLocaleString("pt-BR") : "",
    ]),
  ];
  const wsTodos = XLSX.utils.aoa_to_sheet(todosLinhas);
  wsTodos["!cols"] = [
    { wch: 20 },
    { wch: 18 },
    { wch: 16 },
    { wch: 36 },
    { wch: 22 },
  ];

  const semZap = contatos.filter((c) => c.status === "SEM_WHATSAPP");
  const semZapLinhas = [
    ["Número Original", "Número Normalizado"],
    ...semZap.map((c) => [c.original, c.normalizado]),
  ];
  const wsSemZap = XLSX.utils.aoa_to_sheet(semZapLinhas);
  wsSemZap["!cols"] = [{ wch: 22 }, { wch: 22 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, wsResumo, "Resumo");
  XLSX.utils.book_append_sheet(wb, wsTodos, "Detalhamento");
  XLSX.utils.book_append_sheet(wb, wsSemZap, "Sem WhatsApp");

  const dataArquivo = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(
    wb,
    `relatorio_disparo_${campanhaNome.toLowerCase().replace(/\s+/g, "_")}_${dataArquivo}.xlsx`
  );
}
