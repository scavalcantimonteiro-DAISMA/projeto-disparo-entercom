"use client";

import React, { useState } from "react";
import {
  X,
  QrCode,
  CheckCircle2,
  RefreshCw,
  LogOut,
  Loader2,
  ShieldCheck,
} from "lucide-react";

interface WhatsAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  status: string;
  qrCodeBase64: string | null;
  numeroConectado: string | null;
  onRefreshStatus: () => void;
}

export default function WhatsAppModal({
  isOpen,
  onClose,
  status,
  qrCodeBase64,
  numeroConectado,
  onRefreshStatus,
}: WhatsAppModalProps) {
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState("");

  if (!isOpen) return null;

  async function handleConnect(forcarNovoQR = false) {
    setLoading(true);
    setErro("");
    try {
      const res = await fetch("/api/whatsapp/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ forcarNovoQR }),
      });
      const data = await res.json();
      if (!data.sucesso) {
        setErro(data.erro || "Falha ao iniciar conexão.");
      }
      onRefreshStatus();
    } catch {
      setErro("Erro de rede ao conectar WhatsApp.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDisconnect() {
    setLoading(true);
    setErro("");
    try {
      await fetch("/api/whatsapp/disconnect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ limparSessao: true }),
      });
      onRefreshStatus();
    } catch {
      setErro("Erro ao desconectar.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-800 text-slate-100">
        <div className="bg-slate-950 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <QrCode className="w-5 h-5 text-emerald-400" />
            <div>
              <h2 className="text-sm font-bold">Conexão WhatsApp (Meta)</h2>
              <p className="text-[11px] text-slate-400">
                Escaneie o QR Code com o número oficial de disparo
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 text-center space-y-4">
          {erro && (
            <div className="bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs p-3 rounded-xl">
              {erro}
            </div>
          )}

          {status === "CONECTADO" ? (
            <div className="space-y-3 py-2">
              <div className="w-16 h-16 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <h3 className="text-base font-bold text-white">
                WhatsApp Conectado e Pronto!
              </h3>
              {numeroConectado && (
                <p className="text-xs font-mono bg-slate-800 inline-block px-3 py-1 rounded-full text-slate-200 border border-slate-700">
                  Número ativo: +{numeroConectado}
                </p>
              )}
              <div className="flex items-center justify-center gap-1.5 text-[11px] text-emerald-300 bg-emerald-500/10 py-2 px-3 rounded-xl border border-emerald-500/30">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Envio direto + proteção anti-ban habilitados</span>
              </div>
              <div className="pt-2 flex gap-2 justify-center">
                <button
                  onClick={handleDisconnect}
                  disabled={loading}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 transition"
                >
                  <LogOut className="w-4 h-4" />
                  Desconectar Número
                </button>
                <button
                  onClick={onClose}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-600 text-slate-950 transition"
                >
                  Concluir
                </button>
              </div>
            </div>
          ) : status === "AGUARDANDO_LEITURA" && qrCodeBase64 ? (
            <div className="space-y-3">
              <p className="text-xs text-slate-300">
                Abra o <strong>WhatsApp</strong> no celular →{" "}
                <strong>Aparelhos conectados</strong> →{" "}
                <strong>Conectar um aparelho</strong> e aponte para o QR Code:
              </p>
              <div className="inline-block p-3 bg-white border-2 border-slate-700 rounded-2xl shadow-sm">
                <img
                  src={qrCodeBase64}
                  alt="QR Code WhatsApp"
                  className="w-60 h-60 mx-auto"
                />
              </div>
              <div className="flex justify-center gap-2 pt-2">
                <button
                  onClick={() => handleConnect(true)}
                  disabled={loading}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Gerar Novo QR
                </button>
              </div>
            </div>
          ) : status === "GERANDO_QR" || status === "RECONECTANDO" ? (
            <div className="py-8 space-y-3">
              <Loader2 className="w-10 h-10 text-amber-400 animate-spin mx-auto" />
              <p className="text-sm font-semibold text-slate-200">
                {status === "RECONECTANDO"
                  ? "Reconectando sessão salva..."
                  : "Gerando QR Code do WhatsApp..."}
              </p>
              <p className="text-xs text-slate-400">
                Aguarde alguns segundos.
              </p>
            </div>
          ) : (
            <div className="py-4 space-y-4">
              <div className="w-14 h-14 bg-slate-800 text-slate-300 rounded-full flex items-center justify-center mx-auto border border-slate-700">
                <QrCode className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">
                  Nenhum WhatsApp conectado
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Clique abaixo para gerar o QR Code e parear o número de
                  disparo das campanhas.
                </p>
              </div>
              <button
                onClick={() => handleConnect(false)}
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm transition"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <QrCode className="w-4 h-4" />
                )}
                Gerar QR Code para Conectar
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
