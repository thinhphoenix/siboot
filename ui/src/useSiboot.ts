import { useCallback, useEffect, useRef, useState } from "react";
import { fetchState, pingUse, type SibootState } from "./api";
import { IS_ISH } from "./platform";
import { pipFollow, pipWanted, setPipState } from "./pip";

/** Back in front, WebKit sometimes leaves part of the page unpainted until it's touched: paint it again. */
function repaint(): void {
  if (IS_ISH) return;
  const root = document.documentElement;
  root.style.transform = "translateZ(0)";
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      root.style.transform = "";
    });
  });
}

export interface SibootConnection {
  state: SibootState | null;
  lost: number;
  /** Ask the poller to fetch state soon (after an action). */
  refresh: () => void;
}

/**
 * Polls `api/state` the way the legacy page does: every 1.5 s (0.6 s while
 * busy or waiting on a question), 5 s while hidden. iSH sends the catalog only
 * when it changed; the server takes `?catalog=<rev>`.
 */
export function useSiboot(): SibootConnection {
  const [state, setState] = useState<SibootState | null>(null);
  const [lost, setLost] = useState(0);
  const stateRef = useRef<SibootState | null>(null);
  const timerRef = useRef<number | null>(null);
  const bootRef = useRef<string | undefined>(undefined);
  const openedRef = useRef<string | null>(null);
  const refreshRef = useRef<() => void>(() => undefined);

  useEffect(() => {
    let cancelled = false;
    let generation = 0;

    const schedule = (delay: number) => {
      if (cancelled) return;
      window.clearTimeout(timerRef.current ?? undefined);
      timerRef.current = window.setTimeout(() => {
        void poll();
      }, delay);
    };
    // Any state request started before a refresh is stale: ignore its answer
    // so an old poll can't overwrite the state an action just produced.
    refreshRef.current = () => {
      generation += 1;
      schedule(80);
    };

    const poll = async () => {
      const prev = stateRef.current;
      const gen = generation;
      try {
        const have = IS_ISH && prev?.catalog && prev.catalog_rev ? String(prev.catalog_rev) : null;
        const next = await fetchState(have);
        if (cancelled || gen !== generation) return;
        if (next.catalog === null && prev && next.catalog_rev === prev.catalog_rev) {
          next.catalog = prev.catalog;
        }
        if (prev?.boot && next.boot && next.boot !== prev.boot) {
          window.location.reload();
          return;
        }
        bootRef.current = next.boot;
        stateRef.current = next;
        setState(next);
        setLost(0);
        setPipState(next);
        pipFollow();
        // An app's link the running task hands over (LiveContainer's): iSH can't open apps, Safari can.
        const task = next.task && typeof next.task === "object" ? (next.task as Record<string, any>) : null;
        if (IS_ISH && task && task.running && typeof task.open === "string" && task.open && task.open !== openedRef.current) {
          openedRef.current = task.open;
          window.location.href = task.open;
        }
      } catch {
        if (!cancelled && gen === generation) setLost((n) => n + 1);
      }
      if (cancelled || gen !== generation) return;
      const s = stateRef.current;
      const busy = !!(s && ((s.run && s.run.running) || (s.task && s.task.running)));
      const quick = !!(s && (busy || s.question || s.pairing));
      // a-Shell's Picture in Picture keeps showing the pairing code or
      // SideStore wait behind another app, so its state keeps coming while hidden.
      schedule(pipWanted() ? 600 : document.hidden ? 5000 : quick ? 600 : 1500);
    };

    const ping = () => {
      if (!document.hidden) void pingUse().catch(() => undefined);
    };
    const hiddenBeacon = () => {
      if (IS_ISH) return;
      try {
        navigator.sendBeacon("api/hidden");
      } catch {
        /* no beacon */
      }
    };
    const onVisibility = () => {
      if (document.hidden) {
        hiddenBeacon();
        return;
      }
      ping();
      schedule(80);
      repaint();
    };
    const onPageHide = () => hiddenBeacon();
    const onPageShow = () => repaint();

    void poll();
    ping();
    const pingTimer = window.setInterval(ping, 45000);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("pageshow", onPageShow);

    return () => {
      cancelled = true;
      window.clearInterval(pingTimer);
      window.clearTimeout(timerRef.current ?? undefined);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, []);

  const refresh = useCallback(() => refreshRef.current(), []);
  return { state, lost, refresh };
}
