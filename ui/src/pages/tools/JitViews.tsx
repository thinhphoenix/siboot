import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button, Checkbox } from "../../ui";
import type { SibootState } from "../../api";
import { runAct } from "../../actions";
import { CheckIcon, RefreshIcon } from "../../icons";
import { TaskBox } from "../../TaskBox";
import { busyOf, Card, InfoRow, obj, Section, ToolHeader } from "./common";

const JIT_NAMES: Record<string, string> = {
  universal: "Universal",
  legacy: "Legacy",
  geode: "Geode",
  macios: "maciOS",
};

const JIT_OPTIONS: { value: string; label: string }[] = [
  { value: "", label: "Auto" },
  { value: "universal", label: "Universal" },
  { value: "legacy", label: "Legacy" },
  { value: "geode", label: "Geode" },
  { value: "macios", label: "maciOS" },
];

/** The app's JIT script picker (Auto, Universal, Legacy, Geode, maciOS). */
function JitScriptSelect({
  state,
  refresh,
  scriptKey,
  fallbackAuto = "universal",
  label,
}: {
  state: SibootState;
  refresh: () => void;
  scriptKey: string;
  fallbackAuto?: string;
  label: string;
}) {
  const scripts = obj(obj(state.settings).jit_scripts);
  const savedRaw = typeof scripts[scriptKey] === "string" ? String(scripts[scriptKey]) : "";
  const server = JIT_NAMES[savedRaw] ? savedRaw : "";
  const [pending, setPending] = useState<string | null>(null);
  useEffect(() => {
    if (pending !== null && server === pending) setPending(null);
  }, [pending, server]);
  const value = pending ?? server;
  const latest = useRef({ state, refresh });
  latest.current = { state, refresh };
  const onChange = useCallback(
    (event: React.ChangeEvent<HTMLSelectElement>) => {
      const next = event.target.value;
      setPending(next);
      const s = latest.current.state;
      const map: Record<string, string> = { ...obj(obj(s.settings).jit_scripts) } as Record<
        string,
        string
      >;
      if (next) map[scriptKey] = next;
      else delete map[scriptKey];
      void runAct("settings", { settings: { jit_scripts: map } }, latest.current.refresh).then(
        (r) => {
          if (r.ok === false) setPending((p) => (p === next ? null : p));
        },
      );
    },
    [scriptKey],
  );
  const autoName = JIT_NAMES[value] || JIT_NAMES[fallbackAuto] || "Universal";
  // The first option's label says which script Auto resolves to when none is saved.
  const items = useMemo(
    () => JIT_OPTIONS.map((o) => (o.value === "" ? { ...o, label: `Auto (${autoName})` } : o)),
    [autoName],
  );
  return (
    <select className="jit-select" aria-label={label} value={value} onChange={onChange}>
      {items.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function JitView({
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
  const list = Array.isArray(state.jit_apps) ? state.jit_apps.map(obj) : null;
  const lcApps = Array.isArray(state.lc_apps) ? state.lc_apps.map(obj) : null;
  const txm = !!state.jit_txm;
  const asked = useRef(false);

  useEffect(() => {
    if (asked.current || list != null || d.paired !== true || busy) return;
    asked.current = true;
    void runAct("jit_apps", { auto: true }, refresh, true);
  }, [list, d.paired, busy, refresh]);

  return (
    <div className="page">
      <ToolHeader
        title="JIT"
        subtitle="Just-in-time compilation for emulators and other apps that need it."
        onBack={() => onNavigate("tools")}
      />
      <TaskBox state={state} tool="jit" refresh={refresh} onNavigate={onNavigate} />

      <Section
        header="APPS"
        footer="For emulators and other apps that need JIT."
      >
        <div className="group-actions">
          <Button
            disabled={busy}
            onClick={() => void runAct("jit_apps", undefined, refresh)}
          >
            {list ? "Reload" : "Load apps"}
          </Button>
        </div>
        {list && list.length > 0 && !txm ? (
          <InfoRow>
            This iPhone has no TXM: every app is attached and let go at once, which is all JIT
            takes here.
          </InfoRow>
        ) : null}
        {list ? (
          list.length ? (
            list.map((a) => (
              <div className="row row-app row-jit" key={String(a.bundle_id)}>
                <span className="row-label row-stack-text">
                  <span className="row-title">{String(a.name || a.bundle_id || "App")}</span>
                  {txm ? (
                    <JitScriptSelect
                      state={state}
                      refresh={refresh}
                      scriptKey={String(a.bundle_id)}
                      fallbackAuto={String(a.jit_auto || "universal")}
                      label={`JIT script for ${String(a.name || a.bundle_id || "app")}`}
                    />
                  ) : (
                    <span className="row-desc">Attached, then let go</span>
                  )}
                </span>
                <Button
                  size="sm"
                  disabled={busy}
                  onClick={() =>
                    void runAct(
                      "jit",
                      { bundle_id: a.bundle_id, name: a.name },
                      refresh,
                    )
                  }
                >
                  Enable JIT
                </Button>
              </div>
            ))
          ) : (
            <InfoRow>No app here can use JIT. Apps siboot installs can.</InfoRow>
          )
        ) : null}
      </Section>

      <Section
        header="IN LIVECONTAINER"
        footer="Apps inside LiveContainer, opened with JIT at once. In a shortcut: siboot openjit lc and the identifier shown here."
      >
        <div className="group-actions">
          <Button
            disabled={busy}
            onClick={() => void runAct("lc_apps", undefined, refresh)}
          >
            {lcApps ? "Reload" : "Load LiveContainer’s apps"}
          </Button>
        </div>
        {lcApps ? (
          lcApps.length ? (
            lcApps.map((a) => (
              <div className="row row-app row-jit" key={String(a.bundle_id)}>
                <span className="row-label row-stack-text">
                  <span className="row-title">{String(a.name || a.bundle_id || "App")}</span>
                  <span className="row-desc break">{String(a.bundle_id || "")}</span>
                  {txm ? (
                    <JitScriptSelect
                      state={state}
                      refresh={refresh}
                      scriptKey={`lc:${String(a.bundle_id)}`}
                      fallbackAuto="universal"
                      label={`JIT script for ${String(a.name || a.bundle_id || "app")}`}
                    />
                  ) : (
                    <span className="row-desc">Attached, then let go</span>
                  )}
                </span>
                <Button
                  size="sm"
                  disabled={busy}
                  onClick={() =>
                    void runAct(
                      "jit",
                      { lc: true, bundle_id: a.bundle_id, name: a.name },
                      refresh,
                    )
                  }
                >
                  Enable JIT
                </Button>
              </div>
            ))
          ) : (
            <InfoRow>
              LiveContainer has no app here. Its hidden and locked apps, and those it shares with
              LiveContainer2 and 3, aren’t listed.
            </InfoRow>
          )
        ) : null}
      </Section>
    </div>
  );
}

// ---------------------------------------------------------------- Entitlements

const CAPS: { id: string; name: string; memory?: boolean }[] = [
  { id: "INCREASED_MEMORY_LIMIT", name: "Increased Memory Limit", memory: true },
  { id: "EXTENDED_VIRTUAL_ADDRESSING", name: "Extended Virtual Addressing", memory: true },
  { id: "INCREASED_DEBUGGING_MEMORY_LIMIT", name: "Increased Debugging Memory Limit", memory: true },
  { id: "APP_GROUPS", name: "App Groups" },
  { id: "GAME_CENTER", name: "Game Center" },
  { id: "IN_APP_PURCHASE", name: "In-App Purchase" },
  { id: "INTER_APP_AUDIO", name: "Inter-App Audio" },
  { id: "HEALTHKIT", name: "HealthKit" },
  { id: "HOMEKIT", name: "HomeKit" },
  { id: "PERSONAL_VPN", name: "Personal VPN" },
  { id: "WIRELESS_ACCESSORY_CONFIGURATION", name: "Wireless Accessory Configuration" },
  { id: "DATA_PROTECTION", name: "Data Protection" },
];
const RECOMMENDED = CAPS.filter((c) => c.memory).map((c) => c.id);

function CapGroup({
  title,
  list,
  caps,
  onToggle,
}: {
  title: string;
  list: typeof CAPS;
  caps: Set<string>;
  onToggle: (id: string, on: boolean) => void;
}) {
  return (
    <>
      <div className="subhead-row">{title}</div>
      {list.map((c) => (
        <label className="row row-app row-check-row" key={c.id}>
          <span className="row-label">{c.name}</span>
          <Checkbox
            aria-label={c.name}
            checked={caps.has(c.id)}
            onCheckedChange={(on) => onToggle(c.id, !!on)}
          />
        </label>
      ))}
    </>
  );
}

export function EntitlementsView({
  state,
  refresh,
  onNavigate,
}: {
  state: SibootState;
  refresh: () => void;
  onNavigate: (route: string) => void;
}) {
  const busy = busyOf(state);
  const account = obj(state.account);
  const ids = Array.isArray(state.app_ids) ? state.app_ids.map(obj) : null;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [caps, setCaps] = useState<Set<string>>(() => new Set(RECOMMENDED));
  const asked = useRef(false);

  useEffect(() => {
    if (asked.current || ids != null || !account.email || busy) return;
    asked.current = true;
    void runAct("app_ids", { auto: true }, refresh, true);
  }, [ids, account.email, busy, refresh]);

  const sel = ids ? ids.find((a) => String(a.id ?? a.identifier) === selectedId) : null;
  const toggle = (id: string, on: boolean) => {
    setCaps((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  return (
    <div className="page">
      <ToolHeader
        title="Entitlements"
        subtitle="Add capabilities to an App ID, then reinstall the app."
        onBack={() => onNavigate("tools")}
      />
      <TaskBox state={state} tool="entitlements" refresh={refresh} onNavigate={onNavigate} />

      <Section
        header="APP IDS"
        footer="Add capabilities to an App ID, then reinstall the app."
      >
        <div className="group-actions">
          <Button
            disabled={busy}
            onClick={() => void runAct("app_ids", undefined, refresh)}
          >
            {ids ? "Reload" : "Load App IDs"}
          </Button>
        </div>
        {ids ? (
          ids.length ? (
            ids.map((a) => {
              const key = String(a.id ?? a.identifier);
              const on = selectedId === key;
              return (
                <button
                  key={key}
                  type="button"
                  className={`row row-button${on ? " is-selected" : ""}`}
                  aria-pressed={on}
                  onClick={() => setSelectedId(key)}
                >
                  <span className="row-label row-stack-text">
                    <span className="row-title">{String(a.name || a.title || a.identifier)}</span>
                    <span className="row-desc break">{String(a.identifier || "")}</span>
                  </span>
                  {on ? <CheckIcon className="row-check" /> : null}
                </button>
              );
            })
          ) : (
            <InfoRow>No App IDs yet.</InfoRow>
          )
        ) : null}
      </Section>

      {sel ? (
        <Section
          header={`CAPABILITIES FOR ${String(sel.name || sel.title || sel.identifier)}`}
        >
          <div className="group-actions">
            <Button size="sm" onClick={() => setCaps(new Set(RECOMMENDED))}>
              Recommended
            </Button>
            <Button size="sm" onClick={() => setCaps(new Set(CAPS.map((c) => c.id)))}>
              All
            </Button>
            <Button size="sm" onClick={() => setCaps(new Set())}>
              None
            </Button>
          </div>
          <CapGroup
            title="Memory and performance"
            list={CAPS.filter((c) => c.memory)}
            caps={caps}
            onToggle={toggle}
          />
          <CapGroup
            title="Other"
            list={CAPS.filter((c) => !c.memory)}
            caps={caps}
            onToggle={toggle}
          />
          <div className="group-actions">
            <Button
              variant="filled"
              disabled={!caps.size || busy}
              style={{ flex: "1 1 auto" }}
              onClick={() =>
                void runAct(
                  "capabilities",
                  { app_id: sel.id, capabilities: Array.from(caps) },
                  refresh,
                )
              }
            >
              {caps.size ? `Enable ${caps.size}` : "Choose capabilities"}
            </Button>
          </div>
        </Section>
      ) : null}
    </div>
  );
}
