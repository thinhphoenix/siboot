import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button, Glass, Progress, Spinner, Switch } from "glisse";
import { MemoSegmented } from "../controls";
import type { SibootState } from "../api";
import { uploadIpa } from "../api";
import { runAct, showToast } from "../actions";
import { showLocalPopup, showRunPopup } from "../overlayStore";
import { IS_ISH } from "../platform";
import { startPip, stopPip } from "../pip";
import { TaskBox } from "../TaskBox";
import { ImportPairingButton, pairingFileHelp } from "./tools/AppsPairingViews";
import { LinkIcon, ShareIcon } from "../icons";

const ART: Record<string, string> = {
  iloaderx: "AppLogo",
  sidestore: "SideStoreLogo",
  livecontainer: "LiveContainerLogo",
  madeira: "MadeiraLogo",
  altstore: "AltStoreLogo",
  custom: "DownloadsLogo",
};

const DEFAULT_OPTIONS: Record<string, any> = {
  remove_extensions: false,
  main_profile: true,
  increased_memory: true,
  any_device: false,
  file_sharing: false,
  icon: "",
  app_id: "",
  copy: "",
  name: "",
  min_ios: "",
};

function fmtSize(n?: number): string {
  if (!n) return "";
  return n >= 1_048_576 ? `${(n / 1_048_576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
}

function Check({ className = "" }: { className?: string }) {
  return (
    <svg className={`check ${className}`} viewBox="0 0 24 24" aria-hidden="true">
      <path d="m5 12.5 4.3 4.3L19 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Row({ label, value, selected }: { label: React.ReactNode; value?: React.ReactNode; selected?: boolean }) {
  return (
    <div className={`row${selected ? " is-selected" : ""}`}>
      <span className="row-label">{label}</span>
      {selected ? <Check className="row-check" /> : null}
      {value !== undefined && value !== null ? <span className="row-value">{value}</span> : null}
    </div>
  );
}

function ToggleRow({
  title,
  desc,
  checked,
  disabled,
  onChange,
}: {
  title: string;
  desc: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="row row-toggle">
      <span className="row-label">
        <span className="row-title">{title}</span>
        <span className="row-desc">{desc}</span>
      </span>
      <Switch aria-label={title} checked={checked} disabled={disabled} onCheckedChange={onChange} />
    </div>
  );
}

function Section({ header, children, footer }: { header?: string; footer?: string; children: React.ReactNode }) {
  return (
    <section className="section">
      {header ? <h3 className="section-header">{header}</h3> : null}
      <Glass className="group" style={{ borderRadius: 22 }}>
        {children}
      </Glass>
      {footer ? <p className="section-footer">{footer}</p> : null}
    </section>
  );
}

function StepMark({ status }: { status: string }) {
  if (status === "active") return <Spinner size="sm" aria-label="Working" />;
  if (status === "done") return <Check className="step-check" />;
  if (status === "failed") return <span className="step-fail" aria-hidden="true">!</span>;
  return <span className="step-dot" aria-hidden="true" />;
}

function ReqBox({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) {
  return (
    <Glass className="group req-box" style={{ borderRadius: 22 }}>
      <div className="row row-stack">
        <span className="row-title">{title}</span>
        <span className="row-desc">{desc}</span>
      </div>
      <div className="group-actions">{children}</div>
    </Glass>
  );
}

function InstallRequirement({
  state,
  refresh,
  onNavigate,
}: {
  state: SibootState;
  refresh: () => void;
  onNavigate: (route: string) => void;
}) {
  const d = (state.device && typeof state.device === "object" ? state.device : {}) as Record<string, any>;
  const v = (state.devices && typeof state.devices === "object" ? state.devices : {}) as Record<string, any>;
  const other =
    v.target && Array.isArray(v.others)
      ? (v.others as unknown[]).map((o) => (o && typeof o === "object" ? (o as Record<string, any>) : {})).find((o) => o.udid === v.target) || null
      : null;
  const out: React.ReactNode[] = [];
  if (other && d.vpn === false) {
    out.push(
      <ReqBox
        key="other"
        title="Keep both iPhones on the same Wi-Fi"
        desc={`siboot reaches ${String(other.name || "the other iPhone")} over Wi-Fi. Unlock it, then check again.`}
      >
        <Button size="sm" onClick={() => void runAct("check", undefined, refresh)}>Check again</Button>
        <Button size="sm" onClick={() => onNavigate("tools/devices")}>Devices</Button>
      </ReqBox>,
    );
  }
  if (!state.self_pair && d.paired !== true) {
    out.push(
      <ReqBox
        key="pairing"
        title="Import a pairing file"
        desc={`iOS ${String(state.this_ios || "")} can’t pair with itself, so siboot connects with a pairing file made on a computer. ${pairingFileHelp(state)}`}
      >
        <ImportPairingButton state={state} refresh={refresh} />
      </ReqBox>,
    );
  }
  if (d.vpn === false) {
    const loopback =
      state.loopback && typeof state.loopback === "object"
        ? (state.loopback as Record<string, any>)
        : null;
    if (loopback) {
      out.push(
        <ReqBox
          key="loopback"
          title="Turn on Loopback"
          desc={
            loopback.server === "taken"
              ? "Another app holds WireGuard’s port: swipe it away in the App Switcher."
              : "siboot reaches this iPhone through Loopback, a VPN in WireGuard."
          }
        >
          <Button
            size="sm"
            icon={<LinkIcon />}
            onClick={() =>
              showLocalPopup({ loopback: true, closeWhenOn: !IS_ISH && d.vpn !== true })
            }
          >
            Set up Loopback
          </Button>
          <Button size="sm" onClick={() => void runAct("check", undefined, refresh)}>Check again</Button>
        </ReqBox>,
      );
    } else {
      out.push(
        <ReqBox key="loopback" title="Connect LocalDevVPN" desc="Open LocalDevVPN and tap Connect.">
          <Button size="sm" onClick={() => void runAct("check", undefined, refresh)}>Check again</Button>
        </ReqBox>,
      );
    }
  }
  return out.length ? <section className="section req-section">{out}</section> : null;
}

export function InstallPage({
  state,
  refresh,
  onNavigate,
}: {
  state: SibootState;
  refresh: () => void;
  onNavigate: (route: string) => void;
}) {
  const builds = Array.isArray(state.builds) ? state.builds : [];
  const choice = state.choice ?? {};
  const selectedKey = choice.build ?? builds[0]?.key ?? "iloaderx";
  const selected = builds.find((b) => b.key === selectedKey) ?? builds[0];
  const serverChannel = choice.channel ?? "stable";
  const channels = selected?.channels?.length ? selected.channels : ["stable"];
  const customMode = selectedKey === "custom";
  const versionsKey = `${selectedKey}|${serverChannel}`;

  const run = (state.run ?? {}) as Record<string, any>;
  const task = (state.task ?? null) as Record<string, any> | null;
  const optionsFromServer = { ...DEFAULT_OPTIONS, ...((state.options as Record<string, any>) ?? {}) };
  const [optOverride, setOptOverride] = useState<Record<string, any>>({});
  const options = { ...optionsFromServer, ...optOverride };

  const [upload, setUpload] = useState<{ name: string; pct: number } | null>(null);
  const [link, setLink] = useState("");
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [askedVersions, setAskedVersions] = useState<string | null>(null);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [deviceName, setDeviceName] = useState(String(options.name || ""));
  const [minIos, setMinIos] = useState(String(options.min_ios || ""));
  const [appId, setAppId] = useState(String(options.app_id || ""));

  // Glisse's segmented control is controlled: on press it lifts the thumb to
  // the segment under the finger, then springs to `value`. Waiting for the
  // choose action and the next state poll before changing `value` made the
  // thumb spring back and forth. Take the clicked channel at once and keep it
  // until state catches up.
  const [pendingChannel, setPendingChannel] = useState<string | null>(null);
  const [chooseCount, setChooseCount] = useState(0);
  const channel = pendingChannel ?? serverChannel;

  const fileRef = useRef<HTMLInputElement>(null);
  const iconRef = useRef<HTMLInputElement>(null);

  const busy = !!run.running || !!task?.running || !!upload;
  const installTask = task && task.tool === "install" ? task : null;
  const custom = (state.custom ?? null) as Record<string, any> | null;

  const installToLc = async () => {
    const name = custom?.name || "";
    if (!IS_ISH) startPip("lc");
    const j = await runAct("lc_install_local", { name }, refresh);
    if (!IS_ISH && j.ok === false) stopPip();
  };
  const versions = (state.versions ?? null) as Record<string, any> | null;
  const versionsForBuild = versions && versions.key === versionsKey ? versions : null;
  const pickedVersion = (choice.version ?? null) as Record<string, any> | null;

  useEffect(() => {
    setOptOverride({});
    setAskedVersions(null);
    setAdvancedOpen(false);
  }, [selectedKey, channel]);

  useEffect(() => {
    if (chooseCount === 0 && pendingChannel && serverChannel === pendingChannel) {
      setPendingChannel(null);
    }
  }, [chooseCount, pendingChannel, serverChannel]);

  useEffect(() => {
    setDeviceName(String(optionsFromServer.name || ""));
    setMinIos(String(optionsFromServer.min_ios || ""));
    setAppId(String(optionsFromServer.app_id || ""));
  }, [optionsFromServer.name, optionsFromServer.min_ios, optionsFromServer.app_id, selectedKey]);

  useEffect(() => {
    if (!advancedOpen || customMode) return;
    if (versionsForBuild || askedVersions === versionsKey) return;
    setAskedVersions(versionsKey);
    void runAct("load_versions", undefined, refresh, true);
  }, [advancedOpen, askedVersions, customMode, refresh, versionsForBuild, versionsKey]);

  const choose = (build: string, nextChannel: string) => {
    if (busy) return;
    setPendingChannel(nextChannel);
    setChooseCount((n) => n + 1);
    void runAct("choose", { build, channel: nextChannel }, refresh)
      .then((r) => {
        if (r.ok === false) {
          setPendingChannel((p) => (p === nextChannel ? null : p));
        }
      })
      .finally(() => setChooseCount((n) => Math.max(0, n - 1)));
  };

  // Keep props passed to Glisse's SegmentedControl stable across the 1.5 s
  // state poll: fresh `items` / callbacks on every render restarted its lens
  // animation and made the segment jitter while idle.
  const channelKey = channels.join("|");
  const channelItems = useMemo(
    () => channels.map((c) => ({ value: c, label: c === "nightly" ? "Nightly" : "Stable" })),
    [channelKey],
  );
  const chooseRef = useRef(choose);
  chooseRef.current = choose;
  const onChannelChange = useCallback((value: string | number) => {
    chooseRef.current(selectedKey, String(value));
  }, [selectedKey]);
  const copyItems = useMemo(
    () => [
      { value: "", label: "LC1" },
      { value: "LiveContainer2", label: "LC2" },
      { value: "LiveContainer3", label: "LC3" },
    ],
    [],
  );

  const chooseBuild = (key: string) => {
    const b = builds.find((x) => x.key === key);
    const list = b?.channels?.length ? b.channels : ["stable"];
    choose(key, list.includes(channel) ? channel : list[0]);
  };

  const pickVersion = (index: number | null) => {
    if (busy) return;
    void runAct("version", { index }, refresh);
  };

  const setOptions = (patch: Record<string, any>) => {
    setOptOverride((o) => ({ ...o, ...patch }));
    void runAct("install_options", { options: patch }, refresh);
  };

  const setOptionsRef = useRef(setOptions);
  setOptionsRef.current = setOptions;
  const onCopyChange = useCallback((value: string | number) => {
    setOptionsRef.current({ copy: String(value) });
  }, []);

  const onPickFile = async (file: File | undefined) => {
    if (!file) return;
    if (busy) {
      showToast("siboot is busy.", true);
      return;
    }
    setUpload({ name: file.name, pct: 0 });
    try {
      const j = await uploadIpa(file, (pct) => setUpload((u) => (u ? { ...u, pct } : u)));
      if (j.ok === false) showToast(String(j.message || "The upload failed."), true);
    } catch (e) {
      showToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setUpload(null);
      refresh();
    }
  };

  const getLink = () => {
    const url = link.trim();
    if (!url) {
      showToast("Paste a link first.", true);
      return;
    }
    void runAct("custom_link", { url }, refresh);
  };

  const useName = () => {
    const value = deviceName.trim();
    setOptions({ name: value });
    showToast(value ? `The next install is named ${value}.` : "The app’s own name.");
  };
  const useMinIos = () => {
    const value = minIos.trim();
    setOptions({ min_ios: value });
    showToast(value ? `The next install asks iOS ${value}.` : "The app’s own minimum iOS.");
  };
  const useAppId = () => {
    const value = appId.trim();
    setOptions({ app_id: value });
    showToast(value ? `The next install uses ${value}.` : "Its own App ID.");
  };

  const onPickIcon = (file: File | undefined) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = async () => {
      try {
        const side = Math.min(img.naturalWidth, img.naturalHeight);
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 512;
        const g = canvas.getContext("2d");
        if (g) {
          g.fillStyle = "#fff";
          g.fillRect(0, 0, 512, 512);
          g.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, 512, 512);
          const data = canvas.toDataURL("image/png").split(",")[1];
          const j = await runAct("icon_upload", { data }, refresh);
          if (j.ok && j.name) setOptions({ icon: String(j.name) });
        }
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      showToast("That picture can’t be read: choose a PNG or JPEG.", true);
    };
    img.src = url;
  };

  const installDisabled =
    busy || (customMode && !custom) || !!installTask?.running;
  const again = !!run.done && run.build === selectedKey && !choice.version;
  const appName = customMode
    ? custom?.name || "an IPA"
    : selected?.short || selected?.name || selectedKey;
  const installLabel = `${again ? "Reinstall" : "Install"} ${appName}${
    pickedVersion?.version ? ` ${pickedVersion.version}` : ""
  }`;

  const recognizedName = custom?.recognized
    ? builds.find((b) => b.key === custom.recognized)?.name ?? custom.recognized
    : null;
  const isLiveContainer =
    selectedKey === "livecontainer" ||
    (customMode && typeof custom?.bundle_id === "string" && custom.bundle_id.startsWith("com.kdt.livecontainer"));

  const plainSteps: { key: string; title: string; state: string }[] = Array.isArray(run.steps)
    ? run.steps.map((s: any) => ({ key: String(s.key ?? ""), title: String(s.title ?? ""), state: String(s.state ?? "waiting") }))
    : [];

  return (
    <div className="page">
      <header className="page-title">
        <h2>Install</h2>
        <p>
          {selected
            ? `${selected.name}${pickedVersion?.version ? ` ${pickedVersion.version}` : ""}`
            : "Choose an app to sign and install with your Apple Account."}
        </p>
      </header>

      <Section header="APP">
        {builds.map((b) => (
          <button
            key={b.key}
            type="button"
            className={`row row-button${b.key === selectedKey ? " is-selected" : ""}`}
            disabled={busy}
            onClick={() => chooseBuild(b.key)}
          >
            <img
              className="appicon"
              src={`assets/${ART[String(b.key)] || "DownloadsLogo"}.png`}
              width={38}
              height={38}
              alt=""
            />
            <span className="row-label">{b.name}</span>
            {b.key === selectedKey ? <Check className="row-check" /> : null}
          </button>
        ))}
        {channels.length > 1 ? (
          <div className="row row-control">
            <span className="row-label">Channel</span>
            <MemoSegmented
              aria-label="Release channel"
              items={channelItems}
              value={channel}
              onValueChange={onChannelChange}
            />
          </div>
        ) : null}
      </Section>

      {customMode ? (
        <Section header="IPA">
          {custom ? (
            <div className="row row-stack">
              <span className="row-title">{`${custom.name || "IPA"}${custom.version ? ` ${custom.version}` : ""}`}</span>
              <span className="row-desc">
                {[custom.bundle_id, fmtSize(custom.size)].filter(Boolean).join(" · ") || "Ready"}
              </span>
              {recognizedName ? <span className="row-desc">Set up as {recognizedName}</span> : null}
            </div>
          ) : null}
          <div className="row row-actions-cell">
            <input
              ref={fileRef}
              type="file"
              accept=".ipa,application/octet-stream"
              className="visually-hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                void onPickFile(f);
              }}
            />
            <Button onClick={() => fileRef.current?.click()} disabled={busy} loading={!!upload}>
              {upload ? `${upload.name} · ${upload.pct}%` : custom ? "Choose another IPA" : "Choose an IPA"}
            </Button>
            {upload ? <Progress aria-label="Uploading IPA" value={upload.pct} max={100} /> : null}
          </div>
          <div className="row row-link">
            <input
              className="text-field"
              type="url"
              inputMode="url"
              autoCapitalize="none"
              autoCorrect="off"
              placeholder="Paste a download link"
              value={link}
              disabled={busy}
              onChange={(e) => setLink(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") getLink();
              }}
            />
            <Button onClick={getLink} disabled={busy || !link.trim()}>
              Get
            </Button>
          </div>
          {installTask ? (
            <div className="row row-stack">
              <span className="row-title">{installTask.title || "Working"}</span>
              <span className="row-desc">{installTask.status || (installTask.error ? String(installTask.error) : "")}</span>
            </div>
          ) : null}
          {custom ? (
            <div className="group-actions">
              <Button
                icon={<ShareIcon />}
                disabled={busy || !!run.running}
                onClick={() => void installToLc()}
              >
                Install to LiveContainer
              </Button>
            </div>
          ) : null}
        </Section>
      ) : (
        <>
          <section className="section">
            <button
              type="button"
              className="disclosure"
              aria-expanded={advancedOpen}
              onClick={() => setAdvancedOpen((v) => !v)}
            >
              <span>Advanced</span>
              <span className={`chev${advancedOpen ? " open" : ""}`}>›</span>
            </button>
            {advancedOpen ? (
              <Glass className="group" style={{ borderRadius: 22 }}>
                {!versionsForBuild ? (
                  <Row label={<span className="placeholder">Loading versions…</span>} />
                ) : versionsForBuild.error ? (
                  <div className="row row-stack">
                    <span className="row-desc error-text">{String(versionsForBuild.error)}</span>
                    <Button
                      onClick={() => {
                        setAskedVersions(versionsKey);
                        void runAct("load_versions", undefined, refresh, true);
                      }}
                    >
                      Try again
                    </Button>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      className={`row row-button${!pickedVersion ? " is-selected" : ""}`}
                      disabled={busy}
                      onClick={() => pickVersion(null)}
                    >
                      <span className="row-label">Latest</span>
                      {!pickedVersion ? <Check className="row-check" /> : null}
                    </button>
                    {(Array.isArray(versionsForBuild.list) ? versionsForBuild.list : []).map(
                      (release: any, index: number) => {
                        const active = !!pickedVersion && pickedVersion.url === release.url;
                        return (
                          <button
                            key={`${release.url ?? index}`}
                            type="button"
                            className={`row row-button${active ? " is-selected" : ""}`}
                            disabled={busy}
                            onClick={() => pickVersion(index)}
                          >
                            <span className="row-label">{String(release.version ?? "Version")}</span>
                            {active ? <Check className="row-check" /> : null}
                          </button>
                        );
                      },
                    )}
                    {(!versionsForBuild.list || versionsForBuild.list.length === 0) && (
                      <Row label={<span className="placeholder">No other versions.</span>} />
                    )}
                  </>
                )}
              </Glass>
            ) : null}
          </section>

          <section className="section">
            <button
              type="button"
              className="disclosure"
              aria-expanded={optionsOpen}
              onClick={() => setOptionsOpen((v) => !v)}
            >
              <span>Install options</span>
              <span className={`chev${optionsOpen ? " open" : ""}`}>›</span>
            </button>
            {optionsOpen ? (
              <Glass className="group" style={{ borderRadius: 22 }}>
                <ToggleRow
                  title="Remove extensions"
                  desc="Widgets and other extensions are left out."
                  checked={!!options.remove_extensions}
                  disabled={busy}
                  onChange={(v) => setOptions({ remove_extensions: v })}
                />
                {!options.remove_extensions ? (
                  <ToggleRow
                    title="Use main profile"
                    desc="Extensions signed with the app’s App ID and profile."
                    checked={options.main_profile !== false}
                    disabled={busy}
                    onChange={(v) => setOptions({ main_profile: v })}
                  />
                ) : null}
                <ToggleRow
                  title="Increased Memory Limit"
                  desc="Asked of Apple for the app, where it can."
                  checked={options.increased_memory !== false}
                  disabled={busy}
                  onChange={(v) => setOptions({ increased_memory: v })}
                />
                <ToggleRow
                  title="Every device"
                  desc="UISupportedDevices is left out."
                  checked={!!options.any_device}
                  disabled={busy}
                  onChange={(v) => setOptions({ any_device: v })}
                />
                <ToggleRow
                  title="Documents in Files"
                  desc="The app’s Documents folder shows in Files."
                  checked={!!options.file_sharing}
                  disabled={busy}
                  onChange={(v) => setOptions({ file_sharing: v })}
                />

                <div className="row row-link">
                  <input
                    className="text-field"
                    type="text"
                    placeholder="Name (the app’s own)"
                    value={deviceName}
                    maxLength={64}
                    disabled={busy}
                    onChange={(e) => setDeviceName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") useName();
                    }}
                  />
                  <Button onClick={useName} disabled={busy}>
                    Use
                  </Button>
                </div>

                <div className="row row-link">
                  <input
                    className="text-field"
                    type="text"
                    inputMode="decimal"
                    placeholder="Minimum iOS (the app’s own)"
                    value={minIos}
                    maxLength={8}
                    disabled={busy}
                    onChange={(e) => setMinIos(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") useMinIos();
                    }}
                  />
                  <Button onClick={useMinIos} disabled={busy}>
                    Use
                  </Button>
                </div>

                <div className="row row-link">
                  <input
                    className="text-field"
                    type="text"
                    autoCapitalize="none"
                    autoCorrect="off"
                    placeholder="App ID (its own)"
                    value={appId}
                    disabled={busy}
                    onChange={(e) => setAppId(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") useAppId();
                    }}
                  />
                  <Button onClick={useAppId} disabled={busy}>
                    Use
                  </Button>
                </div>

                <div className="row row-icon">
                  <img
                    className="appicon"
                    src={options.icon ? `api/icon?name=${encodeURIComponent(String(options.icon))}` : "assets/AppLogo.png"}
                    alt=""
                    width={40}
                    height={40}
                  />
                  <input
                    ref={iconRef}
                    type="file"
                    accept="image/png,image/jpeg"
                    className="visually-hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      onPickIcon(f);
                    }}
                  />
                  <div className="row-actions-inline">
                    <Button onClick={() => iconRef.current?.click()} disabled={busy}>
                      {options.icon ? "Change icon" : "Choose icon"}
                    </Button>
                    {options.icon ? (
                      <Button onClick={() => setOptions({ icon: "" })} disabled={busy}>
                        App’s own
                      </Button>
                    ) : null}
                  </div>
                </div>

                {isLiveContainer ? (
                  <div className="row row-control">
                    <span className="row-label">LiveContainer copy</span>
                    <MemoSegmented
                      aria-label="LiveContainer copy"
                      items={copyItems}
                      value={String(options.copy || "")}
                      onValueChange={onCopyChange}
                    />
                  </div>
                ) : null}
              </Glass>
            ) : null}
          </section>
        </>
      )}

      <TaskBox state={state} tool="lc" refresh={refresh} onNavigate={onNavigate} />
      <InstallRequirement state={state} refresh={refresh} onNavigate={onNavigate} />

      <div className="install-action">
        <Button
          variant="filled"
          loading={!!run.running}
          disabled={installDisabled}
          onClick={() => void runAct("install", undefined, refresh)}
          style={{ width: "100%" }}
        >
          {installLabel}
        </Button>
      </div>

      {run.running || run.error || run.done ? (
        <Section header="PROGRESS">
          <div className="row row-stack">
            <div className="row-head">
              <span className="row-title">
                {run.running
                  ? `Installing ${run.name ?? appName}`
                  : run.done
                    ? run.done.title ?? "Done"
                    : /cancel/i.test(String(run.error))
                      ? "Cancelled"
                      : "Stopped"}
              </span>
              {run.running ? (
                <Button size="sm" onClick={() => void runAct("cancel", undefined, refresh)}>
                  Cancel
                </Button>
              ) : run.done || (run.error && !/cancelled\.$/i.test(String(run.error))) ? (
                <Button size="sm" onClick={showRunPopup}>
                  Details
                </Button>
              ) : null}
            </div>
            {plainSteps.length ? (
              <div className="steps">
                {plainSteps.map((s) => (
                  <div key={s.key || s.title} className={`step ${s.state}`}>
                    <StepMark status={s.state} />
                    <span>{s.title}</span>
                  </div>
                ))}
              </div>
            ) : null}
            {run.running ? (
              <>
                <span className="row-desc">{run.status || "Working…"}</span>
                <Progress aria-label="Install progress" value={Number(run.progress ?? 0)} max={100} />
              </>
            ) : null}
            {!run.running && run.error ? <span className="row-desc error-text">{String(run.error)}</span> : null}
          </div>
        </Section>
      ) : null}
    </div>
  );
}
