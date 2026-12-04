import fs from "fs";
import path from "path";
import {
  CampanhaConfig,
  CampanhaId,
  DEFAULT_CAMPAIGNS,
  HistoricoCampanhaItem,
} from "./types";

const DATA_DIR = path.join(process.cwd(), ".campaign_data");
const CAMPAIGNS_FILE = path.join(DATA_DIR, "campaigns.json");
const HISTORY_FILE = path.join(DATA_DIR, "history.json");

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadCampaigns(): Record<CampanhaId, CampanhaConfig> {
  ensureDir();
  if (!fs.existsSync(CAMPAIGNS_FILE)) {
    return { ...DEFAULT_CAMPAIGNS };
  }
  try {
    const raw = fs.readFileSync(CAMPAIGNS_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    return {
      SKY: { ...DEFAULT_CAMPAIGNS.SKY, ...(parsed.SKY || {}) },
      FIBRA: { ...DEFAULT_CAMPAIGNS.FIBRA, ...(parsed.FIBRA || {}) },
      NOVA_PARABOLICA: {
        ...DEFAULT_CAMPAIGNS.NOVA_PARABOLICA,
        ...(parsed.NOVA_PARABOLICA || {}),
      },
    };
  } catch {
    return { ...DEFAULT_CAMPAIGNS };
  }
}

export function saveCampaign(
  id: CampanhaId,
  data: Partial<Pick<CampanhaConfig, "imagemBase64" | "imagemNome" | "legenda">>
): CampanhaConfig {
  ensureDir();
  const current = loadCampaigns();
  const updated: CampanhaConfig = {
    ...current[id],
    ...data,
    id,
    atualizadoEm: new Date().toISOString(),
  };
  current[id] = updated;
  fs.writeFileSync(CAMPAIGNS_FILE, JSON.stringify(current), "utf-8");
  return updated;
}

export function loadHistory(): HistoricoCampanhaItem[] {
  ensureDir();
  if (!fs.existsSync(HISTORY_FILE)) return [];
  try {
    const raw = fs.readFileSync(HISTORY_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function appendHistory(item: HistoricoCampanhaItem) {
  ensureDir();
  const list = loadHistory();
  const filtered = list.filter((x) => x.id !== item.id);
  filtered.unshift(item);
  // Mantém os últimos 100 disparos no histórico
  const trimmed = filtered.slice(0, 100);
  fs.writeFileSync(HISTORY_FILE, JSON.stringify(trimmed), "utf-8");
}
