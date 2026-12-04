"use client";

import React from "react";
import { LogOut, QrCode, Wifi, WifiOff, Loader2 } from "lucide-react";

interface AppShellProps {
  children: React.ReactNode;
  waStatus: string;
  waNumber: string | null;
  onOpenWhatsApp: () => void;
  onLogout: () => void;
}

export default function AppShell({
  children,
  waStatus,
  waNumber,
  onOpenWhatsApp,
  onLogout,
}: AppShellProps) {
  const isConnected = waStatus === "CONECTADO";
  const isConnecting =
    waStatus === "GERANDO_QR" ||
    waStatus === "AGUARDANDO_LEITURA" ||
    waStatus === "RECONECTANDO";

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      {/* Cabeçalho */}
      <header className="bg-slate-950 text-white border-b border-slate-800 sticky top-0 z-30 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          {/* Logos + Título */}
          <div className="flex items-center gap-3">
            <img
              src="/logos/enter-com.jpg"
              alt="Enter.com Telecomunicações"
              className="h-11 w-11 rounded-lg object-cover border border-amber-500/40 bg-black"
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-white">
                  DISPARO DE CAMPANHAS
                </h1>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  ENTER.COM
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                SKY • FIBRA • Nova Parabólica — Envio Direto Anti-Ban
              </p>
            </div>
          </div>

          {/* Ações direita: Logo SCM TECH + Status WhatsApp + Sair */}
          <div className="flex items-center gap-2.5">
            <div className="hidden md:flex items-center gap-2 pr-3 border-r border-slate-800">
              <img
                src="/logos/scm-tech.jpg"
                alt="SCM TECH"
                className="h-9 w-9 rounded-lg object-cover border border-cyan-500/40"
              />
              <span className="text-[11px] font-bold text-cyan-300 tracking-wide">
                SCM TECH
              </span>
            </div>

            <button
              onClick={onOpenWhatsApp}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition border ${
                isConnected
                  ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/25"
                  : isConnecting
                  ? "bg-amber-500/15 text-amber-300 border-amber-500/40 hover:bg-amber-500/25"
                  : "bg-rose-500/15 text-rose-300 border-rose-500/40 hover:bg-rose-500/25"
              }`}
            >
              {isConnected ? (
                <>
                  <Wifi className="w-4 h-4" />
                  <span>
                    WhatsApp Conectado
                    {waNumber ? ` (${waNumber.slice(-4)})` : ""}
                  </span>
                </>
              ) : isConnecting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>QR Code / Conectando</span>
                </>
              ) : (
                <>
                  <QrCode className="w-4 h-4" />
                  <span>Conectar WhatsApp (QR)</span>
                </>
              )}
            </button>

            <button
              onClick={onLogout}
              title="Sair do sistema"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>
      </header>

      {/* Conteúdo */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {children}
      </main>

      {/* Rodapé */}
      <footer className="bg-slate-950 text-slate-300 border-t border-slate-800 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/logos/scm-tech.jpg"
              alt="SCM TECH"
              className="h-9 w-9 rounded-lg object-cover border border-cyan-500/40"
            />
            <span className="text-xs font-bold tracking-wide text-slate-200 text-center sm:text-left">
              DESENVOLVIDO POR SCM TECH - DIREITOS RESERVADOS E EXCLUSIVOS
            </span>
          </div>
          <div className="flex items-center gap-2">
            <img
              src="/logos/enter-com.jpg"
              alt="Enter.com Telecomunicações"
              className="h-8 w-8 rounded-md object-cover border border-amber-500/30 bg-black"
            />
            <span className="text-[11px] text-slate-400">
              Enter.com Telecomunicações
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
