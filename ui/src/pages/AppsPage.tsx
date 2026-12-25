import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Button, Glass, Switch } from "glisse";
import type { SibootState } from "../api";
import { runAct } from "../actions";
import { MemoSegmented } from "../controls";
import { cap, expiry, fmtDate } from "../format";
import { pickIconFile } from "../iconPicker";
import {
  ChevronRightIcon,
  InstallIcon,
  LinkIcon,
  RefreshIcon,
  SealIcon,
  SlidersIcon,
  WarnIcon,
} from "../icons";
import { TaskBox } from "../TaskBox";

function obj(value: unknown): Record<string, any> {
  return value && typeof value === "object" ? (value as Record<string, any>) : {};
}

const ART: Record<string, string> = {
  iloaderx: "AppLogo",
  sidestore: "SideStoreLogo",
  livecontainer: "LiveContainerLogo",
  madeira: "MadeiraLogo",
  altstore: "AltStoreLogo",
  custom: "DownloadsLogo",
};

const MY_TAB_ITEMS = [
  { value: "apps", label: "My apps" },
  { value: "ids", label: "App IDs" },
];

// Autoload once per tab session, like the legacy page's ui.loaded.
let askedApps = false;
let askedSelf = false;

const needsRefresh = (app: Record<string, any>): boolean =>
  ["warning", "negative"].includes(expiry(Number(app.expires) || 0).tone);

export function RemoteIcon({ url, size = 40 }: { url?: unknown; size?: number }) {
  const ok = typeof url === "string" && url.startsWith("https://");
  const [src, setSrc] = useState(ok ? url : "");
  useEffect(() => {
    setSrc(ok ? url : "");
  }, [url, ok]);
  if (!src) {
    return (
      <span className="appicon remote-icon-fallback" style={{ width: size, height: size }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M12 4v10m0 0 4-4m-4 4-4-4M5 17v2h14v-2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    );
  }
  return (
    <img
      className="appicon"
      src={src}
      width={size}
      height={size}
      alt=""
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setSrc("")}
    />
  );
}

/** An app's own art (or chosen icon), its build's art, else its source's icon. */
function AppIcon({
  state,
  app,
  kept,
}: {
  state: SibootState;
  app: Record<string, any>;
  kept?: Record<string, any>;
}) {
  const icon =
    kept && kept.options && typeof kept.options.icon === "string" ? kept.options.icon : "";
  if (icon) {
    return (
      <img
        className="appicon"
        src={`api/icon?name=${encodeURIComponent(icon)}`}
        width={40}
        height={40}
        alt=""
      />
    );
  }
  const art = ART[String(app.build || "")];
  if (art) {
    return <img className="appicon" src={`assets/${art}.png`} width={40} height={40} alt="" />;
  }
  const catalog = Array.isArray(state.catalog) ? state.catalog.map(obj) : [];
  const c = app.original_id ? catalog.find((x) => x.bundle_id === app.original_id) : null;
  return <RemoteIcon url={c && c.icon} />;
}

export function UpdatesCard({
  state,
  busy,
  refresh,
  check = true,
}: {
  state: SibootState;
  busy: boolean;
  refresh: () => void;
  check?: boolean;
}) {
  const updates = Array.isArray(state.updates) ? state.updates.map(obj) : [];
  const selfUpdate = typeof state.self_update === "string" ? state.self_update : "";
  if (!check && !updates.length && !selfUpdate) return null;
  return (
    <section className="section updates-section">
      <div className="section-head-row">
        <h3 className="section-header">UPDATES</h3>
        {updates.length > 1 ? (
          <Button
            size="sm"
            disabled={busy}
            onClick={() => void runAct("update_all", undefined, refresh)}
          >
            Update all
          </Button>
        ) : null}
      </div>
      <Glass className="group" style={{ borderRadius: 16 }}>
        {updates.length || selfUpdate ? (
          <>
            {selfUpdate ? (
              <div className="row row-app">
                <img
                  className="appicon"
                  src="assets/SibootLogo.png"
                  width={40}
                  height={40}
                  alt=""
                />
                <span className="row-label row-stack-text">
                  <span className="row-title">siboot</span>
                  <span className="row-desc">
                    {String(state.version || "")} → {selfUpdate}
                  </span>
                </span>
                <Button
                  size="sm"
                  disabled={busy}
                  onClick={() => void runAct("update", undefined, refresh)}
                >
                  Update
                </Button>
              </div>
            ) : null}
            {updates.map((u, i) => (
              <div
                className="row row-app"
                key={String(u.bundle_id ?? `${u.name ?? "app"}-${i}`)}
              >
                <RemoteIcon url={u.icon} />
                <span className="row-label row-stack-text">
                  <span className="row-title">{String(u.name || "App")}</span>
                  <span className="row-desc">
                    {`${u.from ? `${String(u.from)} → ` : ""}${String(u.version ?? "")}${
                      u.channel ? ` · ${cap(String(u.channel))}` : ""
                    }`}
                  </span>
                </span>
                <Button
                  size="sm"
                  disabled={busy}
                  onClick={() =>
                    void runAct(
                      "update_app",
                      { bundle_id: u.bundle_id, name: u.name },
                      refresh,
                    )
                  }
                >
                  Update
                </Button>
              </div>
            ))}
          </>
        ) : (
          <div className="row">
            <span className="row-label placeholder">Your apps and siboot are up to date.</span>
          </div>
        )}
      </Glass>
      {check ? (
        <div className="section-actions">
          <Button disabled={busy} onClick={() => void runAct("check_updates", undefined, refresh)}>
            Check for updates
          </Button>
        </div>
      ) : null}
    </section>
  );
}

function TrackPicker({
  app,
  kept,
  state,
  refresh,
}: {
  app: Record<string, any>;
  kept: Record<string, any>;
  state: SibootState;
  refresh: () => void;
}) {
  const tracks = obj(state.tracks)[String(app.bundle_id)];
  const channels = Array.isArray(tracks)
    ? tracks.filter((t): t is string => typeof t === "string")
    : [];
  const key = channels.join("\n");
  // Keep the items array and callback stable across the 1.5 s poll: a fresh
  // one makes Glisse's SegmentedControl re-render and its thumb jitter.
  const items = useMemo(
    () => channels.map((t) => ({ value: t, label: t ? cap(t) : "Stable" })),
    [key],
  );
  const server = String(kept.channel || "");
  const [pending, setPending] = useState<string | null>(null);
  useEffect(() => {
    if (pending !== null && server === pending) setPending(null);
  }, [pending, server]);
  const latest = useRef({ app, refresh });
  latest.current = { app, refresh };
  const onChange = useCallback((value: string | number) => {
    const v = String(value);
    setPending(v);
    void runAct(
      "set_channel",
      { bundle_id: String(latest.current.app.bundle_id), channel: v },
      latest.current.refresh,
    ).then((r) => {
      if (r.ok === false) setPending((p) => (p === v ? null : p));
    });
  }, []);

  if (channels.length < 2) return null;
  return (
    <div className="app-opt-block">
      <div className="app-subhead">Updates</div>
      <MemoSegmented
        aria-label="Update track"
        items={items}
        value={pending ?? server}
        onValueChange={onChange}
      />
    </div>
  );
}

function AppOptions({
  app,
  kept,
  state,
  busy,
  refresh,
}: {
  app: Record<string, any>;
  kept: Record<string, any>;
  state: SibootState;
  busy: boolean;
  refresh: () => void;
}) {
  const o = obj(kept.options);
  const [memory, setMemory] = useState(o.increased_memory !== false);
  useEffect(() => {
    setMemory(o.increased_memory !== false);
  }, [o.increased_memory]);

  const bundleId = String(app.bundle_id);
  const name = String(app.name || bundleId);
  const change = (patch: Record<string, any>) =>
    void runAct("app_options", { bundle_id: bundleId, name, ...patch }, refresh);
  const summary = [
    o.remove_extensions
      ? "Extensions removed"
      : o.main_profile === false
        ? "App ID per extension"
        : "",
    o.app_id ? `App ID ${String(o.app_id)}` : "",
    o.copy ? String(o.copy) : "",
    o.name ? `Named ${String(o.name)}` : "",
    o.any_device ? "Every device" : "",
    o.file_sharing ? "Documents in Files" : "",
    o.min_ios ? `iOS ${String(o.min_ios)}+` : "",
  ]
    .filter(Boolean)
    .join(" · ");
  const lc = /^com\.kdt\.livecontainer/i.test(String(kept.original_id || ""));

  return (
    <div className="app-opts">
      <div className="row row-toggle app-opt-row">
        <span className="row-label">
          <span className="row-title">Increased Memory Limit</span>
          <span className="row-desc">Signed again with it, or without it.</span>
        </span>
        <Switch
          aria-label="Increased Memory Limit"
          checked={memory}
          disabled={busy}
          onCheckedChange={(v) => {
            setMemory(v);
            void runAct(
              "app_options",
              { bundle_id: bundleId, name, increased_memory: v },
              refresh,
            ).then((r) => {
              if (r.ok === false) setMemory(!v);
            });
          }}
        />
      </div>
      <div className="app-opt-buttons">
        <Button
          size="sm"
          disabled={busy}
          onClick={() => pickIconFile((icon) => change({ icon }))}
        >
          {o.icon ? "Change icon" : "Choose an icon"}
        </Button>
        {o.icon ? (
          <Button size="sm" disabled={busy} onClick={() => change({ icon: "" })}>
            App’s own icon
          </Button>
        ) : null}
        <Button
          size="sm"
          icon={<RefreshIcon />}
          disabled={busy}
          onClick={() => void runAct("sign_again", { bundle_id: bundleId, name }, refresh)}
        >
          Sign again
        </Button>
      </div>
      {lc ? (
        <div className="app-opt-block">
          <div className="app-subhead">LiveContainer</div>
          <p className="row-desc">
            Its JIT-less mode signs apps with the certificate siboot signs with.
          </p>
          <div className="app-opt-buttons">
            <Button
              size="sm"
              icon={<SealIcon />}
              disabled={busy}
              onClick={() => void runAct("lc_certificate", undefined, refresh)}
            >
              Give it the certificate
            </Button>
          </div>
        </div>
      ) : null}
      <TrackPicker app={app} kept={kept} state={state} refresh={refresh} />
      {summary ? <p className="app-opt-summary">{summary}</p> : null}
    </div>
  );
}

function AppRow({
  app,
  state,
  kept,
  busy,
  refresh,
}: {
  app: Record<string, any>;
  state: SibootState;
  kept?: Record<string, any>;
  busy: boolean;
  refresh: () => void;
}) {
  const [open, setOpen] = useState(false);
  const e = expiry(Number(app.expires) || 0);
  const name = String(app.name || app.bundle_id || "App");
  return (
    <div className="app-item">
      <div className="row row-app">
        <AppIcon state={state} app={app} kept={kept} />
        <span className="row-label row-stack-text">
          <span className="row-title">{name}</span>
          <span className="row-desc">
            {app.version ? `${String(app.version)} · ` : ""}
            <span className={`tone-${e.tone}`}>{e.text}</span>
          </span>
        </span>
        {kept ? (
          <button
            type="button"
            className="icon-btn"
            aria-label={`Options of ${name}`}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            <SlidersIcon />
          </button>
        ) : null}
        <Button
          size="sm"
          disabled={busy}
          onClick={() => void runAct("refresh", { bundle_id: app.bundle_id }, refresh)}
        >
          Refresh
        </Button>
      </div>
      {open && kept ? (
        <AppOptions app={app} kept={kept} state={state} busy={busy} refresh={refresh} />
      ) : null}
    </div>
  );
}

function AppIdsView({
  state,
  busy,
  refresh,
  onNavigate,
}: {
  state: SibootState;
  busy: boolean;
  refresh: () => void;
  onNavigate: (route: string) => void;
}) {
  const ids = state.app_ids;
  const info = obj(state.app_ids_info);
  if (ids == null) {
    return (
      <>
        <TaskBox state={state} tool="entitlements" refresh={refresh} onNavigate={onNavigate} />
        <Glass className="group" style={{ borderRadius: 16 }}>
          <div className="row">
            <span className="row-label row-desc">
              Each app you install, and each extension it keeps, takes an App ID.
            </span>
          </div>
          <div className="group-actions">
            <Button
              variant="filled"
              icon={<SealIcon />}
              disabled={busy}
              onClick={() => void runAct("app_ids", undefined, refresh)}
            >
              Load App IDs
            </Button>
          </div>
        </Glass>
      </>
    );
  }

  const rows = (Array.isArray(ids) ? ids.map(obj) : [])
    .slice()
    .sort((a, b) => Number(a.expires || Infinity) - Number(b.expires || Infinity));

  return (
    <>
      <TaskBox state={state} tool="entitlements" refresh={refresh} onNavigate={onNavigate} />
      <section className="section">
        <div className="section-head-row">
          <h3 className="section-header">APP IDS</h3>
          {info.free ? (
            <span className="tag">{`${String(info.left ?? "")} of ${String(info.max ?? "")} left`}</span>
          ) : null}
        </div>
        <Glass className="group" style={{ borderRadius: 16 }}>
          {rows.length ? (
            rows.map((a, i) => {
              const id = String(a.identifier || a.name || i);
              const e = a.expires ? expiry(Number(a.expires)) : null;
              return (
                <div className="row row-appid" key={id}>
                  <span className="row-label row-stack-text">
                    <span className="row-title">{String(a.title || a.name || id)}</span>
                    {a.note ? (
                      <span className="row-desc">
                        <span className="tag">{String(a.note)}</span>
                      </span>
                    ) : null}
                    <span className="row-desc break">{id}</span>
                  </span>
                  <span className="row-end">
                    {!a.app ? (
                      <span className="row-desc tone-warning">Not on this iPhone</span>
                    ) : null}
                    {e ? <span className="row-desc">{`until ${fmtDate(Number(a.expires))}`}</span> : null}
                  </span>
                </div>
              );
            })
          ) : (
            <div className="row">
              <span className="row-label placeholder">No App IDs yet.</span>
            </div>
          )}
        </Glass>
        <p className="section-footer">
          Each app and each of its extensions needs one.
          {info.free ? " They free up 7 days after they were made." : ""}
        </p>
        <div className="section-actions row-actions">
          <Button
            disabled={busy}
            onClick={() => void runAct("app_ids", undefined, refresh)}
          >
            Reload
          </Button>
          <Button icon={<ChevronRightIcon />} onClick={() => onNavigate("tools/entitlements")}>
            Capabilities
          </Button>
        </div>
      </section>
    </>
  );
}

export function AppsPage({
  state,
  refresh,
  onNavigate,
}: {
  state: SibootState;
  refresh: () => void;
  onNavigate: (route: string) => void;
}) {
  const device = obj(state.device);
  const account = obj(state.account);
  const run = obj(state.run);
  const task = state.task ? obj(state.task) : null;
  const busy = !!run.running || !!task?.running;
  const paired = device.paired === true;
  const appsLoaded = Array.isArray(state.apps);
  const mine = appsLoaded ? state.apps!.map(obj).filter((a) => a.by_siboot) : null;
  const installed = Array.isArray(state.installed) ? state.installed.map(obj) : [];
  const signedIn = !!account.email;

  const [myTab, setMyTab] = useState<"apps" | "ids">("apps");
  const tabCtx = useRef({ appIds: state.app_ids, busy, refresh });
  tabCtx.current = { appIds: state.app_ids, busy, refresh };

  // My Apps reads the iPhone's apps once when opened (only while paired).
  useEffect(() => {
    if (appsLoaded) {
      askedApps = false;
      return;
    }
    if (paired && !busy && !askedApps) {
      askedApps = true;
      void runAct("apps", { auto: true }, refresh, true);
    }
  }, [appsLoaded, paired, busy, refresh]);

  // Whether a newer siboot is published, once a page.
  useEffect(() => {
    if (askedSelf) return;
    askedSelf = true;
    void runAct("check_self_update", undefined, refresh, true);
  }, [refresh]);

  useEffect(() => {
    if (!signedIn && myTab === "ids") setMyTab("apps");
  }, [signedIn, myTab]);

  // Stable callback + items for the segmented control: polling must not
  // re-render it, or its thumb jitters (the same fix as Install's channel).
  const onMyTabChange = useCallback((value: string | number) => {
    const v = String(value) === "ids" ? "ids" : "apps";
    setMyTab(v);
    const c = tabCtx.current;
    if (v === "ids" && c.appIds == null && !c.busy) {
      void runAct("app_ids", undefined, c.refresh, true);
    }
  }, []);

  let subtitle: ReactNode;
  if (mine && mine.length) {
    const soon = mine.filter(needsRefresh).length;
    subtitle = (
      <span className="title-status">
        <span className={`dot ${soon ? "warn" : "good"}`} />
        <span>
          {soon
            ? `${soon} ${soon === 1 ? "app needs" : "apps need"} refreshing`
            : `${mine.length} ${mine.length === 1 ? "app" : "apps"}`}
        </span>
      </span>
    );
  }

  const lasts =
    account.free === false
      ? "Apps on a paid team last a year."
      : "Apps on a free Apple ID last 7 days. Refresh starts them again.";

  const goInstall = () => onNavigate("install");

  return (
    <div className="page">
      <header className="page-title">
        <h2>My Apps</h2>
        {subtitle ? <p>{subtitle}</p> : null}
      </header>

      {signedIn ? (
        <div className="apps-tabs">
          <MemoSegmented
            aria-label="My Apps sections"
            items={MY_TAB_ITEMS}
            value={myTab}
            onValueChange={onMyTabChange}
          />
        </div>
      ) : null}

      {signedIn && myTab === "ids" ? (
        <AppIdsView state={state} busy={busy} refresh={refresh} onNavigate={onNavigate} />
      ) : (
        <>
          <TaskBox state={state} tool="apps" refresh={refresh} onNavigate={onNavigate} />

          {!paired ? (
            installed.length ? (
              <section className="section refresh-section">
                <Glass className="group" style={{ borderRadius: 16 }}>
                  <div className="row">
                    <span className="row-label row-desc">
                      Pair this iPhone again to see the apps siboot installed.
                    </span>
                  </div>
                  <div className="group-actions">
                    <Button icon={<LinkIcon />} onClick={() => onNavigate("tools/pairing")}>
                      Pairing
                    </Button>
                  </div>
                </Glass>
              </section>
            ) : (
              <section className="section">
                <Glass className="group" style={{ borderRadius: 16 }}>
                  <div className="row">
                    <span className="row-label row-desc">
                      Apps siboot installs show up here, with how long they have left.
                    </span>
                  </div>
                  <div className="group-actions">
                    <Button icon={<InstallIcon />} onClick={goInstall}>
                      Go to Install
                    </Button>
                  </div>
                </Glass>
              </section>
            )
          ) : mine == null ? (
            <section className="section">
              <Glass className="group" style={{ borderRadius: 16 }}>
                <div className="row">
                  <span className="row-label row-desc">{lasts}</span>
                </div>
                <div className="group-actions">
                  <Button
                    variant="filled"
                    disabled={busy}
                    onClick={() => void runAct("apps", undefined, refresh)}
                  >
                    Load apps
                  </Button>
                </div>
              </Glass>
            </section>
          ) : mine.length === 0 ? (
            <section className="section">
              <Glass className="group" style={{ borderRadius: 16 }}>
                <div className="row">
                  <span className="row-label row-desc">
                    None of the apps siboot installed is on this iPhone.
                  </span>
                </div>
                <div className="group-actions">
                  <Button icon={<InstallIcon />} onClick={goInstall}>
                    Go to Install
                  </Button>
                  <Button
                    disabled={busy}
                    onClick={() => void runAct("apps", undefined, refresh)}
                  >
                    Reload
                  </Button>
                </div>
              </Glass>
            </section>
          ) : (
            <>
              <UpdatesCard state={state} busy={busy} refresh={refresh} />
              <section className="section">
                <Glass className="group" style={{ borderRadius: 16 }}>
                  <div className="group-actions">
                    <Button
                      variant="filled"
                      icon={<RefreshIcon />}
                      disabled={busy}
                      style={{ flex: "1 1 auto" }}
                      onClick={() => void runAct("refresh", undefined, refresh)}
                    >
                      {mine.length > 1 ? "Refresh all" : "Refresh"}
                    </Button>
                    <Button
                      disabled={busy}
                      onClick={() => void runAct("apps", undefined, refresh)}
                    >
                      Reload
                    </Button>
                  </div>
                </Glass>
                <p className="section-footer">{lasts}</p>
              </section>
              <section className="section">
                <Glass className="group app-list" style={{ borderRadius: 16 }}>
                  {mine.map((a) => (
                    <AppRow
                      key={String(a.bundle_id)}
                      app={a}
                      state={state}
                      kept={installed.find((k) => k.bundle_id === a.bundle_id)}
                      busy={busy}
                      refresh={refresh}
                    />
                  ))}
                </Glass>
              </section>
            </>
          )}
        </>
      )}
    </div>
  );
}
