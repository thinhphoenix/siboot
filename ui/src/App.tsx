import { useCallback, useEffect, useMemo, useState } from "react";
import { Button, Spinner } from "glisse";
import { MemoTabBar } from "./controls";
import type { SibootState } from "./api";
import { AppsIcon, GearIcon, InfoIcon, InstallIcon, ToolsIcon } from "./icons";
import { useSiboot } from "./useSiboot";
import { InstallPage } from "./pages/InstallPage";
import { AppsPage } from "./pages/AppsPage";
import { ToolsPage } from "./pages/ToolsPage";
import { AboutPage } from "./pages/AboutPage";
import { SettingsSheet } from "./pages/SettingsSheet";
import { clearToast, runAct, useToast } from "./actions";
import { Overlays } from "./overlays";

type TabKey = "install" | "apps" | "tools" | "about";
type Tone = "good" | "warn" | "muted";

const TABS = [
  { value: "install", label: "Install", icon: <InstallIcon /> },
  { value: "apps", label: "My Apps", icon: <AppsIcon /> },
  { value: "tools", label: "Tools", icon: <ToolsIcon /> },
  { value: "about", label: "About", icon: <InfoIcon /> },
];

function obj(value: unknown): Record<string, any> {
  return value && typeof value === "object" ? (value as Record<string, any>) : {};
}

function statusOf(state: SibootState | null): { tone: Tone; text: string } {
  if (!state) return { tone: "muted", text: "Connecting" };
  const d = obj(state.device);
  if (d.paired === true) {
    if (d.vpn === false) return { tone: "warn", text: d.name ? String(d.name) : "Paired" };
    return { tone: "good", text: d.name ? String(d.name) : "Paired" };
  }
  if (d.vpn === true) return { tone: "good", text: "Loopback on" };
  return { tone: "muted", text: "Not paired" };
}

function Loading({ lost }: { lost: number }) {
  return (
    <div className="loading" role="status" aria-live="polite">
      <Spinner size="lg" aria-label="Talking to siboot" />
      <p className="loading-title">{lost >= 3 ? "siboot isn't answering" : "Connecting…"}</p>
      {lost >= 3 ? <p className="footnote">Is siboot still running? Retrying automatically.</p> : null}
    </div>
  );
}

export function App() {
  const { state, lost, refresh } = useSiboot();
  const [tab, setTab] = useState<TabKey>("install");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toolsRoute, setToolsRoute] = useState("");
  const status = useMemo(() => statusOf(state), [state]);
  const onTabChange = useCallback((value: string | null) => {
    if (!value) return;
    setTab(value as TabKey);
    setToolsRoute("");
  }, []);
  const onNavigate = useCallback((route: string) => {
    if (route === "tools" || route === "tools/") {
      setTab("tools");
      setToolsRoute("");
    } else if (route.startsWith("tools/")) {
      setTab("tools");
      setToolsRoute(route.slice("tools/".length));
    } else if (route.startsWith("myapps") || route === "apps") setTab("apps");
    else if (route === "settings") setSettingsOpen(true);
    else if (route === "about") setTab("about");
    else setTab("install");
  }, []);
  const toast = useToast();
  const hasState = !!state;
  const busy = !!(state && ((state.run && state.run.running) || (state.task && (state.task as Record<string, any>).running)));

  // The network, tunnel and Wi-Fi are checked as the page opens, and every
  // 30 s while the Install tab is in front and siboot is idle (legacy parity).
  useEffect(() => {
    void runAct("check", undefined, refresh, true);
  }, [refresh]);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (hasState && !document.hidden && tab === "install" && !busy) {
        void runAct("check", undefined, refresh, true);
      }
    }, 30000);
    return () => window.clearInterval(id);
  }, [hasState, tab, busy, refresh]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => clearToast(toast.id), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  return (
    <div className="app" data-theme="dark">
      <div className="backdrop" data-glisse-backdrop="" aria-hidden="true" />

      <div className="shell">
        <header className="topbar">
          <div className="brand">
            <img
              className="brand-logo"
              src="assets/SibootLogo.png?v=2"
              alt=""
              width={30}
              height={30}
            />
            <span className="brand-name">siboot</span>
          </div>
          <div className="topbar-actions">
            <span className="status">
              <span className={`dot ${status.tone}`} />
              <span>{status.text}</span>
            </span>
            <Button size="md" className="topbar-gear" icon={<GearIcon />} aria-label="Settings" onClick={() => setSettingsOpen(true)} />
          </div>
        </header>

        <main className="content">
          {!state ? (
            <Loading lost={lost} />
          ) : tab === "install" ? (
            <InstallPage state={state} refresh={refresh} onNavigate={onNavigate} />
          ) : tab === "apps" ? (
            <AppsPage state={state} refresh={refresh} onNavigate={onNavigate} />
          ) : tab === "tools" ? (
            <ToolsPage
              state={state}
              refresh={refresh}
              onNavigate={onNavigate}
              route={toolsRoute}
            />
          ) : (
            <AboutPage state={state} refresh={refresh} />
          )}
        </main>
      </div>

      <div className="tabbar-dock">
        <MemoTabBar
          items={TABS}
          value={tab}
          onValueChange={onTabChange}
          aria-label="Sections"
        />
      </div>

      <Overlays state={state} lost={lost} refresh={refresh} onNavigate={onNavigate} />
      <SettingsSheet
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        state={state}
        refresh={refresh}
      />
      {toast ? (
        <div className={`toast${toast.bad ? " bad" : ""}`} role="status" aria-live="polite">
          {toast.text}
        </div>
      ) : null}
    </div>
  );
}
