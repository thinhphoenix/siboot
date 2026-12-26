import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "glisse";
import type { SibootState } from "../../api";
import { runAct, showToast } from "../../actions";
import { agoText, expiry, fmtDate } from "../../format";
import { LinkIcon, PlusIcon, RefreshIcon, ShareIcon, WifiIcon } from "../../icons";
import { MemoSegmented } from "../../controls";
import { showLocalPopup } from "../../overlayStore";
import { offerFile } from "../../platformActions";
import { TaskBox } from "../../TaskBox";
import { Actions, busyOf, Card, Foot, InfoRow, KV, obj, Section, ToolHeader } from "./common";

const HOW_IP: Record<string, string> = {
  pairing: "from pairing",
  network: "found on this Wi-Fi",
  typed: "typed",
};

function selectedOther(state: SibootState): Record<string, any> | null {
  const v = state.devices ? obj(state.devices) : null;
  if (!v || !v.target || !Array.isArray(v.others)) return null;
  return (v.others.find((o: any) => obj(o).udid === v.target) as Record<string, any>) || null;
}

/** The apps siboot installed on an iPhone, with the days they have left. */
function DeviceApps({ apps }: { apps: unknown }) {
  const list = Array.isArray(apps) ? apps.map(obj) : [];
  if (!list.length) return <InfoRow>No apps installed by siboot yet.</InfoRow>;
  return (
    <>
      {list.map((a, i) => {
        const e = a.expires
          ? expiry(Number(a.expires) || 0)
          : { text: "Expiry unknown", tone: "muted" as const };
        const days =
          a.days == null
            ? ""
            : a.days === 0
              ? e.tone === "negative"
                ? "expired"
                : "under a day"
              : `${String(a.days)} ${a.days === 1 ? "day" : "days"}`;
        return (
          <div className="row row-app" key={String(a.bundle_id ?? i)}>
            <span className="row-label row-stack-text">
              <span className="row-title">{String(a.name || a.bundle_id || "App")}</span>
              <span className="row-desc break">{String(a.bundle_id || "")}</span>
            </span>
            <span className={`row-desc tone-${e.tone}`}>{days || e.text}</span>
          </div>
        );
      })}
    </>
  );
}

function exportPairing(refresh: () => void) {
  void runAct("export_pairing", undefined, refresh).then((j) => {
    if (j.ok && j.file) offerFile(j.file as any);
  });
}

export function DevicesView({
  state,
  refresh,
  onNavigate,
}: {
  state: SibootState;
  refresh: () => void;
  onNavigate: (route: string) => void;
}) {
  const busy = busyOf(state);
  const v = obj(state.devices);
  const target = v.target ? String(v.target) : "";
  const others = Array.isArray(v.others) ? v.others.map(obj) : [];
  const discovered = Array.isArray(state.discovered)
    ? state.discovered.map(obj).filter((x) => !x.this)
    : null;
  const [pickedTab, setPickedTab] = useState<string | null>(null);
  const tab = pickedTab ?? (target ? "others" : "this");
  const device = obj(state.device);
  const live = target ? {} : device;
  const asked = useRef(false);

  useEffect(() => {
    if (asked.current || Array.isArray(state.apps) || device.paired !== true || busy) return;
    asked.current = true;
    void runAct("apps", { auto: true }, refresh, true);
  }, [state.apps, device.paired, busy, refresh]);

  const itemsKey = String(others.length);
  const tabItems = useMemo(
    () => [
      { value: "this", label: "This iPhone" },
      {
        value: "others",
        label: `Other devices${others.length ? ` (${others.length})` : ""}`,
      },
    ],
    [itemsKey],
  );
  const ref = useRef({ refresh, busy });
  ref.current = { refresh, busy };
  const onTab = useCallback((value: string | number) => {
    setPickedTab(String(value));
  }, []);

  const typeAddress = (o: Record<string, any> | null) => {
    showLocalPopup({
      icon: "link",
      title: o ? `Address of ${String(o.name || "the iPhone")}` : "Pair at an address",
      message: `${o ? "Its Wi-Fi address" : "The other iPhone’s Wi-Fi address"}: on it, Settings › Wi-Fi › ⓘ › IP Address.`,
      input: {
        type: "text",
        placeholder: "192.168.1.42",
        value: o ? String(o.ip || "") : "",
        inputMode: "decimal",
      },
      ok: o ? "Keep" : "Start pairing",
      onok: (value) => {
        const ip = String(value || "")
          .trim()
          .replace(/,/g, ".");
        if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) {
          showToast("Type an address like 192.168.1.42.", true);
          return;
        }
        if (o) void runAct("device_ip", { udid: o.udid, ip }, ref.current.refresh);
        else void runAct("pair_other", { ip }, ref.current.refresh);
      },
    });
  };

  const inUse = (on: boolean) => (on ? <span className="tag">In use</span> : null);

  const header = (
    <ToolHeader
      title="Devices"
      subtitle="This iPhone, and other iPhones siboot can install on over Wi-Fi."
      onBack={() => onNavigate("tools")}
    />
  );

  if (tab === "this") {
    const t = obj(v.this);
    const apps = Array.isArray(t.apps) ? t.apps : [];
    return (
      <div className="page">
        {header}
        <div className="tools-seg">
          <MemoSegmented
            aria-label="Devices sections"
            items={tabItems}
            value={tab}
            onValueChange={onTab}
          />
        </div>
        <TaskBox state={state} tool="devices" refresh={refresh} onNavigate={onNavigate} />

        <Section
          header={String(t.name || live.name || "This iPhone")}
          extra={inUse(!target)}
        >
          {t.paired ? (
            <>
              <KV k="Model" v={String(t.model || live.model || "")} />
              <KV k="iOS" v={String(live.ios || "")} />
              <KV k="UDID" v={String(t.udid || live.udid || "")} />
              <KV k="Reached" v="Through Loopback" />
            </>
          ) : (
            <InfoRow>Not paired yet: siboot pairs it the first time you install.</InfoRow>
          )}
          <div className="group-actions">
            {target ? (
              <Button
                variant="filled"
                icon={<WifiIcon />}
                disabled={busy}
                onClick={() => void runAct("select_device", { udid: "" }, refresh)}
              >
                Use this iPhone
              </Button>
            ) : t.paired ? (
              <Button icon={<ShareIcon />} onClick={() => exportPairing(refresh)}>
                Export pairing file
              </Button>
            ) : null}
          </div>
        </Section>

        <Section header="INSTALLED BY SIBOOT">
          <DeviceApps apps={apps} />
        </Section>
      </div>
    );
  }

  return (
    <div className="page">
      {header}
      <div className="tools-seg">
        <MemoSegmented
          aria-label="Devices sections"
          items={tabItems}
          value={tab}
          onValueChange={onTab}
        />
      </div>
      <TaskBox state={state} tool="devices" refresh={refresh} onNavigate={onNavigate} />

      <Section
        header="OTHER IPHONES"
        footer="siboot installs on another iPhone on this Wi-Fi too, once paired. It finds it again by itself when its address changes; a typed address works where the network hides it."
        actions={
          <>
            <Button
              variant="filled"
              icon={<PlusIcon />}
              disabled={busy}
              onClick={() => void runAct("pair_other", { ip: "" }, refresh)}
            >
              Pair another iPhone
            </Button>
            <Button icon={<LinkIcon />} disabled={busy} onClick={() => typeAddress(null)}>
              Pair at an address
            </Button>
            <Button
              icon={<RefreshIcon />}
              disabled={busy}
              onClick={() => void runAct("find_devices", undefined, refresh)}
            >
              Look on this Wi-Fi
            </Button>
          </>
        }
      />

      {discovered ? (
        <Section header="ON THIS WI-FI">
          {discovered.length ? (
            discovered.map((x, i) => (
              <div className="row row-app" key={`${String(x.identifier || x.ip || i)}-${String(x.ip || "")}`}>
                <span className="row-label row-stack-text">
                  <span className="row-title">
                    {String(x.name || "An iPhone not paired with siboot")}
                  </span>
                  <span className="row-desc">
                    {String(x.ip || "")}
                    {x.port ? `:${String(x.port)}` : ""}
                  </span>
                </span>
                {x.udid ? (
                  x.udid === target ? (
                    <span className="tag">In use</span>
                  ) : (
                    <Button
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        void runAct("select_device", { udid: x.udid }, refresh)
                      }
                    >
                      Use
                    </Button>
                  )
                ) : (
                  <Button
                    size="sm"
                    disabled={busy}
                    onClick={() => void runAct("pair_other", { ip: x.ip }, refresh)}
                  >
                    Pair
                  </Button>
                )}
              </div>
            ))
          ) : (
            <InfoRow>
              No other iPhone answered. A locked iPhone may not: unlock it and look again.
            </InfoRow>
          )}
        </Section>
      ) : null}

      {others.length ? (
        others.map((o) => {
          const on = String(o.udid) === target;
          const addr = o.ip
            ? `${String(o.ip)}${HOW_IP[String(o.how)] ? ` · ${HOW_IP[String(o.how)]}` : ""}${
                o.ip_at ? ` · ${agoText(Number(o.ip_at))}` : ""
              }`
            : "Not known yet";
          return (
            <Section
              key={String(o.udid)}
              header={String(o.name || "iPhone")}
              extra={inUse(on)}
            >
              <KV k="Model" v={String(o.model || "")} />
              <KV k="iOS" v={String(o.ios || "")} />
              <KV k="UDID" v={String(o.udid || "")} />
              <KV k="Address" v={addr} />
              <KV
                k="Pairing"
                v={
                  o.paired
                    ? `Kept${o.paired_at ? ` · ${fmtDate(Number(o.paired_at))}` : ""}`
                    : "Missing: pair it again"
                }
              />
              <KV k="Last connected" v={o.seen ? agoText(Number(o.seen)) : "Not yet"} />
              <div className="subhead-row">Installed by siboot</div>
              <DeviceApps apps={o.apps} />
              <div className="group-actions">
                {!on && o.paired ? (
                  <Button
                    variant="filled"
                    icon={<WifiIcon />}
                    disabled={busy}
                    onClick={() =>
                      void runAct("select_device", { udid: o.udid }, refresh)
                    }
                  >
                    Use this iPhone
                  </Button>
                ) : null}
                {on && o.paired ? (
                  <Button icon={<ShareIcon />} onClick={() => exportPairing(refresh)}>
                    Export pairing file
                  </Button>
                ) : null}
                {!o.paired ? (
                  <Button
                    variant="filled"
                    icon={<LinkIcon />}
                    disabled={busy}
                    onClick={() =>
                      void runAct("pair_other", { ip: o.ip || "" }, refresh)
                    }
                  >
                    Pair again
                  </Button>
                ) : null}
                <Button icon={<LinkIcon />} disabled={busy} onClick={() => typeAddress(o)}>
                  Address…
                </Button>
                <Button
                  destructive
                  disabled={busy}
                  onClick={() =>
                    showLocalPopup({
                      title: `Forget ${String(o.name || "this iPhone")}?`,
                      ok: "Forget",
                      danger: true,
                      message: "Its pairing file and siboot’s list of its apps go. The apps stay on it.",
                      onok: () => {
                        void runAct("forget_device", { udid: o.udid }, refresh);
                      },
                    })
                  }
                >
                  Forget
                </Button>
              </div>
            </Section>
          );
        })
      ) : (
        <Card>
          <InfoRow>No other iPhone paired yet.</InfoRow>
        </Card>
      )}
    </div>
  );
}
