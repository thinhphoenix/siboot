import { useEffect, useRef } from "react";
import { Button } from "../../ui";
import { act, type SibootState } from "../../api";
import { runAct, showToast } from "../../actions";
import { expiry, fmtDate } from "../../format";
import { FileIcon, SealIcon } from "../../icons";
import { showLocalPopup } from "../../overlayStore";
import { IS_ISH } from "../../platform";
import { offerFile, pickFileBase64 } from "../../platformActions";
import { startPip, stopPip } from "../../pip";
import { TaskBox } from "../../TaskBox";
import { busyOf, Card, Foot, InfoRow, KV, obj, Section, ToolHeader } from "./common";

/** The password a certificate seller's readme names ("Password is x", "P12 password: x"), or ''. */
function readmePassword(text: string): string {
  for (const line of text.split(/\r?\n|\r/)) {
    const m = /^(?:p12\s+|certificate\s+)?password\s*(?:is\b|:|=)\s*(.*)$/i.exec(line.trim());
    const value = m && m[1].trim().replace(/^(["'`“])(.*?)["'`”]?$/, "$2");
    if (value) return value;
  }
  return "";
}

interface CertZip {
  p12: string;
  profile: string;
  password: string;
}

/** The .p12 and the profile in a zip (base64), as certificate sellers send them, and the password its readme names. */
async function certificateZip(base64: string): Promise<CertZip | null> {
  const b = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  const v = new DataView(b.buffer);
  let end = b.length - 22;
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end -= 1;
  if (end < 0) return null;
  const files: Record<string, { how: number; size: number; at: number }> = {};
  let at = v.getUint32(end + 16, true);
  try {
    for (let n = v.getUint16(end + 10, true); n > 0 && v.getUint32(at, true) === 0x02014b50; n -= 1) {
      const name = new TextDecoder().decode(b.subarray(at + 46, at + 46 + v.getUint16(at + 28, true)));
      const file = name.split("/").pop() || "";
      const kind = (/\.(p12|pfx|mobileprovision|txt)$/i.exec(file) || [])[1];
      if (
        kind &&
        !name.startsWith("__MACOSX/") &&
        !file.startsWith(".") &&
        v.getUint32(at + 24, true) <= 4 << 20
      ) {
        const key = kind.toLowerCase().replace("pfx", "p12");
        files[key] = files[key] || {
          how: v.getUint16(at + 10, true),
          size: v.getUint32(at + 20, true),
          at: v.getUint32(at + 42, true),
        };
      }
      at += 46 + v.getUint16(at + 28, true) + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
    }
    const read = async (f: { how: number; size: number; at: number }): Promise<Uint8Array> => {
      const from = f.at + 30 + v.getUint16(f.at + 26, true) + v.getUint16(f.at + 28, true);
      const data = b.subarray(from, from + f.size);
      if (f.how === 0) return data;
      const out = new Blob([data as unknown as BlobPart])
        .stream()
        .pipeThrough(new DecompressionStream("deflate-raw"));
      return new Uint8Array(await new Response(out).arrayBuffer());
    };
    if (!files.p12 || !files.mobileprovision) return null;
    const text = async (f: { how: number; size: number; at: number }) => {
      const data = await read(f);
      let bin = "";
      for (let i = 0; i < data.length; i += 1) bin += String.fromCharCode(data[i]);
      return btoa(bin);
    };
    return {
      p12: await text(files.p12),
      profile: await text(files.mobileprovision),
      password: files.txt ? readmePassword(new TextDecoder().decode(await read(files.txt))) : "",
    };
  } catch {
    return null;
  }
}

/** The .p12, its password, then the .mobileprovision made for it; or the .zip both came in. */
export async function useEnterprise(refresh: () => void): Promise<void> {
  const p12 = await pickFileBase64(".p12,.pfx,.zip,application/x-pkcs12,application/zip");
  if (p12 == null) return;
  let zip: CertZip | null = null;
  if (p12.startsWith("UEsDB")) {
    zip = await certificateZip(p12);
    if (!zip) {
      showToast("That zip doesn’t hold both a .p12 and a .mobileprovision.", true);
      return;
    }
    if (zip.password) {
      const j = await act("enterprise", {
        p12: zip.p12,
        password: zip.password,
        profile: zip.profile,
      }).catch(() => ({ ok: false as const, message: "siboot isn’t answering." }));
      refresh();
      if (j.ok) {
        if (j.message) showToast(String(j.message));
        return;
      }
      if (!/^Wrong password/.test(String(j.message || ""))) {
        showToast(String(j.message || "siboot isn’t answering."), true);
        return;
      }
    }
  }
  showLocalPopup({
    icon: "seal",
    title: "Certificate password",
    ok: zip ? "Use it" : "Next",
    message:
      "The password of the .p12 (empty if none)." +
      (zip ? "" : " Then choose its provisioning profile (.mobileprovision)."),
    input: { type: "password", placeholder: "Password", autoComplete: "off" },
    onok: async (password) => {
      const profile = zip
        ? zip.profile
        : await pickFileBase64(".mobileprovision,application/x-apple-aspen-mobileprovision");
      if (profile == null) return;
      const j = await act("enterprise", {
        p12: zip ? zip.p12 : p12,
        password: password || "",
        profile,
      }).catch(() => ({ ok: false as const, message: "siboot isn’t answering." }));
      refresh();
      if (j.ok) {
        if (j.message) showToast(String(j.message));
      } else {
        showToast(String(j.message || "siboot isn’t answering."), true);
      }
    },
  });
}

/** Tools › Certificates › Import a certificate: the .p12, then its password. */
export async function importCert(refresh: () => void): Promise<void> {
  const p12 = await pickFileBase64(".p12,.pfx,application/x-pkcs12");
  if (p12 == null) return;
  showLocalPopup({
    icon: "seal",
    title: "Import certificate",
    ok: "Import",
    message: "The password it was exported with (empty if none).",
    input: { type: "password", placeholder: "Password", autoComplete: "off" },
    onok: (password) => {
      void runAct("import_certificate", { p12, password: password || "" }, refresh);
    },
  });
}

export function exportCert(refresh: () => void): void {
  showLocalPopup({
    icon: "seal",
    title: "Export certificate",
    ok: "Export",
    message: "Saves the certificate and its private key as a .p12 file.",
    input: { type: "password", placeholder: "Password (optional)", autoComplete: "new-password" },
    onok: async (password) => {
      const j = await runAct("export_cert", { password }, refresh);
      if (j.ok && j.file) offerFile(j.file as any);
    },
  });
}

/**
 * SideStore puts its .p12 in place of $(BASE64_CERT) and opens the link in Safari:
 * this page's certificate route, which checks it and asks before using it.
 * On a-Shell the Picture in Picture keeps siboot running while SideStore is in front.
 */
export async function askSideStore(refresh: () => void): Promise<void> {
  if (!IS_ISH) {
    startPip("certs");
    const j = await runAct("sidestore_certificate", undefined, refresh);
    if (j.ok === false) stopPip();
    return;
  }
  const enc = (s: string) =>
    s.replace(/[^A-Za-z0-9]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0"));
  const back = `${window.location.origin}${window.location.pathname}certificate?data=$(BASE64_CERT)&password=$(PASSWORD)`;
  window.location.href = `sidestore://certificate?callback_template=${enc(back)}`;
}

export function CertsView({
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
  const certs = Array.isArray(state.certs) ? state.certs.map(obj) : null;
  const xcode = Number(state.certs_xcode || 0);
  const asked = useRef(false);

  useEffect(() => {
    if (asked.current || certs != null || !account.email || busy) return;
    asked.current = true;
    void runAct("certs", { auto: true }, refresh, true);
  }, [certs, account.email, busy, refresh]);

  return (
    <div className="page">
      <ToolHeader
        title="Certificates"
        subtitle="The signing certificates siboot can use."
        onBack={() => onNavigate("tools")}
      />
      <TaskBox state={state} tool="certs" refresh={refresh} onNavigate={onNavigate} />

      <Section
        header="CERTIFICATES"
        footer={
          certs && xcode > 0
            ? `Not listed: ${
                xcode === 1 ? "an Apple Development certificate" : `${xcode} Apple Development certificates`
              }, the kind Xcode makes, which Apple doesn’t let siboot revoke.`
            : undefined
        }
      >
        <div className="group-actions">
          <Button disabled={busy} onClick={() => void runAct("certs", undefined, refresh)}>
            {certs ? "Reload" : "Load certificates"}
          </Button>
        </div>
        {certs ? (
          certs.length ? (
            certs.map((c) => {
              const e = expiry(Number(c.expires) || 0, true);
              const name = String(c.name || "Certificate");
              return (
                <div className="row row-app" key={String(c.serial)}>
                  <span className="row-label row-stack-text">
                    <span className="row-title">
                      {name}
                      {c.current ? <span className="tag">In use</span> : null}
                    </span>
                    <span className="row-desc">
                      …{String(c.serial || "").slice(-6)} ·{" "}
                      <span className={`tone-${e.tone}`}>{e.text}</span>
                    </span>
                  </span>
                  {c.current ? (
                    <Button size="sm" disabled={busy} onClick={() => exportCert(refresh)}>
                      Export
                    </Button>
                  ) : null}
                  <Button
                    size="sm"
                    destructive
                    disabled={busy}
                    onClick={() =>
                      showLocalPopup({
                        title: "Revoke this certificate?",
                        ok: "Revoke",
                        danger: true,
                        message: `Apps signed with “${name}” stop opening until they’re signed again.`,
                        onok: () => {
                          void runAct("revoke", { serial: c.serial }, refresh);
                        },
                      })
                    }
                  >
                    Revoke
                  </Button>
                </div>
              );
            })
          ) : (
            <InfoRow>No certificates.</InfoRow>
          )
        ) : null}
      </Section>

      <Section header="IMPORT A CERTIFICATE" footer="A .p12 exported where it signs (siboot or BariStore on your iPad, iLoader X, SideStore…): siboot signs with it too, so neither revokes the other’s.">
        <div className="group-actions">
          <Button
            icon={<FileIcon />}
            disabled={busy}
            onClick={() => void importCert(refresh)}
          >
            Import a certificate (.p12)
          </Button>
        </div>
      </Section>

      <Section header="SIDESTORE’S CERTIFICATE" footer="Sign with SideStore’s certificate so neither app revokes the other’s.">
        <div className="group-actions">
          <Button
            icon={<SealIcon />}
            disabled={busy}
            onClick={() => void askSideStore(refresh)}
          >
            Use SideStore’s certificate
          </Button>
        </div>
      </Section>
    </div>
  );
}

/** Settings › Enterprise certificates (BariStore's). */
export function EnterpriseSection({
  state,
  refresh,
}: {
  state: SibootState;
  refresh: () => void;
}) {
  const busy = busyOf(state);
  const all = Array.isArray(state.enterprise) ? state.enterprise.map(obj) : [];
  const used = all.find((e) => e.in_use);
  const d = obj(state.device);
  const addLabel = all.length ? "Add another certificate" : "Use an enterprise certificate";
  const add = (
    <Button
      icon={<FileIcon />}
      disabled={busy || d.paired !== true}
      onClick={() => void useEnterprise(refresh)}
    >
      {addLabel}
    </Button>
  );
  const unpaired = d.paired !== true;

  if (!all.length) {
    return (
      <Section
        header="ENTERPRISE CERTIFICATE"
        footer="Sign with a certificate of your own and its provisioning profile instead of an Apple ID: no weekly refresh, no App ID limit. Choose the .p12, or the .zip both came in."
      >
        {unpaired ? <InfoRow>Pair this iPhone first: the profile has to include it.</InfoRow> : null}
        <div className="group-actions">{add}</div>
      </Section>
    );
  }

  return (
    <Section header={all.length > 1 ? "ENTERPRISE CERTIFICATES" : "ENTERPRISE CERTIFICATE"}>
      <KV k="Signing with" v={used ? `${String(used.name)} (${String(used.team)})` : "Your Apple ID"} />
      <InfoRow>
        {!used
          ? `Your Apple ID signs. The certificate${all.length > 1 ? "s stay" : " stays"} here for when you want ${
              all.length > 1 ? "them." : "it."
            }`
          : used.one_app
            ? "The profile is for one App ID: every app is signed with it, each under its own identifier, side by side."
            : "Installs, refreshes and updates sign with it, without your Apple ID: nothing needs refreshing until it ends."}
      </InfoRow>
      {all.map((e) => {
        const name = String(e.name || "Certificate");
        const team = String(e.team_name || "");
        return (
          <div className="ent-block" key={String(e.id)}>
            <KV k="Certificate" v={name} />
            <KV k="Team" v={`${team} (${String(e.team || "")})`} />
            <KV k="App ID" v={String(e.app_id || "")} />
            <KV k="Signs until" v={e.expires ? fmtDate(Number(e.expires)) : "Unknown"} />
            <div className="group-actions">
              <Button
                disabled={busy}
                onClick={() =>
                  void runAct("enterprise_use", { id: e.in_use ? "" : e.id }, refresh)
                }
              >
                {e.in_use ? "Use my Apple ID" : "Use this certificate"}
              </Button>
              <Button
                destructive
                disabled={busy}
                onClick={() =>
                  showLocalPopup({
                    title: "Remove the certificate?",
                    ok: "Remove",
                    danger: true,
                    message:
                      `“${name}” (${team}) is deleted from here` +
                      (e.in_use ? ", and siboot signs with your Apple ID" : "") +
                      ". Apps signed with it keep working until it ends.",
                    onok: () => {
                      void runAct("enterprise_stop", { id: e.id }, refresh);
                    },
                  })
                }
              >
                Remove it
              </Button>
            </div>
          </div>
        );
      })}
      {unpaired ? <InfoRow>Pair this iPhone first: the profile has to include it.</InfoRow> : null}
      <div className="group-actions">{add}</div>
    </Section>
  );
}
