import makeWASocket, {
  DisconnectReason,
  useMultiFileAuthState,
  WASocket,
  Browsers,
  fetchLatestWaWebVersion,
  fetchLatestBaileysVersion,
} from "@whiskeysockets/baileys";
import QRCode from "qrcode";
import path from "path";
import fs from "fs";
import pino from "pino";
import {
  AntiBanConfig,
  CampanhaId,
  ContatoDisparo,
  DisparoJobStatus,
  EstadoFilaDisparo,
} from "./types";
import { appendHistory } from "./campaignStore";

export type WhatsAppStatusType =
  | "DESCONECTADO"
  | "GERANDO_QR"
  | "AGUARDANDO_LEITURA"
  | "CONECTADO"
  | "RECONECTANDO"
  | "ERRO";

interface WhatsAppRuntimeState {
  status: WhatsAppStatusType;
  qrCodeBase64: string | null;
  numeroConectado: string | null;
  ultimaAtualizacao: number;
  socket?: WASocket;
  conectando?: boolean;
  desconectadoManual?: boolean;
  reconnectTimer?: ReturnType<typeof setTimeout>;
}

const globalForWA = globalThis as unknown as {
  waState?: WhatsAppRuntimeState;
  waVersionCache?: { version: [number, number, number]; fetchedAt: number };
  disparoJob?: DisparoJobStatus | null;
  disparoLoopAtivo?: boolean;
  autoRestoreDone?: boolean;
  heartbeatIniciado?: boolean;
};

const WA_FALLBACK_VERSION: [number, number, number] = [2, 3000, 1056670190];
const SESSIONS_DIR = path.join(process.cwd(), ".whatsapp_sessions");
const SESSION_FOLDER = path.join(SESSIONS_DIR, "ENTERCOM_CAMPANHA");

if (!fs.existsSync(SESSIONS_DIR)) {
  fs.mkdirSync(SESSIONS_DIR, { recursive: true });
}

if (!globalForWA.waState) {
  globalForWA.waState = {
    status: "DESCONECTADO",
    qrCodeBase64: null,
    numeroConectado: null,
    ultimaAtualizacao: Date.now(),
  };
}

function getState(): WhatsAppRuntimeState {
  return globalForWA.waState!;
}

function isSocketOpen(sock?: WASocket): boolean {
  try {
    if (!sock) return false;
    if (sock.ws && typeof (sock.ws as any).isOpen === "boolean") {
      return (sock.ws as any).isOpen;
    }
    const inner = (sock.ws as any)?.socket;
    if (inner && typeof inner._readyState === "number") {
      return inner._readyState === 1;
    }
    if (inner && typeof inner.readyState === "number") {
      return inner.readyState === 1;
    }
    return Boolean(sock.user?.id);
  } catch {
    return false;
  }
}

async function obterVersaoWaWeb(
  forcar = false
): Promise<[number, number, number]> {
  const agora = Date.now();
  if (
    !forcar &&
    globalForWA.waVersionCache &&
    agora - globalForWA.waVersionCache.fetchedAt < 4 * 60 * 60 * 1000
  ) {
    return globalForWA.waVersionCache.version;
  }

  try {
    const res = await fetchLatestWaWebVersion({});
    if (
      res?.version &&
      Array.isArray(res.version) &&
      res.version[2] >= WA_FALLBACK_VERSION[2]
    ) {
      globalForWA.waVersionCache = {
        version: res.version as [number, number, number],
        fetchedAt: agora,
      };
      return res.version as [number, number, number];
    }
  } catch {}

  try {
    const fallback = await fetchLatestBaileysVersion();
    if (
      fallback?.version &&
      Array.isArray(fallback.version) &&
      fallback.version[2] >= WA_FALLBACK_VERSION[2]
    ) {
      return fallback.version as [number, number, number];
    }
  } catch {}

  return WA_FALLBACK_VERSION;
}

export function obterStatusWhatsApp() {
  const st = getState();
  if (st.status === "CONECTADO" && !isSocketOpen(st.socket)) {
    st.status = "DESCONECTADO";
  }
  return {
    status: st.status,
    qrCodeBase64: st.qrCodeBase64,
    numeroConectado: st.numeroConectado,
    ultimaAtualizacao: st.ultimaAtualizacao,
  };
}

export async function conectarWhatsApp(forcarNovoQR = false): Promise<void> {
  const st = getState();
  if (st.conectando) return;
  if (!forcarNovoQR && st.status === "CONECTADO" && isSocketOpen(st.socket)) {
    return;
  }

  st.conectando = true;
  st.desconectadoManual = false;
  st.status = "GERANDO_QR";
  st.qrCodeBase64 = null;
  st.ultimaAtualizacao = Date.now();

  if (st.reconnectTimer) {
    clearTimeout(st.reconnectTimer);
    st.reconnectTimer = undefined;
  }

  if (st.socket) {
    try {
      st.socket.end(undefined);
    } catch {}
    st.socket = undefined;
  }

  if (forcarNovoQR && fs.existsSync(SESSION_FOLDER)) {
    try {
      fs.rmSync(SESSION_FOLDER, { recursive: true, force: true });
    } catch {}
  }

  if (!fs.existsSync(SESSION_FOLDER)) {
    fs.mkdirSync(SESSION_FOLDER, { recursive: true });
  }

  try {
    const { state, saveCreds } = await useMultiFileAuthState(SESSION_FOLDER);
    const version = await obterVersaoWaWeb(false);

    const sock = makeWASocket({
      version,
      auth: state,
      logger: pino({ level: "silent" }) as any,
      browser: Browsers.macOS("Chrome"),
      printQRInTerminal: false,
      connectTimeoutMs: 60000,
      defaultQueryTimeoutMs: 60000,
      keepAliveIntervalMs: 25000,
      syncFullHistory: false,
      markOnlineOnConnect: false,
    });

    st.socket = sock;

    sock.ev.on("creds.update", saveCreds);

    sock.ev.on("connection.update", async (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        try {
          st.qrCodeBase64 = await QRCode.toDataURL(qr, {
            width: 320,
            margin: 2,
          });
          st.status = "AGUARDANDO_LEITURA";
          st.ultimaAtualizacao = Date.now();
        } catch (err) {
          console.error("[WA] Erro ao gerar QR:", err);
        }
      }

      if (connection === "open") {
        st.status = "CONECTADO";
        st.qrCodeBase64 = null;
        st.conectando = false;
        st.numeroConectado = sock.user?.id?.split(":")[0] || null;
        st.ultimaAtualizacao = Date.now();
        console.log(`[WA] Conectado: ${st.numeroConectado}`);
      }

      if (connection === "close") {
        st.conectando = false;
        const statusCode = (lastDisconnect?.error as any)?.output?.statusCode;
        const loggedOut = statusCode === DisconnectReason.loggedOut;

        if (st.desconectadoManual || loggedOut) {
          st.status = "DESCONECTADO";
          st.qrCodeBase64 = null;
          st.numeroConectado = null;
          st.socket = undefined;
          st.ultimaAtualizacao = Date.now();
          if (loggedOut && fs.existsSync(SESSION_FOLDER)) {
            try {
              fs.rmSync(SESSION_FOLDER, { recursive: true, force: true });
            } catch {}
          }
          return;
        }

        // Reconexão automática
        st.status = "RECONECTANDO";
        st.ultimaAtualizacao = Date.now();
        st.reconnectTimer = setTimeout(() => {
          conectarWhatsApp(false).catch(() => {});
        }, 4000);
      }
    });
  } catch (err) {
    console.error("[WA] Falha ao iniciar socket:", err);
    st.status = "ERRO";
    st.conectando = false;
    st.ultimaAtualizacao = Date.now();
  }
}

export async function desconectarWhatsApp(limparSessao = true): Promise<void> {
  const st = getState();
  st.desconectadoManual = true;
  st.conectando = false;
  if (st.reconnectTimer) {
    clearTimeout(st.reconnectTimer);
    st.reconnectTimer = undefined;
  }
  if (st.socket) {
    try {
      if (limparSessao) {
        await st.socket.logout().catch(() => {});
      }
      st.socket.end(undefined);
    } catch {}
    st.socket = undefined;
  }
  st.status = "DESCONECTADO";
  st.qrCodeBase64 = null;
  st.numeroConectado = null;
  st.ultimaAtualizacao = Date.now();

  if (limparSessao && fs.existsSync(SESSION_FOLDER)) {
    try {
      fs.rmSync(SESSION_FOLDER, { recursive: true, force: true });
    } catch {}
  }
}

// Auto-restaurar sessão existente no boot do servidor
export function autoRestaurarSessao() {
  if (globalForWA.autoRestoreDone) return;
  globalForWA.autoRestoreDone = true;
  const credsPath = path.join(SESSION_FOLDER, "creds.json");
  if (fs.existsSync(credsPath)) {
    conectarWhatsApp(false).catch(() => {});
  }
}

autoRestaurarSessao();

// Heartbeat a cada 45s para manter a sessão ativa e reconectar automaticamente se cair
if (
  !globalForWA.heartbeatIniciado &&
  process.env.NEXT_PHASE !== "phase-production-build"
) {
  globalForWA.heartbeatIniciado = true;
  setInterval(() => {
    try {
      const st = getState();
      if (st.desconectadoManual || st.conectando) return;
      if (st.status === "AGUARDANDO_LEITURA" || st.status === "GERANDO_QR") return;

      const credsPath = path.join(SESSION_FOLDER, "creds.json");
      if (fs.existsSync(credsPath) && !isSocketOpen(st.socket)) {
        console.log("[WhatsApp Heartbeat] Sessão inativa detectada. Restaurando conexão...");
        conectarWhatsApp(false).catch(() => {});
      }
    } catch {}
  }, 45_000);
}

// ======================================================
// FILA DE DISPARO DIRETO COM PROTEÇÃO ANTI-BAN
// ======================================================

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function base64DataUrlToBuffer(dataUrl: string): Buffer {
  const base64Part = dataUrl.includes(",") ? dataUrl.split(",")[1] : dataUrl;
  return Buffer.from(base64Part, "base64");
}

export function obterStatusDisparo(): DisparoJobStatus | null {
  return globalForWA.disparoJob || null;
}

export function pausarDisparo(): DisparoJobStatus | null {
  if (globalForWA.disparoJob && globalForWA.disparoJob.estado === "RODANDO") {
    globalForWA.disparoJob.estado = "PAUSADO";
    globalForWA.disparoJob.mensagemStatus = "Disparo pausado pelo operador.";
    globalForWA.disparoJob.atualizadoEm = new Date().toISOString();
  }
  return globalForWA.disparoJob || null;
}

export function retomarDisparo(): DisparoJobStatus | null {
  if (globalForWA.disparoJob && globalForWA.disparoJob.estado === "PAUSADO") {
    globalForWA.disparoJob.estado = "RODANDO";
    globalForWA.disparoJob.mensagemStatus = "Retomando disparos...";
    globalForWA.disparoJob.atualizadoEm = new Date().toISOString();
  }
  return globalForWA.disparoJob || null;
}

export function cancelarDisparo(): DisparoJobStatus | null {
  if (
    globalForWA.disparoJob &&
    (globalForWA.disparoJob.estado === "RODANDO" ||
      globalForWA.disparoJob.estado === "PAUSADO")
  ) {
    globalForWA.disparoJob.estado = "CANCELADO";
    globalForWA.disparoJob.mensagemStatus = "Disparo cancelado pelo operador.";
    globalForWA.disparoJob.finalizadoEm = new Date().toISOString();
    globalForWA.disparoJob.atualizadoEm = new Date().toISOString();
  }
  return globalForWA.disparoJob || null;
}

export async function iniciarDisparoCampanha(params: {
  campanhaId: CampanhaId;
  campanhaNome: string;
  imagemBase64: string;
  legenda: string;
  contatos: ContatoDisparo[];
  antiBan: AntiBanConfig;
}): Promise<DisparoJobStatus> {
  const st = getState();
  if (st.status !== "CONECTADO" || !isSocketOpen(st.socket)) {
    throw new Error(
      "WhatsApp não está conectado. Escaneie o QR Code antes de iniciar o disparo."
    );
  }

  if (
    globalForWA.disparoJob &&
    (globalForWA.disparoJob.estado === "RODANDO" ||
      globalForWA.disparoJob.estado === "PAUSADO")
  ) {
    throw new Error("Já existe um disparo em andamento. Aguarde ou cancele o atual.");
  }

  const jobId = `job_${Date.now()}`;
  const agora = new Date().toISOString();
  const listaContatos: ContatoDisparo[] = params.contatos.map((c) => ({
    ...c,
    status: "PENDENTE",
    erroDetalhe: undefined,
    enviadoEm: undefined,
  }));

  const job: DisparoJobStatus = {
    id: jobId,
    campanhaId: params.campanhaId,
    campanhaNome: params.campanhaNome,
    estado: "RODANDO",
    total: listaContatos.length,
    processados: 0,
    enviados: 0,
    semWhatsapp: 0,
    erros: 0,
    iniciadoEm: agora,
    atualizadoEm: agora,
    antiBan: params.antiBan,
    mensagemStatus: "Iniciando fila de disparos...",
    contatos: listaContatos,
  };

  globalForWA.disparoJob = job;

  // Executa fila em background no servidor
  executarFilaDisparo(job, params.imagemBase64, params.legenda).catch((e) => {
    console.error("[Disparo] Erro fatal na fila:", e);
  });

  return job;
}

function estadoAtual(job: DisparoJobStatus): EstadoFilaDisparo {
  return job.estado;
}

async function executarFilaDisparo(
  job: DisparoJobStatus,
  imagemBase64: string,
  legenda: string
) {
  if (globalForWA.disparoLoopAtivo) return;
  globalForWA.disparoLoopAtivo = true;

  const imgBuffer = base64DataUrlToBuffer(imagemBase64);
  let enviadosNoLote = 0;

  try {
    for (let i = 0; i < job.contatos.length; i++) {
      // Aguarda enquanto estiver pausado
      while (estadoAtual(job) === "PAUSADO") {
        await sleep(1000);
      }

      if (estadoAtual(job) === "CANCELADO") {
        break;
      }

      const contato = job.contatos[i];
      const st = getState();

      // Se o socket caiu momentaneamente, aguarda até 20s pela reconexão
      if (!st.socket || !isSocketOpen(st.socket)) {
        job.mensagemStatus = "Aguardando reconexão do WhatsApp...";
        job.atualizadoEm = new Date().toISOString();
        let reconectou = false;
        for (let t = 0; t < 20; t++) {
          await sleep(1000);
          if (st.socket && isSocketOpen(st.socket)) {
            reconectou = true;
            break;
          }
          if (estadoAtual(job) === "CANCELADO") break;
        }
        if (estadoAtual(job) === "CANCELADO") break;
        if (!reconectou) {
          contato.status = "ERRO";
          contato.erroDetalhe = "WhatsApp desconectado durante o envio.";
          job.erros++;
          job.processados++;
          job.atualizadoEm = new Date().toISOString();
          continue;
        }
      }

      const sock = st.socket!;
      const numero = contato.normalizado;
      job.mensagemStatus = `Processando ${i + 1}/${job.total}: ${numero}`;
      job.atualizadoEm = new Date().toISOString();

      try {
        // 1. Verifica se o número possui WhatsApp antes de enviar
        const check = await sock.onWhatsApp(numero);
        const valido = Array.isArray(check) && check.length > 0 && check[0]?.exists;

        if (!valido || !check[0]?.jid) {
          contato.status = "SEM_WHATSAPP";
          contato.erroDetalhe = "Número não registrado no WhatsApp";
          contato.enviadoEm = new Date().toISOString();
          job.semWhatsapp++;
          job.processados++;
          job.atualizadoEm = new Date().toISOString();
          // Pequeno intervalo mesmo em número inválido para não sobrecarregar queries
          await sleep(1200);
          continue;
        }

        const jid = check[0].jid;

        // 2. Simulação anti-ban: digitando antes do envio
        try {
          await sock.sendPresenceUpdate("composing", jid);
          await sleep(randomInt(1400, 2600));
          await sock.sendPresenceUpdate("paused", jid);
        } catch {}

        // 3. Envio direto de Imagem + Legenda
        await sock.sendMessage(jid, {
          image: imgBuffer,
          caption: legenda || "",
        });

        contato.status = "ENVIADO";
        contato.enviadoEm = new Date().toISOString();
        job.enviados++;
        enviadosNoLote++;
      } catch (err: any) {
        contato.status = "ERRO";
        contato.erroDetalhe = err?.message || "Falha ao enviar mensagem";
        contato.enviadoEm = new Date().toISOString();
        job.erros++;
      }

      job.processados++;
      job.atualizadoEm = new Date().toISOString();

      if (i < job.contatos.length - 1 && job.estado === "RODANDO") {
        // Pausa de segurança por lote (anti-ban)
        if (
          job.antiBan.pausaLoteQtd > 0 &&
          enviadosNoLote >= job.antiBan.pausaLoteQtd
        ) {
          enviadosNoLote = 0;
          const segsLote = Math.max(10, job.antiBan.pausaLoteSeg);
          job.mensagemStatus = `Pausa anti-ban de lote (${segsLote}s) após ${job.antiBan.pausaLoteQtd} envios...`;
          job.atualizadoEm = new Date().toISOString();
          for (let s = 0; s < segsLote; s++) {
            if (job.estado !== "RODANDO") break;
            await sleep(1000);
          }
        } else {
          // Intervalo aleatório humanizado entre mensagens
          const minMs = Math.max(2, job.antiBan.delayMinSeg) * 1000;
          const maxMs = Math.max(minMs, job.antiBan.delayMaxSeg * 1000);
          const esperaMs = randomInt(minMs, maxMs);
          job.mensagemStatus = `Aguardando ${Math.round(esperaMs / 1000)}s (anti-ban) para o próximo envio...`;
          job.atualizadoEm = new Date().toISOString();
          const passos = Math.ceil(esperaMs / 1000);
          for (let s = 0; s < passos; s++) {
            if (job.estado !== "RODANDO") break;
            await sleep(1000);
          }
        }
      }
    }

    if (job.estado !== "CANCELADO") {
      job.estado = "CONCLUIDO";
      job.mensagemStatus = `Disparo concluído! ${job.enviados} enviados, ${job.semWhatsapp} sem WhatsApp, ${job.erros} erros.`;
    }
    job.finalizadoEm = new Date().toISOString();
    job.atualizadoEm = new Date().toISOString();

    appendHistory({
      id: job.id,
      campanhaId: job.campanhaId,
      campanhaNome: job.campanhaNome,
      iniciadoEm: job.iniciadoEm,
      finalizadoEm: job.finalizadoEm,
      total: job.total,
      enviados: job.enviados,
      semWhatsapp: job.semWhatsapp,
      erros: job.erros,
    });
  } finally {
    globalForWA.disparoLoopAtivo = false;
  }
}
