"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  X,
  ImagePlus,
  Save,
  Send,
  ShieldCheck,
  Edit3,
  CheckCircle2,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { AntiBanConfig, CampanhaConfig } from "@/lib/types";

interface CampaignModalProps {
  isOpen: boolean;
  onClose: () => void;
  campanha: CampanhaConfig | null;
  totalContatos: number;
  waConectado: boolean;
  disparoAtivo: boolean;
  onSaveCampaign: (
    id: CampanhaConfig["id"],
    imagemBase64: string | null,
    imagemNome: string | null,
    legenda: string
  ) => Promise<void>;
  onStartDispatch: (
    campanhaId: CampanhaConfig["id"],
    imagemBase64: string,
    legenda: string,
    antiBan: AntiBanConfig
  ) => Promise<void>;
}

export default function CampaignModal({
  isOpen,
  onClose,
  campanha,
  totalContatos,
  waConectado,
  disparoAtivo,
  onSaveCampaign,
  onStartDispatch,
}: CampaignModalProps) {
  const [imagemBase64, setImagemBase64] = useState<string | null>(null);
  const [imagemNome, setImagemNome] = useState<string | null>(null);
  const [legenda, setLegenda] = useState("");
  const [delayMin, setDelayMin] = useState(8);
  const [delayMax, setDelayMax] = useState(18);
  const [pausaLoteQtd, setPausaLoteQtd] = useState(20);
  const [pausaLoteSeg, setPausaLoteSeg] = useState(45);
  const [salvando, setSalvando] = useState(false);
  const [disparando, setDisparando] = useState(false);
  const [msgOk, setMsgOk] = useState("");
  const [erro, setErro] = useState("");

  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (campanha) {
      setImagemBase64(campanha.imagemBase64);
      setImagemNome(campanha.imagemNome);
      setLegenda(campanha.legenda || "");
      setMsgOk("");
      setErro("");
    }
  }, [campanha, isOpen]);

  if (!isOpen || !campanha) return null;

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setErro("Selecione um arquivo de imagem válido (PNG, JPG, WEBP).");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setImagemBase64(String(reader.result || ""));
      setImagemNome(file.name);
      setErro("");
    };
    reader.readAsDataURL(file);
  }

  async function handleSalvar() {
    if (!campanha) return;
    setSalvando(true);
    setErro("");
    setMsgOk("");
    try {
      await onSaveCampaign(campanha.id, imagemBase64, imagemNome, legenda);
      setMsgOk("Imagem e legenda da campanha salvas com sucesso!");
    } catch (e: any) {
      setErro(e?.message || "Erro ao salvar campanha.");
    } finally {
      setSalvando(false);
    }
  }

  async function handleDisparar() {
    if (!campanha) return;
    setErro("");
    setMsgOk("");
    if (!imagemBase64) {
      setErro("Carregue uma imagem para a campanha antes de disparar.");
      return;
    }
    if (totalContatos <= 0) {
      setErro("Carregue a planilha de contatos antes de disparar.");
      return;
    }
    if (!waConectado) {
      setErro("Conecte o WhatsApp (QR Code) antes de disparar.");
      return;
    }

    setDisparando(true);
    try {
      // Salva automaticamente antes de disparar para manter a última edição persistida
      await onSaveCampaign(campanha.id, imagemBase64, imagemNome, legenda);
      await onStartDispatch(campanha.id, imagemBase64, legenda, {
        delayMinSeg: delayMin,
        delayMaxSeg: delayMax,
        pausaLoteQtd,
        pausaLoteSeg,
      });
      onClose();
    } catch (e: any) {
      setErro(e?.message || "Falha ao iniciar disparo.");
    } finally {
      setDisparando(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 text-slate-100 rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden border border-slate-800 my-4">
        {/* Header */}
        <div className="bg-slate-950 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
          <div>
            <h2 className="text-base font-extrabold">{campanha.nome}</h2>
            <p className="text-xs text-slate-400">
              Edite a imagem e a legenda (envio como imagem + legenda) e dispare direto
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {erro && (
            <div className="flex items-center gap-2 bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs p-3 rounded-xl font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{erro}</span>
            </div>
          )}
          {msgOk && (
            <div className="flex items-center gap-2 bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs p-3 rounded-xl font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{msgOk}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Coluna 1: Imagem */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Imagem da Campanha
                </label>
                {imagemBase64 && (
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="flex items-center gap-1 text-xs font-bold text-cyan-400 hover:text-cyan-300"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Trocar Imagem
                  </button>
                )}
              </div>

              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />

              {imagemBase64 ? (
                <div className="border border-slate-700 rounded-xl overflow-hidden bg-slate-950 relative group">
                  <img
                    src={imagemBase64}
                    alt={campanha.nome}
                    className="w-full h-56 object-contain bg-black/40"
                  />
                  <div className="px-3 py-2 bg-slate-900 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-300">
                    <span className="truncate max-w-[180px]">
                      {imagemNome || "Imagem salva"}
                    </span>
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="font-bold text-cyan-400 hover:underline"
                    >
                      Editar
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="w-full h-56 border-2 border-dashed border-slate-700 hover:border-cyan-500 rounded-xl flex flex-col items-center justify-center gap-2 text-slate-400 hover:text-cyan-400 bg-slate-950/60 transition"
                >
                  <ImagePlus className="w-9 h-9" />
                  <span className="text-xs font-bold">
                    Clique para carregar a imagem
                  </span>
                  <span className="text-[11px] text-slate-500">
                    PNG, JPG ou WEBP
                  </span>
                </button>
              )}
            </div>

            {/* Coluna 2: Legenda */}
            <div className="space-y-3 flex flex-col">
              <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                Texto / Legenda da Imagem
              </label>
              <textarea
                value={legenda}
                onChange={(e) => setLegenda(e.target.value)}
                rows={8}
                placeholder="Digite aqui a mensagem que será enviada na legenda da imagem..."
                className="w-full flex-1 rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-slate-100 placeholder:text-slate-500 focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 outline-none resize-none"
              />
              <p className="text-[11px] text-slate-400">
                A imagem e o texto são enviados juntos em uma única mensagem.
              </p>
            </div>
          </div>

          {/* Configurações Anti-Ban */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Proteção Anti-Ban (Envio Humanizado)</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  Intervalo Mín (seg)
                </label>
                <input
                  type="number"
                  min={3}
                  max={120}
                  value={delayMin}
                  onChange={(e) => setDelayMin(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 text-slate-100 px-2.5 py-1.5 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  Intervalo Máx (seg)
                </label>
                <input
                  type="number"
                  min={5}
                  max={180}
                  value={delayMax}
                  onChange={(e) => setDelayMax(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 text-slate-100 px-2.5 py-1.5 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  Pausa a cada (msgs)
                </label>
                <input
                  type="number"
                  min={0}
                  max={200}
                  value={pausaLoteQtd}
                  onChange={(e) => setPausaLoteQtd(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 text-slate-100 px-2.5 py-1.5 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  Duração pausa (seg)
                </label>
                <input
                  type="number"
                  min={10}
                  max={300}
                  value={pausaLoteSeg}
                  onChange={(e) => setPausaLoteSeg(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 text-slate-100 px-2.5 py-1.5 text-xs font-semibold"
                />
              </div>
            </div>
          </div>

          {/* Rodapé ações */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-slate-800">
            <div className="text-xs text-slate-400">
              Contatos prontos na lista:{" "}
              <strong className="text-white">{totalContatos}</strong>
            </div>
            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              <button
                type="button"
                onClick={handleSalvar}
                disabled={salvando}
                className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition"
              >
                {salvando ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Salvar Campanha
              </button>

              <button
                type="button"
                onClick={handleDisparar}
                disabled={disparando || disparoAtivo}
                className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white shadow-md transition"
              >
                {disparando ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                Disparar Direto ({totalContatos})
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
