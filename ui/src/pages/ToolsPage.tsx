import { Glass } from "glisse";
import type { SibootState } from "../api";
import { AppsView, PairingView, ProfilesView } from "./tools/AppsPairingViews";
import { CertsView } from "./tools/CertsView";
import { DevicesView } from "./tools/DevicesView";
import { EntitlementsView, JitView } from "./tools/JitViews";
import { SourceAppView, SourcesView } from "./tools/SourcesView";

const TOOLS: { id: string; title: string; art: string }[] = [
  { id: "pairing", title: "Pairing", art: "PairingLogo" },
  { id: "devices", title: "Devices", art: "DevicesLogo" },
  { id: "jit", title: "JIT", art: "JITLogo" },
  { id: "certs", title: "Certificates", art: "CertsLogo" },
  { id: "entitlements", title: "Entitlements", art: "EntitlementsLogo" },
  { id: "apps", title: "Sideloaded apps", art: "AppsLogo" },
  { id: "profiles", title: "Profiles", art: "ProfilesLogo" },
  { id: "sources", title: "Sources", art: "SourcesLogo" },
];

export function ToolsPage({
  state,
  refresh,
  onNavigate,
  route,
}: {
  state: SibootState;
  refresh: () => void;
  onNavigate: (route: string) => void;
  route: string;
}) {
  if (route === "pairing") {
    return <PairingView state={state} refresh={refresh} onNavigate={onNavigate} />;
  }
  if (route === "apps") {
    return <AppsView state={state} refresh={refresh} onNavigate={onNavigate} />;
  }
  if (route === "profiles") {
    return <ProfilesView state={state} refresh={refresh} onNavigate={onNavigate} />;
  }
  if (route === "certs") {
    return <CertsView state={state} refresh={refresh} onNavigate={onNavigate} />;
  }
  if (route === "devices") {
    return <DevicesView state={state} refresh={refresh} onNavigate={onNavigate} />;
  }
  if (route === "jit") {
    return <JitView state={state} refresh={refresh} onNavigate={onNavigate} />;
  }
  if (route === "entitlements") {
    return <EntitlementsView state={state} refresh={refresh} onNavigate={onNavigate} />;
  }
  if (route === "sources") {
    return (
      <SourcesView
        state={state}
        refresh={refresh}
        onNavigate={onNavigate}
        onOpenSource={(key) => onNavigate(`tools/sources/${encodeURIComponent(key)}`)}
        onBack={() => onNavigate("tools")}
      />
    );
  }
  if (route.startsWith("sources/")) {
    let key = route.slice("sources/".length);
    try {
      key = decodeURIComponent(key);
    } catch {
      /* keep the raw key */
    }
    return (
      <SourceAppView
        state={state}
        refresh={refresh}
        appKey={key}
        onBack={() => onNavigate("tools/sources")}
        onNavigate={onNavigate}
      />
    );
  }

  const updates = Array.isArray(state.updates) ? state.updates.length : 0;
  return (
    <div className="page">
      <header className="page-title">
        <h2>Tools</h2>
        <p>Pairing, certificates, sources and more.</p>
      </header>
      <Glass className="tool-grid" role="list" style={{ borderRadius: 16 }}>
        {TOOLS.map((t) => (
          <button
            key={t.id}
            type="button"
            className="tool-tile"
            role="listitem"
            onClick={() => onNavigate(`tools/${t.id}`)}
          >
            <span className="tool-tile-icon">
              <img src={`assets/${t.art}.png`} width={44} height={44} alt="" />
            </span>
            <span className="tool-tile-name">{t.title}</span>
            <span className="tool-tile-chevron" aria-hidden="true">›</span>
            {t.id === "sources" && updates > 0 ? (
              <span className="tool-tile-badge" aria-label={`${updates} updates`}>
                {updates}
              </span>
            ) : null}
          </button>
        ))}
      </Glass>
    </div>
  );
}
