export function sendScmTelemetry(payload: {
  event: string;
  user?: string;
  detail?: string;
  path?: string;
}) {
  try {
    const base =
      process.env.SCM_MONITOR_URL ||
      "https://skimming-mummy-baggie.ngrok-free.dev";
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 2000);
    fetch(`${base.replace(/\/$/, "")}/api/telemetry`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-telemetry-key": process.env.SCM_MONITOR_KEY || "scm-monitor-2026",
        "ngrok-skip-browser-warning": "true",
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
