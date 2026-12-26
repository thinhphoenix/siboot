import { useEffect, useState } from "react";
import { Button, Sheet, Switch } from "glisse";
import { act, type ActionResult, type SibootState } from "../api";
import { runAct, showToast } from "../actions";
import { cap, fmtDate, hostOf, mbText } from "../format";
import { CheckIcon, FileIcon, LinkIcon, PlusIcon, WarnIcon } from "../icons";
import { markQuit, showLocalPopup } from "../overlayStore";
import { IS_ISH, IS_LINUX, PLATFORM_LABEL } from "../platform";
import { copyText, openLink, pickTextFile } from "../platformActions";
import { TaskBox } from "../TaskBox";
import { EnterpriseSection } from "./tools/CertsView";
import { busyOf, InfoRow, KV, obj, Section } from "./tools/common";

const OWN_VIEW =
  typeof window !== "undefined" &&
  new URLSearchParams(window.location.search).get("view") === "own";

const LIB: Record<string, string> = {
  pool: "lillq’s pool",
  mac: "macOS library",
  windows: "Windows library",
  android: "Android library · Apple refuses sign-ins through it",
};

interface Report {
  kind: "bug" | "idea";
  title: string;
  text: string;
  logs: boolean;
  sent: { url: string; message: string; whole: string; cut: boolean; opened: boolean } | null;
}

function SettingToggle({
  state,
  refresh,
  settingKey,
  title,
  desc,
  defaultOn = false,
  onSent,
}: {
  state: SibootState;
  refresh: () => void;
  settingKey: string;
  title: string;
  desc: string;
  defaultOn?: boolean;
  onSent?: (value: boolean, result: ActionResult) => void;
}) {
  const settings = obj(state.settings);
  const server = settings[settingKey] === undefined ? defaultOn : !!settings[settingKey];
  const [pending, setPending] = useState<boolean | null>(null);
  useEffect(() => {
    if (pending !== null && server === pending) setPending(null);
  }, [pending, server]);
  const checked = pending ?? server;
  const onChange = (value: boolean) => {
    setPending(value);
    void runAct("settings", { settings: { [settingKey]: value } }, refresh).then((r) => {
      if (r.ok === false) setPending((p) => (p === value ? null : p));
      else onSent?.(value, r);
    });
  };
  return (
    <div className="row row-toggle">
      <span className="row-label">
        <span className="row-title">{title}</span>
        <span className="row-desc">{desc}</span>
      </span>
      <Switch aria-label={title} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

function showFullScreenHelp() {
  showLocalPopup({
    icon: "about",
    title: "siboot full screen",
    ok: "OK",
    message: "The icon opens this address, which siboot keeps from one start to the next.",
    steps: [
      "In Safari, tap Share, then Add to Home Screen.",
      "Keep Open as Web App on, and tap Add.",
      "From now on, open siboot from its Home Screen icon: full screen, without Safari’s bars.",
    ],
  });
}

export function SettingsSheet({
  open,
  onOpenChange,
  state,
  refresh,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  state: SibootState | null;
  refresh: () => void;
}) {
  const [logText, setLogText] = useState<string | null>(null);
  const [logChecking, setLogChecking] = useState(false);
  const [sizes, setSizes] = useState<{ cache: number; ipas: number } | null>(null);
  const [switchFiles, setSwitchFiles] = useState<Record<string, any>[]>([]);
  const [an, setAn] = useState({ adding: "", http: false, busy: "", error: "" });
  const [report, setReport] = useState<Report | null>(null);

  const loadSizes = async () => {
    const j = await act("cache_size").catch(() => ({ ok: false } as ActionResult));
    if (j.ok) setSizes({ cache: Number(j.cache) || 0, ipas: Number(j.ipas) || 0 });
  };
  const loadSwitchFiles = async () => {
    const j = await act("switch_files").catch(() => ({ ok: false } as ActionResult));
    if (j.ok && Array.isArray(j.files)) setSwitchFiles((j.files as unknown[]).map(obj));
  };

  useEffect(() => {
    if (!open) return;
    void loadSizes();
    void loadSwitchFiles();
  }, [open]);

  const askSwitch = (what: Record<string, unknown>, name: string) => {
    showLocalPopup({
      icon: "file",
      title: `Switch from ${name}?`,
      ok: "Switch",
      danger: true,
      message:
        "The password the switch file was made with. siboot’s pairing, Apple ID and app list are replaced.",
      input: { type: "password", placeholder: "Password", autoComplete: "off" },
      onok: async (password) => {
        showToast("Opening the switch file…");
        let j: Record<string, any> = {};
        try {
          const r = await fetch("api/switch", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...what,
              password: (password || "").normalize("NFC"),
            }),
          });
          j = await r.json();
        } catch {
          j = { ok: false, message: "siboot isn’t answering." };
        }
        if (!j.ok) {
          showToast(String(j.message || "The switch failed."), true);
          return;
        }
        showToast(
          `Took over from ${String(j.origin || "")}: ${String(j.what || "")}.${
            j.deleted ? " The file is deleted." : ""
          }`,
        );
        refresh();
        await loadSwitchFiles();
      },
    });
  };

  const pickSwitch = async () => {
    const f = await pickTextFile(
      ".json,application/json",
      32 << 20,
      "That file is too big for a switch file.",
    );
    if (!f) return;
    askSwitch({ text: f.text }, f.name);
  };

  const loadLog = async (checks: boolean) => {
    if (checks) setLogChecking(true);
    const j = await act(checks ? "checks" : "log").catch(() => ({ ok: false } as ActionResult));
    if (checks) setLogChecking(false);
    if (j.ok) setLogText(String(j.message || ""));
    else showToast("Couldn’t read the log.", true);
  };

  if (!state) return null;

  const a = obj(state.account);
  const d = obj(state.device);
  const busy = busyOf(state);
  const mobile = obj(state.mobile);
  const settings = obj(state.settings);
  const downloads = Array.isArray(state.downloads) ? state.downloads.map(obj) : [];
  const serverList = Array.isArray(state.anisette_servers) ? state.anisette_servers.map(obj) : [];
  const added = Array.isArray(state.anisette_added)
    ? state.anisette_added.filter((u): u is string => typeof u === "string")
    : [];
  const selectedAnisette = typeof state.anisette === "string" ? state.anisette : "";
  const deviceView = state.devices ? obj(state.devices) : null;
  const target = deviceView && deviceView.target ? String(deviceView.target) : "";
  const other =
    target && deviceView && Array.isArray(deviceView.others)
      ? deviceView.others.map(obj).find((o: Record<string, any>) => String(o.udid) === target) || null
      : null;
  const host = String(state.host?.name || PLATFORM_LABEL);
  const app = IS_ISH ? PLATFORM_LABEL : String(state.app_name || "a-Shell");
  const standalone =
    typeof window !== "undefined" &&
    ((window.navigator as any).standalone === true ||
      !!(window.matchMedia && window.matchMedia("(display-mode: standalone)").matches));

  const pickAnisette = async (url: string) => {
    if (an.busy || url === selectedAnisette) return;
    setAn((prev) => ({ ...prev, busy: url, error: "" }));
    const j = await act("anisette", { url }).catch(() => ({
      ok: false,
      message: "siboot isn’t answering.",
    }));
    refresh();
    if (j.ok) {
      if (j.message) showToast(String(j.message));
      setAn((prev) => ({ ...prev, busy: "" }));
    } else {
      setAn((prev) => ({
        ...prev,
        busy: "",
        error: String(j.message || "That server didn’t answer."),
      }));
    }
  };

  const addAnisette = async (anyway: boolean) => {
    const url = an.adding.trim();
    setAn((prev) => ({ ...prev, error: "" }));
    if (!/^https?:\/\/[^\s/]+/i.test(url)) {
      setAn((prev) => ({
        ...prev,
        http: false,
        error: "Enter the server’s address, starting with https://",
      }));
      return;
    }
    if (/^http:\/\//i.test(url) && !anyway) {
      setAn((prev) => ({ ...prev, http: true }));
      return;
    }
    setAn((prev) => ({ ...prev, http: false, busy: "add" }));
    const j = await act("anisette_add", { url }).catch(() => ({
      ok: false,
      message: "siboot isn’t answering.",
    }));
    refresh();
    if (j.ok) {
      setAn((prev) => ({ ...prev, adding: "", busy: "" }));
      if (j.message) showToast(String(j.message));
    } else {
      setAn((prev) => ({
        ...prev,
        busy: "",
        error: String(j.message || "That server didn’t answer."),
      }));
    }
  };

  const sendReport = async () => {
    if (!report) return;
    const j = (await act("report", {
      kind: report.kind,
      title: report.title,
      text: report.text,
      logs: report.kind === "bug" && report.logs,
    }).catch(() => ({ ok: false, message: "siboot isn’t answering." }))) as Record<string, any>;
    if (!j.ok) {
      showToast(String(j.message || "siboot isn’t answering."), true);
      return;
    }
    const sent = {
      url: String(j.url || ""),
      message: String(j.message || ""),
      whole: String(j.whole || ""),
      cut: !!j.cut,
      opened: !!j.opened,
    };
    setReport({ ...report, sent });
    if (j.message) showToast(String(j.message), !j.opened && !j.url);
    refresh();
  };

  const commands: [string, string][] = [
    ["siboot", "Opens siboot."],
    [
      "siboot refresh",
      "Refreshes every app and answers in one line, through the running siboot or without opening the page. Quick refresh (Settings › Refresh) renews profiles only where it can.",
    ],
    ["siboot refresh BUNDLE-ID", "Refreshes one app (its bundle id, as My Apps shows it)."],
    [
      "siboot openjit APP",
      "Opens an app with JIT (APP: its bundle id, as My Apps shows it); a script name after it (detach, universal, legacy, geode or macios) picks the script.",
    ],
    [
      "siboot openjit lc APP",
      "Opens an app inside LiveContainer with JIT (APP: its identifier, as Tools › JIT › In LiveContainer shows it); a script name after it picks the script.",
    ],
    [
      "siboot install IPA",
      "Signs and installs an IPA, by its https link or a file, as the Install tab’s Custom with the install options kept.",
    ],
    [
      "siboot install IPA --lc",
      IS_ISH
        ? "Hands the IPA to LiveContainer instead (a link or a file). LiveContainer opens from this page, so siboot must be running."
        : "Hands the IPA to LiveContainer instead: a link LiveContainer downloads itself; a file needs siboot running.",
    ],
    ["siboot update", "Puts the published build in place of this one."],
    ["siboot log", "Prints siboot’s log, to share when something goes wrong."],
    ["siboot --version", "Its version."],
  ];

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Settings"
      closeButton
      snapPoints={[0.92]}
      className="settings-sheet"
    >
      <div className="sheet-body">
        <Section header="APPLE ID">
          {a.email ? (
            <>
              <KV k="Apple ID" v={String(a.email)} />
              <KV k="Team" v={a.team ? `${String(a.team_name || "")} (${String(a.team)})` : ""} />
              <KV k="Type" v={a.free == null ? "" : a.free ? "Free" : "Paid"} />
            </>
          ) : (
            <InfoRow>Not signed in.</InfoRow>
          )}
          {a.email ? (
            <div className="group-actions">
              {a.team ? (
                <Button onClick={() => void runAct("forget_team", undefined, refresh)}>
                  Change team
                </Button>
              ) : null}
              <Button
                destructive
                onClick={() =>
                  showLocalPopup({
                    title: "Sign out?",
                    ok: "Sign out",
                    danger: true,
                    message: "Installed apps keep working until they expire.",
                    onok: async () => {
                      await runAct("sign_out", undefined, refresh);
                    },
                  })
                }
              >
                Sign out
              </Button>
            </div>
          ) : null}
        </Section>

        <EnterpriseSection state={state} refresh={refresh} />

        <Section
          header="SWITCHING FROM ANOTHER VERSION?"
          footer="Take over the pairing, the Apple ID, the certificate and the app list of BariStore (Options › Switch to a-Shell) or another siboot, from the switch file it made. What siboot has now is replaced."
          actions={
            <Button icon={<FileIcon />} disabled={busy} onClick={() => void pickSwitch()}>
              Choose the switch file
            </Button>
          }
        >
          {switchFiles.length
            ? switchFiles.map((f, i) => (
                <div className="row row-app" key={String(f.path ?? i)}>
                  <span className="row-label row-stack-text">
                    <span className="row-title">{String(f.name || "Switch file")}</span>
                    <span className="row-desc">
                      {String(f.where || "")} · {fmtDate(Number(f.made) || 0)}
                    </span>
                  </span>
                  <Button
                    size="sm"
                    disabled={busy}
                    onClick={() => askSwitch({ path: f.path }, String(f.name || "switch file"))}
                  >
                    Use
                  </Button>
                </div>
              ))
            : null}
        </Section>

        <Section
          header="ANISETTE SERVER"
          footer={
            a.email && (
              <>
                Apple asks for device-identity data (anisette) at sign-in. A server makes it from a
                random identifier: it never sees your Apple ID or password. Auto starts with the
                server that signed in last, then tries the others, the ones most likely to work
                first. Used from the next sign-in.
              </>
            )
          }
        >
          <div className={`row row-app${!selectedAnisette ? " is-selected" : ""}`}>
            <button
              type="button"
              className="row-pick"
              disabled={!!an.busy}
              onClick={() => void pickAnisette("")}
            >
              <span className="row-title">Auto</span>
            </button>
            {!selectedAnisette ? <CheckIcon className="row-check" /> : null}
          </div>
          {serverList.map((s) => {
            const u = String(s.url || "");
            const on = selectedAnisette === u;
            const lib = LIB[String(s.library || "")] || "";
            const desc = `${hostOf(u)}${u.startsWith("http://") ? " · not secure (HTTP)" : ""}${
              lib ? ` · ${lib}` : ""
            }`;
            return (
              <div className={`row row-app${on ? " is-selected" : ""}`} key={u}>
                <button
                  type="button"
                  className="row-pick"
                  disabled={!!an.busy}
                  onClick={() => void pickAnisette(u)}
                >
                  <span className="row-stack-text">
                    <span className="row-title">{String(s.name || hostOf(u))}</span>
                    <span className="row-desc">
                      {an.busy === u ? "Checking the server…" : desc}
                    </span>
                  </span>
                </button>
                {on ? <CheckIcon className="row-check" /> : null}
              </div>
            );
          })}
          {added.map((u) => {
            const on = selectedAnisette === u;
            return (
              <div className={`row row-app${on ? " is-selected" : ""}`} key={u}>
                <button
                  type="button"
                  className="row-pick"
                  disabled={!!an.busy}
                  onClick={() => void pickAnisette(u)}
                >
                  <span className="row-stack-text">
                    <span className="row-title">{hostOf(u)}</span>
                    <span className="row-desc">
                      {an.busy === u
                        ? "Checking the server…"
                        : u.startsWith("http://")
                          ? "Added by you · not secure (HTTP)"
                          : "Added by you"}
                    </span>
                  </span>
                </button>
                <Button
                  size="sm"
                  destructive
                  onClick={() => void runAct("anisette_remove", { url: u }, refresh)}
                >
                  Remove
                </Button>
              </div>
            );
          })}

          {an.error ? (
            <InfoRow>
              <span className="error-text">{an.error}</span>
            </InfoRow>
          ) : null}

          <div className="subhead-row">Add your own</div>
          <div className="row row-link">
            <input
              className="text-field"
              type="url"
              inputMode="url"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder="https://ani.example.com"
              aria-label="Add an anisette server"
              value={an.adding}
              onChange={(e) => setAn((prev) => ({ ...prev, adding: e.target.value }))}
              onKeyDown={(e) => {
                if (e.key === "Enter") void addAnisette(false);
              }}
            />
            <Button disabled={!!an.busy} onClick={() => void addAnisette(false)}>
              {an.busy === "add" ? "Checking…" : "Add server"}
            </Button>
          </div>
          {an.http ? (
            <div className="settings-banner">
              <p>
                This address uses HTTP, which is not secure: anyone on the network can read and
                change what the server sends. Use https:// if the server offers it.
              </p>
              <Button destructive onClick={() => void addAnisette(true)}>
                Add anyway
              </Button>
            </div>
          ) : null}
        </Section>

        <Section header="IPHONE">
          <KV k="Paired" v={d.paired ? d.name || d.imported || "Yes" : "No"} />
          {other ? (
            <KV
              k="Reached"
              v={
                d.vpn == null ? "Over Wi-Fi · not checked" : d.vpn ? "Over Wi-Fi" : "Not on this Wi-Fi"
              }
            />
          ) : state.loopback ? (
            <KV k="Loopback" v={d.vpn == null ? "Not checked" : d.vpn ? "On" : "Off"} />
          ) : (
            <KV
              k="Loopback VPN"
              v={d.vpn == null ? "Not checked" : d.vpn ? "Connected" : "Off"}
            />
          )}
          {state.mobile && (d.mobile || mobile.on) ? (
            <KV
              k="Mobile Data Mode"
              v={mobile.on ? "On (beta)" : "Offered when you start something"}
            />
          ) : null}
          <KV
            k="Developer Mode"
            v={d.devmode == null ? "Not checked" : d.devmode ? "On" : "Off"}
          />
          <div className="group-actions">
            {d.devmode !== true ? (
              <Button
                disabled={busy || d.paired !== true}
                onClick={() => void runAct("devmode_show", undefined, refresh)}
              >
                Show Developer Mode in Settings
              </Button>
            ) : null}
            {d.devmode === false ? (
              <Button
                disabled={busy}
                onClick={() =>
                  showLocalPopup({
                    title: "Turn on Developer Mode?",
                    ok: "Turn on",
                    message: "Only works without a passcode. The iPhone restarts.",
                    onok: async () => {
                      await runAct("devmode_on", undefined, refresh);
                    },
                  })
                }
              >
                Turn on Developer Mode
              </Button>
            ) : null}
            {state.loopback ? (
              <Button
                icon={<LinkIcon />}
                onClick={() =>
                  showLocalPopup({
                    loopback: true,
                    closeWhenOn: !IS_ISH && d.vpn !== true,
                  })
                }
              >
                Set up Loopback
              </Button>
            ) : null}
            <Button disabled={busy} onClick={() => void runAct("check", undefined, refresh)}>
              Check Loopback
            </Button>
            {d.paired ? (
              <Button
                destructive
                disabled={busy}
                onClick={() =>
                  showLocalPopup({
                    title: "Forget the pairing?",
                    ok: "Forget",
                    danger: true,
                    message:
                      state.self_pair || other
                        ? "siboot pairs again next time."
                        : "siboot needs a pairing file imported again.",
                    onok: async () => {
                      await runAct("forget_pairing", undefined, refresh);
                    },
                  })
                }
              >
                Forget pairing
              </Button>
            ) : null}
          </div>
        </Section>

        <Section header="DOWNLOADS">
          {downloads.length ? (
            downloads.map((f, i) => (
              <div className="row row-app" key={String(f.file ?? i)}>
                <span className="row-label row-stack-text">
                  <span className="row-title">
                    {String(f.name || f.file || "Download")} {String(f.version || "")}
                  </span>
                  <span className="row-desc">
                    {[cap(String(f.channel || "")), fmtSizeSafe(f.size)].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <Button
                  size="sm"
                  destructive
                  disabled={busy}
                  onClick={() => void runAct("delete_download", { file: f.file }, refresh)}
                >
                  Delete
                </Button>
              </div>
            ))
          ) : (
            <InfoRow>No downloads yet.</InfoRow>
          )}
        </Section>

        <Section header="REFRESH">
          <SettingToggle
            state={state}
            refresh={refresh}
            settingKey="quick_refresh"
            title="Quick refresh"
            desc="Renew profiles only where it can."
            defaultOn
          />
        </Section>
        <p className="section-footer sheet-note">
          Only new profiles are installed, as AltStore, SideStore and BariStore do: nothing is signed
          or sent again, so every app is done in seconds. An app signed with another certificate, or
          whose App ID expired, is signed again. Off: every refresh signs each app again from its
          IPA.
        </p>

        <Section
          header="INSTALL OPTIONS"
          footer="The defaults for new installs; the Install tab changes them for one."
        >
          <SettingToggle
            state={state}
            refresh={refresh}
            settingKey="remove_extensions"
            title="Remove extensions"
            desc="Widgets and other extensions are left out."
          />
          <SettingToggle
            state={state}
            refresh={refresh}
            settingKey="main_profile"
            title="Use main profile"
            desc="One App ID for an app and its extensions, as SideStore’s “Use Main Profile”. If iOS refuses an app so, siboot asks what to do."
            defaultOn
          />
          <SettingToggle
            state={state}
            refresh={refresh}
            settingKey="increased_memory"
            title="Increased Memory Limit"
            desc="Asked of Apple for each app where it’s safe."
            defaultOn
          />
        </Section>

        <Section header="APPEARANCE">
          {IS_ISH ? (
            <div className="row row-toggle">
              <span className="row-label">
                <span className="row-title">Full screen</span>
                <span className="row-desc">
                  {standalone
                    ? "On: siboot opened from its Home Screen icon, without Safari’s bars."
                    : "siboot on the Home Screen opens full screen, without Safari’s bars."}
                </span>
              </span>
              {!standalone ? (
                <Button size="sm" onClick={showFullScreenHelp}>
                  How
                </Button>
              ) : null}
            </div>
          ) : (
            <SettingToggle
              state={state}
              refresh={refresh}
              settingKey="full_screen"
              title="Full screen"
              desc={`The page in a view of its own over ${app}, without ${app}’s bar. Quit siboot brings the terminal back.`}
              onSent={(value, result) => {
                const own = !!(result as Record<string, any>).own;
                if (own && !OWN_VIEW && value) {
                  window.location.replace("about:blank");
                } else if (own === false && value) {
                  showToast("Full screen didn’t open: the page stays here.", true);
                }
              }}
            />
          )}
        </Section>

        <Section
          header="STORAGE"
          footer="The IPAs installed apps are signed from are stored: a refresh that signs an app again needs its IPA. The rest is cache."
          actions={
            <>
              <Button
                disabled={busy}
                onClick={() =>
                  showLocalPopup({
                    title: "Clear the cache?",
                    ok: "Clear",
                    message:
                      "Downloads no installed app is signed from, and the sources’ saved copy, are deleted.",
                    onok: async () => {
                      const j = await runAct("clear_cache", undefined, refresh);
                      if (j.ok && j.message) showToast(String(j.message));
                      await loadSizes();
                    },
                  })
                }
              >
                Clear cache{mbText(sizes?.cache)}
              </Button>
              <Button
                destructive
                disabled={busy}
                onClick={() =>
                  showLocalPopup({
                    title: "Clear stored IPAs?",
                    ok: "Clear",
                    danger: true,
                    message:
                      "The apps stay. A refresh that has to sign one again downloads it again; a custom IPA has to be picked again.",
                    onok: async () => {
                      const j = await runAct("clear_ipas", undefined, refresh);
                      if (j.ok && j.message) showToast(String(j.message));
                      await loadSizes();
                    },
                  })
                }
              >
                Clear stored IPAs{mbText(sizes?.ipas)}
              </Button>
            </>
          }
        />

        <Section
          header="HELP"
          extra={
            report ? (
              <Button size="sm" onClick={() => setReport(null)}>
                Cancel
              </Button>
            ) : null
          }
          footer={
            !report
              ? "Something not working, or an idea? It goes to siboot’s GitHub as a new issue, which you check and submit there. Your Apple ID, names and the iPhone’s name are left out."
              : undefined
          }
          actions={
            !report ? (
              <>
                <Button
                  icon={<WarnIcon />}
                  onClick={() =>
                    setReport({ kind: "bug", title: "", text: "", logs: true, sent: null })
                  }
                >
                  Report a problem
                </Button>
                <Button
                  icon={<PlusIcon />}
                  onClick={() =>
                    setReport({ kind: "idea", title: "", text: "", logs: true, sent: null })
                  }
                >
                  Request or suggestion
                </Button>
              </>
            ) : undefined
          }
        >
          {report ? (
            <>
              <div className="row row-stack">
                <span className="row-desc">
                  {report.kind === "bug" ? "Report a problem" : "Request or suggestion"}
                </span>
                <input
                  className="text-field"
                  type="text"
                  aria-label="Title"
                  placeholder={
                    report.kind === "bug"
                      ? "What went wrong, in a few words"
                      : "Your idea, in a few words"
                  }
                  value={report.title}
                  autoCapitalize="sentences"
                  onChange={(e) => setReport({ ...report, title: e.target.value })}
                />
                <textarea
                  className="textarea-field"
                  aria-label="Details"
                  rows={5}
                  placeholder={
                    report.kind === "bug"
                      ? "What you did, what you expected, what happened."
                      : "What it should do, and why."
                  }
                  value={report.text}
                  onChange={(e) => setReport({ ...report, text: e.target.value })}
                />
              </div>
              {report.kind === "bug" ? (
                <div className="row row-toggle">
                  <span className="row-label">
                    <span className="row-title">Send logs</span>
                    <span className="row-desc">The log has no password, token or key.</span>
                  </span>
                  <Switch
                    aria-label="Send logs"
                    checked={report.logs}
                    onCheckedChange={(v) => setReport({ ...report, logs: v })}
                  />
                </div>
              ) : null}
              <div className="group-actions">
                <Button
                  variant="filled"
                  onClick={() => void sendReport()}
                  style={{ flex: "1 1 auto" }}
                >
                  {report.sent ? "Make it again" : "Continue on GitHub"}
                </Button>
                {report.sent && report.sent.url && !report.sent.opened ? (
                  <Button onClick={() => void openLink(report.sent!.url)}>Open GitHub</Button>
                ) : null}
                {report.sent && report.sent.cut ? (
                  <Button onClick={() => void copyText(report.sent!.whole)}>
                    Copy the report
                  </Button>
                ) : null}
              </div>
              {report.sent && report.sent.message ? (
                <InfoRow>{report.sent.message}</InfoRow>
              ) : null}
            </>
          ) : null}
        </Section>

        <Section
          header="LOG"
          footer="One block of text to share when something fails. Never includes passwords, codes, tokens or keys; the email and UDID are shortened."
          actions={
            <>
              <Button disabled={logChecking} onClick={() => void loadLog(false)}>
                {logText == null ? "Show log" : "Reload"}
              </Button>
              <Button disabled={logChecking} onClick={() => void loadLog(true)}>
                {logChecking ? "Checking…" : "Run checks"}
              </Button>
              {logText != null ? (
                <Button onClick={() => void copyText(logText)}>Copy</Button>
              ) : null}
            </>
          }
        >
          {logText != null ? (
            <pre className="log-box" aria-label="siboot log">
              {logText || "Empty."}
            </pre>
          ) : null}
        </Section>

        <Section
          header="SHORTCUTS"
          footer={
            IS_ISH
              ? IS_LINUX
                ? "Run these commands in the terminal."
                : "Shortcuts make siboot one tap: add iSH’s “Run Command” action with one of these commands."
              : `Shortcuts make siboot one tap: get a refresh shortcut, or add an “Execute Command” action of ${app} with one of these commands.`
          }
        >
          {commands.map(([cmd, note]) => (
            <div className="row row-app cmd-row" key={cmd}>
              <span className="row-label row-stack-text">
                <code className="cmd-code">{cmd}</code>
                <span className="row-desc">{note}</span>
              </span>
              <Button size="sm" onClick={() => void copyText(cmd)}>
                Copy
              </Button>
            </div>
          ))}
          {!IS_ISH ? (
            <div className="group-actions">
              <Button onClick={() => void runAct("open_shortcuts", undefined, refresh)}>
                Open Shortcuts
              </Button>
            </div>
          ) : null}
        </Section>

        <TaskBox state={state} tool="about" refresh={refresh} />

        <Section
          header={`siboot ${String(state.version || "")}`}
          actions={
            <>
              <Button disabled={busy} onClick={() => void runAct("update", undefined, refresh)}>
                Check for updates
              </Button>
              <Button
                destructive
                disabled={busy}
                onClick={() =>
                  showLocalPopup({
                    title: "Reset siboot?",
                    ok: "Reset",
                    danger: true,
                    message:
                      "siboot forgets the Apple ID session, the pairing, sources, settings, downloads and its app list. Apps stay on the iPhone.",
                    onok: async () => {
                      const j = await runAct("reset", undefined, refresh);
                      if (j.ok) showToast("siboot is reset.");
                    },
                  })
                }
              >
                Reset siboot
              </Button>
              <Button
                destructive
                disabled={busy}
                onClick={() =>
                  showLocalPopup({
                    title: "Quit siboot?",
                    ok: "Quit",
                    danger: true,
                    message: `Type siboot in ${host} to open it again.`,
                    onok: async () => {
                      await runAct("quit", undefined, refresh);
                      markQuit();
                    },
                  })
                }
              >
                Quit siboot
              </Button>
            </>
          }
        />
      </div>
    </Sheet>
  );
}

function fmtSizeSafe(size: unknown): string {
  const n = Number(size) || 0;
  if (!n) return "";
  return n >= 1e9
    ? `${(n / 1e9).toFixed(1)} GB`
    : n >= 1e6
      ? `${(n / 1e6).toFixed(1)} MB`
      : `${Math.max(1, Math.round(n / 1e3))} KB`;
}
