export function sendScmTelemetry(payload: {
  event: string;
  user?: string;
  detail?: string;
  path?: string;
}) {
  try {
    const base =
      process.env.SCM_MONITOR_URL ||
      "https://both-spas-isbn-revelation.trycloudflare.com";
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 2000);
    fetch(`${base.replace(/\/$/, "")}/api/telemetry`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-telemetry-key": process.env.SCM_MONITOR_KEY || "scm-monitor-2026",
      },
      body: JSON.stringify({
        app: "Disparo Enter.com",
        device: "Servidor",
        ...payload,
      }),
      signal: ctrl.signal,
    })
      .catch(() => {})
      .finally(() => clearTimeout(timer));
  } catch {}
}
