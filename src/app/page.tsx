"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Tv,
  Wifi,
  SatelliteDish,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  Send,
  Pause,
  Play,
  Square,
  Search,
  Users,
  BarChart3,
  Edit3,
  Image as ImageIcon,
  History,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import WhatsAppModal from "@/components/WhatsAppModal";
import CampaignModal from "@/components/CampaignModal";
import {
  AntiBanConfig,
  CampanhaConfig,
  CampanhaId,
  ContatoDisparo,
  DEFAULT_CAMPAIGNS,
  DisparoJobStatus,
  HistoricoCampanhaItem,
  ResultadoImportacaoContatos,
} from "@/lib/types";
import {
  baixarPlanilhaBaseContatos,
  exportarRelatorioDisparoExcel,
  importarPlanilhaContatos,
} from "@/lib/excelContacts";
import { formatarTelefoneExibicao } from "@/lib/phoneUtils";

type FiltroStatusTab =
  | "TODOS"
  | "ENVIADO"
  | "SEM_WHATSAPP"
  | "ERRO"
  | "PENDENTE";

export default function HomePage() {
  const router = useRouter();

  // WhatsApp state
  const [waStatus, setWaStatus] = useState("DESCONECTADO");
  const [waQr, setWaQr] = useState<string | null>(null);
  const [waNumber, setWaNumber] = useState<string | null>(null);
  const [modalWaOpen, setModalWaOpen] = useState(false);

  // Campanhas salvas
  const [campaigns, setCampaigns] =
    useState<Record<CampanhaId, CampanhaConfig>>(DEFAULT_CAMPAIGNS);
  const [selectedCampaignId, setSelectedCampaignId] =
    useState<CampanhaId | null>(null);

  // Planilha de contatos carregada
  const [importInfo, setImportInfo] =
    useState<ResultadoImportacaoContatos | null>(null);
  const [contatosBase, setContatosBase] = useState<ContatoDisparo[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Disparo ativo + Histórico
  const [job, setJob] = useState<DisparoJobStatus | null>(null);
  const [history, setHistory] = useState<HistoricoCampanhaItem[]>([]);

  // Dashboard filtros
  const [filtroTab, setFiltroTab] = useState<FiltroStatusTab>("TODOS");
  const [busca, setBusca] = useState("");
  const [notificacao, setNotificacao] = useState<{
    tipo: "sucesso" | "erro" | "info";
    msg: string;
  } | null>(null);

  function mostrarNotificacao(
    tipo: "sucesso" | "erro" | "info",
    msg: string
  ) {
    setNotificacao({ tipo, msg });
    setTimeout(() => setNotificacao(null), 6000);
  }

  async function fetchWaStatus() {
    try {
      const res = await fetch("/api/whatsapp/status", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      const data = await res.json();
      if (data.sucesso) {
        setWaStatus(data.status);
        setWaQr(data.qrCodeBase64);
        setWaNumber(data.numeroConectado);
      }
    } catch {}
  }

  async function fetchCampaigns() {
    try {
      const res = await fetch("/api/campaigns", { cache: "no-store" });
      const data = await res.json();
      if (data.sucesso && data.campaigns) {
        setCampaigns(data.campaigns);
      }
    } catch {}
  }

  async function fetchDisparoStatus() {
    try {
      const res = await fetch("/api/disparo", { cache: "no-store" });
      const data = await res.json();
      if (data.sucesso) {
        setJob(data.job || null);
        setHistory(Array.isArray(data.history) ? data.history : []);
      }
    } catch {}
  }

  useEffect(() => {
    fetchWaStatus();
    fetchCampaigns();
    fetchDisparoStatus();

    const interval = setInterval(() => {
      fetchWaStatus();
      fetchDisparoStatus();
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  async function handleLogout() {
    await fetch("/api/auth", { method: "DELETE" });
    router.push("/login");
    router.refresh();
  }

  async function handlePlanilhaUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";

    try {
      const res = await importarPlanilhaContatos(file);
      if (res.totalValidos === 0) {
        mostrarNotificacao(
          "erro",
          "Nenhum número de telefone válido encontrado na planilha."
        );
        return;
      }
      setImportInfo(res);
      setContatosBase(res.contatos);
      mostrarNotificacao(
        "sucesso",
        `Planilha "${res.arquivoNome}" carregada! ${res.totalValidos} contatos válidos (${res.duplicadosRemovidos} duplicados e ${res.invalidosRemovidos} inválidos removidos).`
      );
    } catch (err: any) {
      mostrarNotificacao(
        "erro",
        err?.message || "Erro ao ler planilha de contatos."
      );
    }
  }

  async function handleSaveCampaign(
    id: CampanhaId,
    imagemBase64: string | null,
    imagemNome: string | null,
    legenda: string
  ) {
    const res = await fetch("/api/campaigns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, imagemBase64, imagemNome, legenda }),
    });
    const data = await res.json();
    if (!res.ok || !data.sucesso) {
      throw new Error(data.erro || "Falha ao salvar campanha.");
    }
    setCampaigns((prev) => ({ ...prev, [id]: data.campaign }));
  }

  async function handleStartDispatch(
    campanhaId: CampanhaId,
    imagemBase64: string,
    legenda: string,
    antiBan: AntiBanConfig
  ) {
    const res = await fetch("/api/disparo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "start",
        campanhaId,
        imagemBase64,
        legenda,
        contatos: contatosBase,
        antiBan,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.sucesso) {
      throw new Error(data.erro || "Erro ao iniciar disparo.");
    }
    setJob(data.job);
    mostrarNotificacao(
      "info",
      `Disparo da ${data.job.campanhaNome} iniciado em segundo plano com proteção anti-ban!`
    );
  }

  async function handleControlJob(action: "pause" | "resume" | "cancel") {
    const res = await fetch("/api/disparo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const data = await res.json();
    if (data.sucesso && data.job) {
      setJob(data.job);
    }
  }

  // Lista exibida no dashboard: prioriza job ativo/recente, senão mostra contatos carregados
  const listaExibida = useMemo(() => {
    const fonte = job?.contatos?.length ? job.contatos : contatosBase;
    return fonte.filter((c) => {
      if (filtroTab !== "TODOS" && c.status !== filtroTab) return false;
      if (busca.trim()) {
        const q = busca.trim().toLowerCase();
        return (
          c.normalizado.includes(q) ||
          c.original.toLowerCase().includes(q) ||
          (c.erroDetalhe || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [job, contatosBase, filtroTab, busca]);

  // KPIs do Dashboard
  const totalLista = job?.total ?? contatosBase.length;
  const totalEnviados = job?.enviados ?? 0;
  const totalSemWhatsApp = job?.semWhatsapp ?? 0;
  const totalErros = job?.erros ?? 0;
  const totalProcessados = job?.processados ?? 0;
  const totalPendentes = Math.max(0, totalLista - totalProcessados);
  const taxaSucesso =
    totalProcessados > 0
      ? Math.round((totalEnviados / totalProcessados) * 100)
      : 0;
  const progressoPct =
    totalLista > 0 ? Math.round((totalProcessados / totalLista) * 100) : 0;

  const disparoEmAndamento =
    job?.estado === "RODANDO" || job?.estado === "PAUSADO";

  const cardsCampanhas: {
    id: CampanhaId;
    numero: string;
    titulo: string;
    subtitulo: string;
    icon: React.ReactNode;
    accentClass: string;
    badgeClass: string;
  }[] = [
    {
      id: "SKY",
      numero: "1",
      titulo: "Disparo Campanha SKY",
      subtitulo: "Carregar/editar imagem e legenda SKY",
      icon: <Tv className="w-6 h-6 text-rose-400" />,
      accentClass: "border-rose-500/30 hover:border-rose-500/70 bg-slate-900",
      badgeClass: "bg-rose-500/20 text-rose-300 border border-rose-500/30",
    },
    {
      id: "FIBRA",
      numero: "2",
      titulo: "Disparo Campanha FIBRA",
      subtitulo: "Carregar/editar imagem e legenda FIBRA",
      icon: <Wifi className="w-6 h-6 text-sky-400" />,
      accentClass: "border-sky-500/30 hover:border-sky-500/70 bg-slate-900",
      badgeClass: "bg-sky-500/20 text-sky-300 border border-sky-500/30",
    },
    {
      id: "NOVA_PARABOLICA",
      numero: "3",
      titulo: "Disparo Campanha Nova Parabólica",
      subtitulo: "Carregar/editar imagem e legenda Parabólica",
      icon: <SatelliteDish className="w-6 h-6 text-amber-400" />,
      accentClass: "border-amber-500/30 hover:border-amber-500/70 bg-slate-900",
      badgeClass: "bg-amber-500/20 text-amber-300 border border-amber-500/30",
    },
  ];

  return (
    <AppShell
      waStatus={waStatus}
      waNumber={waNumber}
      onOpenWhatsApp={() => setModalWaOpen(true)}
      onLogout={handleLogout}
    >
      <div className="space-y-6">
        {/* Notificação */}
        {notificacao && (
          <div
            className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center justify-between shadow-sm ${
              notificacao.tipo === "sucesso"
                ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                : notificacao.tipo === "erro"
                ? "bg-rose-500/15 border-rose-500/40 text-rose-300"
                : "bg-sky-500/15 border-sky-500/40 text-sky-300"
            }`}
          >
            <span>{notificacao.msg}</span>
            <button
              onClick={() => setNotificacao(null)}
              className="ml-4 font-bold opacity-70 hover:opacity-100"
            >
              ✕
            </button>
          </div>
        )}

        {/* SEÇÃO DOS 4 BOTÕES PRINCIPAIS */}
        <section>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-extrabold text-slate-200 uppercase tracking-wider">
              Central de Carregamento e Disparo
            </h2>
            <button
              type="button"
              onClick={baixarPlanilhaBaseContatos}
              className="flex items-center gap-1.5 text-xs font-bold text-slate-200 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-700 px-3 py-1.5 rounded-xl shadow-sm transition"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              Baixar Planilha Base (Exemplo)
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Botões 1, 2 e 3: Campanhas */}
            {cardsCampanhas.map((card) => {
              const cfg = campaigns[card.id];
              const temImagem = Boolean(cfg?.imagemBase64);
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setSelectedCampaignId(card.id)}
                  className={`text-left p-5 rounded-2xl border transition shadow-lg hover:shadow-xl flex flex-col justify-between gap-4 ${card.accentClass}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                      {card.icon}
                    </div>
                    <span
                      className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full ${card.badgeClass}`}
                    >
                      Botão {card.numero}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-sm font-extrabold text-white leading-snug">
                      {card.titulo}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">
                      {card.subtitulo}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px]">
                    {temImagem ? (
                      <span className="flex items-center gap-1 text-emerald-400 font-bold">
                        <ImageIcon className="w-3.5 h-3.5" />
                        Imagem salva
                      </span>
                    ) : (
                      <span className="text-slate-500 font-medium">
                        Sem imagem salva
                      </span>
                    )}
                    <span className="flex items-center gap-1 font-bold text-slate-300">
                      <Edit3 className="w-3 h-3" />
                      Editar / Disparar
                    </span>
                  </div>
                </button>
              );
            })}

            {/* Botão 4: Carregar Planilha de Contato */}
            <div className="p-5 rounded-2xl border border-emerald-500/30 hover:border-emerald-500/70 bg-slate-900 shadow-lg hover:shadow-xl transition flex flex-col justify-between gap-4">
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handlePlanilhaUpload}
                className="hidden"
              />
              <div className="flex items-start justify-between gap-2">
                <div className="p-2.5 rounded-xl bg-slate-950 border border-emerald-500/30">
                  <FileSpreadsheet className="w-6 h-6 text-emerald-400" />
                </div>
                <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  Botão 4
                </span>
              </div>

              <div>
                <h3 className="text-sm font-extrabold text-white leading-snug">
                  Carregar Planilha de Contato
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  {importInfo
                    ? `${importInfo.arquivoNome} (${contatosBase.length} válidos)`
                    : "Suba a lista .xlsx ou .csv com os números"}
                </p>
              </div>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition shadow-sm"
              >
                {contatosBase.length > 0
                  ? "Trocar Planilha de Contatos"
                  : "Selecionar Planilha"}
              </button>
            </div>
          </div>
        </section>

        {/* DASHBOARD COMPLETO DE DISPAROS */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-cyan-400" />
              <h2 className="text-base font-extrabold text-white">
                Dashboard de Disparos e Resultados
              </h2>
            </div>

            {(job?.contatos?.length || contatosBase.length > 0) && (
              <button
                type="button"
                onClick={() =>
                  exportarRelatorioDisparoExcel(
                    job?.contatos?.length ? job.contatos : contatosBase,
                    job?.campanhaNome || "Contatos"
                  )
                }
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 transition shadow-sm"
              >
                <Download className="w-4 h-4 text-cyan-400" />
                Exportar Relatório Excel (.xlsx)
              </button>
            )}
          </div>

          {/* Cards KPI */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 shadow-sm">
              <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
                <span>Contatos na Lista</span>
                <Users className="w-4 h-4 text-slate-500" />
              </div>
              <p className="text-2xl font-black text-white mt-1">
                {totalLista}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                {importInfo
                  ? `${importInfo.duplicadosRemovidos} duplicados removidos`
                  : "Aguardando planilha"}
              </p>
            </div>

            <div className="bg-slate-900 p-4 rounded-2xl border border-emerald-500/30 shadow-sm">
              <div className="flex items-center justify-between text-emerald-400 text-xs font-semibold">
                <span>Disparos Realizados</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              </div>
              <p className="text-2xl font-black text-emerald-400 mt-1">
                {totalEnviados}
              </p>
              <p className="text-[11px] text-emerald-300/80 mt-1">
                Taxa de entrega: {taxaSucesso}%
              </p>
            </div>

            <div className="bg-slate-900 p-4 rounded-2xl border border-amber-500/30 shadow-sm">
              <div className="flex items-center justify-between text-amber-400 text-xs font-semibold">
                <span>Não têm WhatsApp</span>
                <AlertTriangle className="w-4 h-4 text-amber-400" />
              </div>
              <p className="text-2xl font-black text-amber-400 mt-1">
                {totalSemWhatsApp}
              </p>
              <p className="text-[11px] text-amber-300/80 mt-1">
                Filtrados antes do envio
              </p>
            </div>

            <div className="bg-slate-900 p-4 rounded-2xl border border-rose-500/30 shadow-sm">
              <div className="flex items-center justify-between text-rose-400 text-xs font-semibold">
                <span>Erros / Pendentes</span>
                <XCircle className="w-4 h-4 text-rose-400" />
              </div>
              <p className="text-2xl font-black text-white mt-1">
                {totalErros}{" "}
                <span className="text-sm font-bold text-slate-400">
                  / {totalPendentes} pend.
                </span>
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                {job ? `Status: ${job.estado}` : "Nenhum disparo ativo"}
              </p>
            </div>
          </div>

          {/* Barra de Progresso do Disparo */}
          {job && (
            <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Send className="w-4 h-4 text-sky-400" />
                    <span className="text-sm font-extrabold text-white">
                      {job.campanhaNome}
                    </span>
                    <span
                      className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                        job.estado === "RODANDO"
                          ? "bg-sky-500/20 text-sky-300"
                          : job.estado === "PAUSADO"
                          ? "bg-amber-500/20 text-amber-300"
                          : job.estado === "CONCLUIDO"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-slate-800 text-slate-300"
                      }`}
                    >
                      {job.estado}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {job.mensagemStatus}
                  </p>
                </div>

                {disparoEmAndamento && (
                  <div className="flex items-center gap-2">
                    {job.estado === "RODANDO" ? (
                      <button
                        onClick={() => handleControlJob("pause")}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 transition"
                      >
                        <Pause className="w-3.5 h-3.5" />
                        Pausar
                      </button>
                    ) : (
                      <button
                        onClick={() => handleControlJob("resume")}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 transition"
                      >
                        <Play className="w-3.5 h-3.5" />
                        Retomar
                      </button>
                    )}
                    <button
                      onClick={() => handleControlJob("cancel")}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 transition"
                    >
                      <Square className="w-3.5 h-3.5" />
                      Cancelar
                    </button>
                  </div>
                )}
              </div>

              <div className="w-full bg-slate-800 rounded-full h-3 overflow-hidden">
                <div
                  className="bg-emerald-500 h-3 rounded-full transition-all duration-500"
                  style={{ width: `${progressoPct}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] font-semibold text-slate-400">
                <span>
                  {totalProcessados} de {totalLista} processados
                </span>
                <span>{progressoPct}%</span>
              </div>
            </div>
          )}

          {/* Tabela Detalhada de Contatos */}
          <div className="bg-slate-900 rounded-2xl border border-slate-800 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: "TODOS", label: `Todos (${totalLista})` },
                    { id: "ENVIADO", label: `Enviados (${totalEnviados})` },
                    {
                      id: "SEM_WHATSAPP",
                      label: `Sem WhatsApp (${totalSemWhatsApp})`,
                    },
                    { id: "ERRO", label: `Erros (${totalErros})` },
                    {
                      id: "PENDENTE",
                      label: `Pendentes (${totalPendentes})`,
                    },
                  ] as { id: FiltroStatusTab; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setFiltroTab(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                      filtroTab === tab.id
                        ? "bg-amber-500 text-slate-950"
                        : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  placeholder="Buscar número..."
                  className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-700 bg-slate-950 text-slate-100 placeholder:text-slate-500 outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="overflow-x-auto max-h-96 overflow-y-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-950 text-[11px] uppercase text-slate-400 font-bold sticky top-0 border-b border-slate-800">
                  <tr>
                    <th className="py-2.5 px-4">#</th>
                    <th className="py-2.5 px-4">Número Original</th>
                    <th className="py-2.5 px-4">WhatsApp Formatado</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4">Detalhe / Horário</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-xs">
                  {listaExibida.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="py-10 text-center text-slate-500"
                      >
                        Nenhum contato para exibir. Carregue a planilha no Botão
                        4 para iniciar.
                      </td>
                    </tr>
                  ) : (
                    listaExibida.slice(0, 300).map((c, idx) => (
                      <tr key={c.id} className="hover:bg-slate-800/50">
                        <td className="py-2.5 px-4 text-slate-500 font-mono">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-slate-300">
                          {c.original}
                        </td>
                        <td className="py-2.5 px-4 font-mono font-semibold text-white">
                          {formatarTelefoneExibicao(c.normalizado)}
                        </td>
                        <td className="py-2.5 px-4">
                          {c.status === "ENVIADO" && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300">
                              <CheckCircle2 className="w-3 h-3" /> ENVIADO
                            </span>
                          )}
                          {c.status === "SEM_WHATSAPP" && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300">
                              <AlertTriangle className="w-3 h-3" /> SEM WHATSAPP
                            </span>
                          )}
                          {c.status === "ERRO" && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-300">
                              <XCircle className="w-3 h-3" /> ERRO
                            </span>
                          )}
                          {c.status === "PENDENTE" && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-400">
                              <Clock className="w-3 h-3" /> PENDENTE
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-slate-400">
                          {c.erroDetalhe
                            ? c.erroDetalhe
                            : c.enviadoEm
                            ? new Date(c.enviadoEm).toLocaleTimeString("pt-BR")
                            : "—"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Histórico de Campanhas Anteriores */}
          {history.length > 0 && (
            <div className="bg-slate-900 rounded-2xl border border-slate-800 shadow-sm p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-extrabold text-slate-200 uppercase tracking-wider">
                <History className="w-4 h-4 text-cyan-400" />
                <span>Histórico de Disparos Anteriores</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-[11px] text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="py-2 px-3">Campanha</th>
                      <th className="py-2 px-3">Data</th>
                      <th className="py-2 px-3">Total</th>
                      <th className="py-2 px-3 text-emerald-400">Enviados</th>
                      <th className="py-2 px-3 text-amber-400">Sem WhatsApp</th>
                      <th className="py-2 px-3 text-rose-400">Erros</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {history.slice(0, 15).map((h) => (
                      <tr key={h.id}>
                        <td className="py-2 px-3 font-bold text-white">
                          {h.campanhaNome}
                        </td>
                        <td className="py-2 px-3 text-slate-400">
                          {new Date(h.finalizadoEm).toLocaleString("pt-BR")}
                        </td>
                        <td className="py-2 px-3 font-semibold text-slate-200">{h.total}</td>
                        <td className="py-2 px-3 font-bold text-emerald-400">
                          {h.enviados}
                        </td>
                        <td className="py-2 px-3 font-bold text-amber-400">
                          {h.semWhatsapp}
                        </td>
                        <td className="py-2 px-3 font-bold text-rose-400">
                          {h.erros}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Modal QR Code WhatsApp */}
      <WhatsAppModal
        isOpen={modalWaOpen}
        onClose={() => setModalWaOpen(false)}
        status={waStatus}
        qrCodeBase64={waQr}
        numeroConectado={waNumber}
        onRefreshStatus={fetchWaStatus}
      />

      {/* Modal Editor e Disparo de Campanha */}
      <CampaignModal
        isOpen={selectedCampaignId !== null}
        onClose={() => setSelectedCampaignId(null)}
        campanha={selectedCampaignId ? campaigns[selectedCampaignId] : null}
        totalContatos={contatosBase.length}
        waConectado={waStatus === "CONECTADO"}
        disparoAtivo={disparoEmAndamento}
        onSaveCampaign={handleSaveCampaign}
        onStartDispatch={handleStartDispatch}
      />
    </AppShell>
  );
}
