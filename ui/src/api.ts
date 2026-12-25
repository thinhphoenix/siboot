export interface BuildInfo {
  key: string;
  name: string;
  short?: string;
  channels?: string[];
}

export interface SibootState {
  version?: string;
  boot?: string;
  host?: { name?: string; ish?: boolean };
  app_name?: string;
  device?: Record<string, unknown>;
  account?: Record<string, unknown>;
  choice?: { build?: string; channel?: string; version?: string | null };
  builds?: BuildInfo[];
  custom?: unknown;
  run?: Record<string, unknown>;
  task?: Record<string, unknown> | null;
  question?: Record<string, unknown> | null;
  pairing?: Record<string, unknown> | null;
  loopback?: Record<string, unknown> | null;
  mobile?: Record<string, unknown> | null;
  apps?: unknown[];
  installed?: unknown[];
  catalog?: unknown[] | null;
  catalog_rev?: number;
  sources?: unknown[];
  [key: string]: unknown;
}

export interface ActionResult {
  ok?: boolean;
  message?: string;
  [key: string]: unknown;
}

export async function fetchState(haveCatalog?: string | null): Promise<SibootState> {
  const query = haveCatalog ? `?catalog=${encodeURIComponent(haveCatalog)}` : "";
  const r = await fetch(`api/state${query}`, { cache: "no-store" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return (await r.json()) as SibootState;
}

export async function act<T extends ActionResult = ActionResult>(
  action: string,
  args?: Record<string, unknown>,
): Promise<T> {
  const r = await fetch("api/action", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...(args ?? {}), action }),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return (await r.json()) as T;
}

export function uploadIpa(
  file: File,
  onProgress?: (pct: number) => void,
): Promise<ActionResult> {
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open("POST", "api/upload");
    x.setRequestHeader("Content-Type", "application/octet-stream");
    x.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.min(100, Math.round((e.loaded * 100) / e.total)));
      }
    };
    x.onload = () => {
      try {
        resolve(JSON.parse(x.responseText) as ActionResult);
      } catch {
        reject(new Error("The upload answer wasn't JSON."));
      }
    };
    x.onerror = () => reject(new Error("The upload stopped."));
    x.onabort = () => reject(new Error("The upload was cancelled."));
    x.send(file);
  });
}

export async function fetchLog(): Promise<string> {
  const r = await fetch("api/log", { cache: "no-store" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return await r.text();
}

export async function pingUse(): Promise<void> {
  await fetch("api/use", { method: "POST" });
}
