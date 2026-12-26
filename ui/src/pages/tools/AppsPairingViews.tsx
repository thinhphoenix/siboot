import { useEffect, useRef, useState } from "react";
import { Button } from "glisse";
import type { SibootState } from "../../api";
import { runAct, showToast } from "../../actions";
import { expiry } from "../../format";
import { FileIcon, PlusIcon, RefreshIcon, ShareIcon } from "../../icons";
import { showLocalPopup } from "../../overlayStore";
import { offerFile, pickPairingFile } from "../../platformActions";
import { TaskBox } from "../../TaskBox";
import {
  Actions,
  busyOf,
  Card,
  Foot,
  InfoRow,
  KV,
  obj,
  Section,
  ToolHeader,
} from "./common";

// ---------------------------------------------------------------- Sideloaded apps

export function AppsView({
  state,
  refresh,
  onNavigate,
}: {
  state: SibootState;
  refresh: () => void;
  onNavigate: (route: string) => void;
}) {
  const busy = busyOf(state);
  const d = obj(state.device);
  const apps = Array.isArray(state.apps) ? state.apps.map(obj) : null;
  const installed = Array.isArray(state.installed) ? state.installed.map(obj) : [];
  const asked = useRef(false);

  useEffect(() => {
    if (asked.current || apps != null || d.paired !== true || busy) return;
    asked.current = true;
    void runAct("apps", { auto: true }, refresh, true);
  }, [apps, d.paired, busy, refresh]);

  return (
    <div className="page">
      <ToolHeader
        title="Sideloaded apps"
        subtitle="Every app on this iPhone installed with a profile, and what siboot knows of it."
        onBack={() => onNavigate("tools")}
      />
      <TaskBox state={state} tool="apps" refresh={refresh} onNavigate={onNavigate} />

      <Section
        footer="Apps on a free Apple ID expire after 7 days."
        actions={
          <>
            <Button
              variant="filled"
              icon={<RefreshIcon />}
              disabled={busy || !installed.length}
              style={{ flex: "1 1 auto" }}
              onClick={() => void runAct("refresh", undefined, refresh)}
            >
              {installed.length ? "Refresh all" : "Refresh"}
            </Button>
            <Button
              disabled={busy}
              onClick={() => void runAct("apps", undefined, refresh)}
            >
              {apps ? "Reload" : "Load apps"}
            </Button>
          </>
        }
      />

      {apps ? (
        <Section header="APPS">
          {apps.length ? (
            apps.map((a, i) => {
              const e = expiry(Number(a.expires) || 0);
              const name = String(a.name || a.bundle_id || "App");
              return (
                <div className="row row-app" key={String(a.bundle_id ?? i)}>
                  <span className="row-label row-stack-text">
                    <span className="row-title">
                      {name}
                      {a.version ? (
                        <span className="row-inline-version"> {String(a.version)}</span>
                      ) : null}
                    </span>
                    <span className="row-desc">
                      <span className={`tone-${e.tone}`}>{e.text}</span>
                      {a.by_siboot ? " · siboot" : ""}
                    </span>
                  </span>
                  {a.refreshable ? (
                    <Button
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        void runAct("refresh", { bundle_id: a.bundle_id }, refresh)
                      }
                    >
                      Refresh
                    </Button>
                  ) : null}
                  <Button
                    size="sm"
                    destructive
                    disabled={busy}
                    onClick={() =>
                      showLocalPopup({
                        title: `Delete ${name}?`,
                        ok: "Delete",
                        danger: true,
                        message: "Its data is deleted too.",
                        onok: () => {
                          void runAct("delete_app", { bundle_id: a.bundle_id }, refresh);
                        },
                      })
                    }
                  >
                    Delete
                  </Button>
                </div>
              );
            })
          ) : (
            <InfoRow>No sideloaded apps.</InfoRow>
          )}
        </Section>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------- Profiles

const PROFILE_STATES: Record<string, string> = {
  expired: "Expired",
  unused: "No app uses it",
  replaced: "A newer one replaces it",
  wildcard: "Wildcard",
  "in use": "In use",
};

export function ProfilesView({
  state,
  refresh,
  onNavigate,
}: {
  state: SibootState;
  refresh: () => void;
  onNavigate: (route: string) => void;
}) {
  const busy = busyOf(state);
  const d = obj(state.device);
  const ps = Array.isArray(state.profiles) ? state.profiles.map(obj) : null;
  const gone = ps ? ps.filter((p) => p.removable) : [];
  const asked = useRef(false);

  useEffect(() => {
    if (asked.current || ps != null || d.paired !== true || busy) return;
    asked.current = true;
    void runAct("profiles", { auto: true }, refresh, true);
  }, [ps, d.paired, busy, refresh]);

  const removeOne = (p: Record<string, any>) => {
    const name = String(p.name || p.app_id || "this profile");
    const covered = Array.isArray(p.apps) ? p.apps.map(String).join(", ") : "";
    const stateText = PROFILE_STATES[String(p.state)] || String(p.state || "");
    const message = p.removable
      ? `“${name}”: ${stateText.toLowerCase()}.`
      : p.state === "wildcard"
        ? "Apps signed with it stop opening until they’re refreshed."
        : `${covered} stop${(p.apps || []).length === 1 ? "s" : ""} opening until refreshed.`;
    showLocalPopup({
      title: "Remove this profile?",
      ok: "Remove",
      danger: true,
      message,
      onok: () => {
        void runAct("remove_profiles", { uuids: [p.uuid] }, refresh);
      },
    });
  };

  return (
    <div className="page">
      <ToolHeader
        title="Profiles"
        subtitle="The provisioning profiles on this iPhone."
        onBack={() => onNavigate("tools")}
      />
      <TaskBox state={state} tool="profiles" refresh={refresh} onNavigate={onNavigate} />

      <Section
        footer="Every app installed with an Apple ID leaves a provisioning profile on the iPhone, and it stays after the app is deleted or refreshed. Remove the ones no app needs."
        actions={
          <>
            <Button
              disabled={busy}
              onClick={() => void runAct("profiles", undefined, refresh)}
            >
              {ps ? "Reload" : "Load profiles"}
            </Button>
            {ps && gone.length > 0 ? (
              <Button
                destructive
                disabled={busy}
                onClick={() =>
                  showLocalPopup({
                    title: `Remove ${gone.length} profile${gone.length === 1 ? "" : "s"}?`,
                    ok: "Remove",
                    danger: true,
                    message:
                      "Expired ones, ones no app on the iPhone uses, and ones a newer profile replaces. Every app keeps opening.",
                    onok: () => {
                      void runAct(
                        "remove_profiles",
                        { uuids: gone.map((p) => p.uuid) },
                        refresh,
                      );
                    },
                  })
                }
              >
                Remove {gone.length} unneeded
              </Button>
            ) : null}
          </>
        }
      />

      {ps ? (
        <Section header="PROFILES">
          {ps.length ? (
            ps.map((p) => {
              const e = expiry(Number(p.expires) || 0);
              const name = String(p.name || p.app_id || "Profile");
              const covered = Array.isArray(p.apps) ? p.apps.map(String).join(", ") : "";
              const tone = p.state === "in use" ? e.tone : "muted";
              return (
                <div className="row row-app" key={String(p.uuid)}>
                  <span className="row-label row-stack-text">
                    <span className="row-title">
                      {name}
                      {p.state === "in use" ? <span className="tag">In use</span> : null}
                    </span>
                    <span className="row-desc break">
                      {String(p.app_id || "")}
                      {covered ? ` · ${covered}` : ""}
                    </span>
                    <span className="row-desc">
                      <span className={`tone-${tone}`}>{e.text}</span>
                      {p.state !== "in use" && p.state !== "expired"
                        ? ` · ${PROFILE_STATES[String(p.state)] || String(p.state)}`
                        : ""}
                    </span>
                  </span>
                  <Button size="sm" disabled={busy} onClick={() => removeOne(p)}>
                    Remove
                  </Button>
                </div>
              );
            })
          ) : (
            <InfoRow>No profiles.</InfoRow>
          )}
        </Section>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------- Pairing

function selectedOther(state: SibootState): Record<string, any> | null {
  const v = state.devices ? obj(state.devices) : null;
  if (!v || !v.target || !Array.isArray(v.others)) return null;
  return (v.others.find((o: any) => obj(o).udid === v.target) as Record<string, any>) || null;
}

export function pairingFileHelp(state: SibootState): string {
  return state.lockdown_works
    ? "Make it with idevice_pair (“Remote pairing” or “Lockdown”) or jitterbugpair; the one StikDebug or SideStore uses works too. Put it in Files, then import it here."
    : "In idevice_pair on a computer, choose “Remote pairing”, click “Create”, then “Save to file…”. Put it in Files, then import it here.";
}

export function ImportPairingButton({
  state,
  refresh,
  primary = false,
}: {
  state: SibootState;
  refresh: () => void;
  primary?: boolean;
}) {
  const [importing, setImporting] = useState(false);
  const busy = busyOf(state) || importing;
  const pick = () => {
    pickPairingFile((data, name) => {
      setImporting(true);
      void runAct("import_pairing", { name, data }, refresh)
        .then((j) => {
          if (j.ok !== false && j.message) showToast(String(j.message));
        })
        .finally(() => setImporting(false));
    });
  };
  return (
    <Button
      variant={primary ? "filled" : "glass"}
      icon={<FileIcon />}
      disabled={busy}
      loading={importing}
      onClick={pick}
    >
      Import pairing file
    </Button>
  );
}

export function PairingView({
  state,
  refresh,
  onNavigate,
}: {
  state: SibootState;
  refresh: () => void;
  onNavigate: (route: string) => void;
}) {
  const busy = busyOf(state);
  const d = obj(state.device);
  const targets = Array.isArray(state.targets) ? state.targets.map(obj) : null;
  const other = selectedOther(state);
  const own = !!state.self_pair || !!other;
  const asked = useRef(false);

  useEffect(() => {
    if (asked.current || targets != null || d.paired !== true || busy) return;
    asked.current = true;
    void runAct("targets", { auto: true }, refresh, true);
  }, [targets, d.paired, busy, refresh]);

  const exportPairing = async () => {
    const j = await runAct("export_pairing", undefined, refresh);
    if (j.ok && j.file) offerFile(j.file as any);
  };

  return (
    <div className="page">
      <ToolHeader
        title="Pairing"
        subtitle="Pair this iPhone, export its pairing file, or write it to the apps that read it."
        onBack={() => onNavigate("tools")}
      />
      <TaskBox state={state} tool="pairing" refresh={refresh} onNavigate={onNavigate} />

      <Section header="THIS IPHONE">
        {d.paired ? (
          <>
            <KV k="Name" v={String(d.name || "iPhone")} />
            <KV k="Model" v={String(d.model || "")} />
            <KV k="iOS" v={String(d.ios || "")} />
            <KV k="UDID" v={String(d.udid || "")} />
            <KV k="Pairing file" v={String(d.imported || "")} />
          </>
        ) : (
          <InfoRow>
            {own
              ? "Not paired yet."
              : `iOS ${String(state.this_ios || "")} can’t pair with itself: that takes iOS 27. Import a pairing file made on a computer instead.`}
          </InfoRow>
        )}
        <div className="group-actions">
          {own ? (
            <Button
              variant="filled"
              disabled={busy}
              onClick={() => void runAct("pair_again", undefined, refresh)}
            >
              {d.paired ? "Pair again" : "Pair this iPhone"}
            </Button>
          ) : null}
          <ImportPairingButton state={state} refresh={refresh} primary={!own} />
          {d.paired ? (
            <Button icon={<ShareIcon />} onClick={() => void exportPairing()}>
              Export pairing file
            </Button>
          ) : null}
        </div>
      </Section>
      {!own ? <Foot>{pairingFileHelp(state)}</Foot> : null}

      <Section
        header="APPS"
        footer="Apps like SideStore and StikDebug need the pairing file."
        actions={
          targets == null ? (
            <Button
              disabled={busy || d.paired !== true}
              onClick={() => void runAct("targets", undefined, refresh)}
            >
              Find apps
            </Button>
          ) : undefined
        }
      >
        {targets == null ? null : targets.length === 0 ? (
          <>
            <InfoRow>None of your apps uses a pairing file.</InfoRow>
            <div className="group-actions">
              <Button
                icon={<RefreshIcon />}
                disabled={busy}
                onClick={() => void runAct("targets", undefined, refresh)}
              >
                Scan again
              </Button>
            </div>
          </>
        ) : (
          targets.map((x, i) => (
            <div className="row row-app" key={String(x.bundle_id ?? i)}>
              <span className="row-label row-stack-text">
                <span className="row-title">{String(x.name || x.bundle_id || "App")}</span>
                {x.target && x.target !== x.name ? (
                  <span className="row-desc break">{String(x.target)}</span>
                ) : null}
              </span>
              <Button
                size="sm"
                disabled={busy}
                onClick={() =>
                  void runAct("write_pairing", { bundle_id: x.bundle_id }, refresh)
                }
              >
                Write
              </Button>
            </div>
          ))
        )}
      </Section>

      {targets && targets.length > 0 ? (
        <div className="section-actions">
          <Button
            variant="filled"
            disabled={busy}
            onClick={() => void runAct("write_pairing", undefined, refresh)}
          >
            Write to all
          </Button>
          <Button
            icon={<RefreshIcon />}
            disabled={busy}
            onClick={() => void runAct("targets", undefined, refresh)}
          >
            Scan again
          </Button>
        </div>
      ) : null}
    </div>
  );
}
