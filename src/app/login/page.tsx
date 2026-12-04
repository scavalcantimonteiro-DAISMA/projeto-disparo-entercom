"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, User, ArrowRight, Loader2, AlertTriangle } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [login, setLogin] = useState("");
  const [senha, setSenha] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setCarregando(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login, senha }),
      });
      const data = await res.json();
      if (!res.ok || !data.sucesso) {
        setErro(data.erro || "Login ou senha incorretos.");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setErro("Erro de conexão com o servidor.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-white">
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden">
          {/* Topo com logos e nome do sistema */}
          <div className="px-8 pt-8 pb-6 text-center border-b border-slate-800 bg-gradient-to-b from-slate-900 to-slate-950">
            <div className="flex items-center justify-center gap-4 mb-5">
              <img
                src="/logos/scm-tech.jpg"
                alt="SCM TECH"
                className="h-20 w-20 rounded-2xl object-cover border-2 border-cyan-500/50 shadow-lg"
              />
              <img
                src="/logos/enter-com.jpg"
                alt="Enter.com Telecomunicações"
                className="h-20 w-20 rounded-2xl object-cover border-2 border-amber-500/50 shadow-lg bg-black"
              />
            </div>

            <h1 className="text-2xl font-black tracking-tight text-white">
              DISPARO DE CAMPANHAS
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Enter.com Telecomunicações — Acesso Restrito
            </p>
          </div>

          {/* Formulário */}
          <form onSubmit={handleSubmit} className="p-8 space-y-5">
            {erro && (
              <div className="flex items-center gap-2 bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs p-3 rounded-xl">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{erro}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider">
                Login
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={login}
                  onChange={(e) => setLogin(e.target.value)}
                  placeholder="Digite seu login"
                  className="w-full bg-slate-950 border border-slate-700 focus:border-amber-500 rounded-xl pl-10 pr-4 py-3 text-sm text-white outline-none transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider">
                Senha
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="Digite sua senha"
                  className="w-full bg-slate-950 border border-slate-700 focus:border-amber-500 rounded-xl pl-10 pr-4 py-3 text-sm text-white outline-none transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={carregando}
              className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-sm shadow-lg transition disabled:opacity-60"
            >
              {carregando ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>Entrar no Sistema</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Rodapé Login */}
      <footer className="border-t border-slate-900 py-4 px-4">
        <div className="max-w-4xl mx-auto flex items-center justify-center gap-3 text-slate-400">
          <img
            src="/logos/scm-tech.jpg"
            alt="SCM TECH"
            className="h-7 w-7 rounded-md object-cover border border-cyan-500/40"
          />
          <span className="text-[11px] font-bold tracking-wide text-center">
            DESENVOLVIDO POR SCM TECH - DIREITOS RESERVADOS E EXCLUSIVOS
          </span>
        </div>
      </footer>
    </div>
  );
}
