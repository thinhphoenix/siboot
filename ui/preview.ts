import { join } from "node:path";

const ROOT = import.meta.dir;
const DIST = join(ROOT, "dist");
const ASSETS = join(ROOT, "..", "ashell", "siboot", "assets");
const PORT = Number(process.env.PORT || 8788);
const HOST = "127.0.0.1";

const CSP_APP =
  "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; " +
  "img-src 'self' data: blob: https:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

const DEFAULT_OPTIONS = {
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

const now = Math.floor(Date.now() / 1000);

const state: Record<string, any> = {
  version: "1.9.2",
  boot: "preview-boot-0001",
  host: { name: "iSH", ish: true },
  device: {
    paired: true,
    name: "Test iPhone",
    model: "iPhone 17 Pro",
    ios: "27.2",
    udid: "00008150-001234567890002E",
    vpn: true,
    devmode: true,
    mobile: false,
  },
  this_ios: "27.2",
  self_pair: true,
  lockdown_works: true,
  account: { email: "me@example.com", team: "ABCDE12345", team_name: "Thinh Phoenix", free: true },
  choice: { build: "iloaderx", channel: "stable", version: null },
  builds: [
    { key: "iloaderx", name: "iLoader X", short: "iLoader X", channels: ["stable"] },
    { key: "sidestore", name: "SideStore", short: "SideStore", channels: ["stable", "nightly"] },
    { key: "livecontainer", name: "LiveContainer + SideStore", short: "LiveContainer", channels: ["stable", "nightly"] },
    { key: "madeira", name: "Madeira", short: "Madeira", channels: ["stable", "nightly"] },
    { key: "altstore", name: "AltStore", short: "AltStore", channels: ["stable"] },
    { key: "custom", name: "Custom .ipa", short: "Custom .ipa", channels: ["stable"] },
  ],
  options: { ...DEFAULT_OPTIONS },
  custom: null,
  versions: null,
  sources: [
    { url: "https://apps.sidestore.io", name: "SideStore" },
    { url: "https://apps.altstore.io", name: "AltStore" },
    { url: "https://github.com/LiveContainer/LiveContainer/releases/download/1.0/apps_ss_lc.json", name: "LiveContainer + SideStore" },
  ],
  apps: [
    {
      bundle_id: "com.SideStore.SideStore.T1",
      name: "SideStore",
      version: "0.6.4",
      app_id: "ABCDE12345.com.SideStore.SideStore.T1",
      expires: now + 2 * 86400 + 5 * 3600,
      refreshable: true,
      by_siboot: true,
      build: "sidestore",
      original_id: "com.SideStore.SideStore",
    },
    {
      bundle_id: "com.rileytestut.AltStore.T1",
      name: "AltStore",
      version: "2.3.4",
      app_id: "ABCDE12345.com.rileytestut.AltStore.T1",
      expires: now + 12 * 86400,
      refreshable: true,
      by_siboot: true,
      build: "altstore",
      original_id: "com.rileytestut.AltStore",
    },
    {
      bundle_id: "com.example.other",
      name: "Other App",
      version: "1.0",
      app_id: "ABCDE12345.com.example.other",
      expires: now + 5 * 86400,
      refreshable: false,
      by_siboot: false,
      build: "",
      original_id: "",
    },
  ],
  installed: [
    {
      bundle_id: "com.SideStore.SideStore.T1",
      original_id: "com.SideStore.SideStore",
      name: "SideStore",
      version: "0.6.4",
      build: "sidestore",
      channel: "",
      ipa: "",
      team: "ABCDE12345",
      cert_serial: "01AB",
      expires: now + 2 * 86400 + 5 * 3600,
      installed_at: now - 4 * 86400,
      jit_requests: [],
      jit_read: true,
      source_url: "",
      origin: "",
      store_key: "",
      options: { ...DEFAULT_OPTIONS },
      ext_ids: [],
    },
    {
      bundle_id: "com.rileytestut.AltStore.T1",
      original_id: "com.rileytestut.AltStore",
      name: "AltStore",
      version: "2.3.4",
      build: "altstore",
      channel: "",
      ipa: "",
      team: "ABCDE12345",
      cert_serial: "01AB",
      expires: now + 12 * 86400,
      installed_at: now - 4 * 86400,
      jit_requests: [],
      jit_read: true,
      source_url: "",
      origin: "",
      store_key: "",
      options: { ...DEFAULT_OPTIONS, increased_memory: false },
      ext_ids: [],
    },
  ],
  updates: [
    { bundle_id: "com.example.notes", name: "Notes+", from: "1.0", version: "1.2", channel: "", icon: "" },
    { bundle_id: "com.example.beta", name: "Beta App", from: "2.0", version: "2.1", channel: "nightly", icon: "" },
  ],
  tracks: {
    "com.SideStore.SideStore.T1": ["", "nightly"],
    "com.rileytestut.AltStore.T1": [""],
  },
  self_update: "1.10.0",
  anisette: "",
  anisette_servers: [
    { name: "siboot’s server", url: "https://ani.sidestore.io", library: "pool" },
    { name: "SideStore", url: "https://ani.farx.dev", library: "windows" },
  ],
  anisette_added: [],
  downloads: [
    { file: "SideStore-0.6.4.ipa", name: "SideStore", channel: "stable", version: "0.6.4", size: 12345678 },
  ],
  targets: [
    { bundle_id: "com.SideStore.SideStore", name: "SideStore", target: "SideStore" },
    { bundle_id: "com.kdt.livecontainer", name: "LiveContainer + SideStore", target: "LiveContainer + SideStore" },
  ],
  certs: [
    { name: "Apple Development: Thinh (ABCDE12345)", serial: "0123456789ABCDEF01AB", expires: now + 300 * 86400, current: true },
    { name: "Apple Development: Old (ABCDE12345)", serial: "0123456789ABCDEF02CD", expires: now - 86400, current: false },
  ],
  certs_xcode: 2,
  profiles: [
    { uuid: "p1", name: "SideStore", app_id: "ABCDE12345.com.SideStore.SideStore.T1", apps: ["SideStore"], state: "in use", expires: now + 2 * 86400, removable: false },
    { uuid: "p2", name: "Old", app_id: "ABCDE12345.com.example.old", apps: [], state: "expired", expires: now - 2 * 86400, removable: true },
  ],
  jit_apps: [
    { bundle_id: "com.example.emu", name: "Emulator", jit_auto: "universal" },
    { bundle_id: "com.example.game", name: "Game", jit_auto: "legacy" },
  ],
  jit_txm: true,
  lc_apps: [{ bundle_id: "com.example.lcapp", name: "LC App" }],
  devices: {
    target: "",
    this: {
      udid: "00008150-001234567890002E",
      name: "Test iPhone",
      model: "iPhone 17 Pro",
      paired: true,
      apps: [{ bundle_id: "com.SideStore.SideStore.T1", name: "SideStore", expires: now + 2 * 86400, days: 2 }],
    },
    others: [
      {
        udid: "00008150-00000000000000AA",
        name: "Test iPad",
        model: "iPad Pro",
        ios: "27.2",
        ip: "192.168.1.42",
        how: "network",
        ip_at: now - 120,
        paired: true,
        paired_at: now - 3 * 86400,
        seen: now - 60,
        apps: [{ bundle_id: "com.rileytestut.AltStore.T1", name: "AltStore", expires: now + 12 * 86400, days: 11 }],
      },
    ],
  },
  discovered: [
    { identifier: "svc1", ip: "192.168.1.50", port: 62078, udid: "", name: "", this: false },
  ],
  enterprise: [],
  app_ids: null,
  app_ids_info: null,
  settings: { quick_refresh: true },
  enterprise: null,
  running: false,
  run: { running: false },
  task: null,
  question: null,
  pairing: null,
  loopback: {
    wireguard_store: "https://apps.apple.com/app/id1441195209",
    conf: "Loopback.conf",
    text: "[Interface]\nPrivateKey = preview\n",
    server: "answering",
  },
  catalog: [
    {
      key: "com.example.notes",
      bundle_id: "com.example.notes",
      name: "Notes+",
      developer: "Example Developer",
      subtitle: "A sample app from a source",
      description:
        "A sample source app, to show Tools › Sources: its versions, Get, and To LiveContainer.",
      icon: "",
      tint: "",
      category: "productivity",
      screenshots: [],
      versions: [
        {
          source: "Example Source",
          source_url: "https://example.invalid/source.json",
          channel: "",
          version: "1.2",
          date: "2026-12-01",
          url: "https://example.invalid/notes-1.2.ipa",
          size: 2345678,
          sha256: "",
          min_os: "16.0",
          notes: "",
          warning: "",
        },
        {
          source: "Example Source",
          source_url: "https://example.invalid/source.json",
          channel: "nightly",
          version: "1.3-beta",
          date: "2026-12-20",
          url: "https://example.invalid/notes-1.3.ipa",
          size: 2456789,
          sha256: "",
          min_os: "17.0",
          notes: "",
          warning: "A beta track (nightly): pre-release builds may be unstable.",
        },
      ],
    },
  ],
  catalog_rev: 1,
};

const initialState = JSON.parse(JSON.stringify(state));

const LOG = [
  "06:12:44.771Z device: Wi-Fi at start: unknown",
  "06:12:44.775Z siboot 1.9.2 starting on port 50854 in iSH",
  "06:12:47.671Z keepalive: iSH's location is on: siboot keeps running in the background",
  "06:12:47.900Z WireGuard: answering at 127.0.0.1:51820",
  "06:12:49.200Z ios: this iPhone runs iOS 27.2 (as Safari says)",
  "",
].join("\n");

function buildOf(key: string) {
  return state.builds.find((b: any) => b.key === key) ?? state.builds[0];
}

function page(platform: "ish" | "ashell"): Response {
  const html = `<!doctype html>
<html lang="en" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#000000">
<meta name="siboot-platform" content="${platform}">
<link rel="icon" href="assets/SibootLogo.png?v=2">
<link rel="apple-touch-icon" href="assets/SibootLogo.png?v=2">
<title>siboot</title>
<link rel="stylesheet" href="assets/app.css">
<script type="module" src="assets/app.js"></script>
</head>
<body><div id="root"></div></body>
</html>`;
  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Content-Security-Policy": CSP_APP },
  });
}

async function handleAction(body: Record<string, any>): Promise<Record<string, any>> {
  const action = body.action;
  if (action === "answer") {
    const q = state.question;
    if (q && q.id === body.id) {
      state.question = null;
      if (q.kind === "pairing" && body.value) state.pairing = { code: "482913" };
    }
    return { ok: true };
  }
  if (action === "cancel_task") {
    state.pairing = null;
    return { ok: true };
  }
  if (action === "check" || action === "save_wireguard" || action === "save_file" || action === "open_url" || action === "copy") {
    return { ok: true, on: true, message: action === "save_wireguard" ? "Saved Loopback.conf in Files." : "" };
  }
  if (action === "choose") {
    const build = buildOf(String(body.build ?? "iloaderx"));
    state.choice = {
      build: build.key,
      channel: (build.channels ?? ["stable"]).includes(body.channel) ? body.channel : "stable",
      version: null,
    };
    state.versions = null;
    return { ok: true };
  }
  if (action === "load_versions") {
    const key = `${state.choice.build}|${state.choice.channel}`;
    state.versions = {
      key,
      list: [
        { version: "0.6.4", url: "https://example.invalid/app-0.6.4.ipa", date: "2026-11-20" },
        { version: "0.6.3", url: "https://example.invalid/app-0.6.3.ipa", date: "2026-10-08" },
        { version: "0.6.2", url: "https://example.invalid/app-0.6.2.ipa", date: "2026-09-01" },
      ],
    };
    return { ok: true };
  }
  if (action === "version") {
    if (body.index == null) {
      state.choice.version = null;
    } else {
      const list = state.versions?.list ?? [];
      state.choice.version = list[body.index] ?? null;
    }
    return { ok: true };
  }
  if (action === "install_options") {
    Object.assign(state.options, body.options ?? {});
    return { ok: true };
  }
  if (action === "icon_upload") {
    return { ok: true, name: "preview-icon.png" };
  }
  if (action === "custom_link") {
    const url = String(body.url ?? "");
    if (!/^https?:\/\//.test(url)) return { ok: false, message: "Paste an http(s) link to an IPA." };
    const file = url.split("/").pop()?.split("?")[0] || "Linked.ipa";
    state.custom = {
      name: file.endsWith(".ipa") ? file : `${file || "Linked"}.ipa`,
      version: "1.0",
      bundle_id: "com.example.linked",
      size: 2_400_000,
      recognized: null,
    };
    return { ok: true, custom: state.custom };
  }
  if (action === "install") {
    const b = buildOf(state.choice.build);
    const custom = state.custom;
    if (b.key === "custom" && !custom) return { ok: false, message: "Choose an IPA first." };
    const name = b.key === "custom" ? custom.name : b.short;
    state.run = {
      running: false,
      done: { title: `Installed ${name}` },
      build: b.key,
      name,
      progress: 100,
      steps: [
        { key: "connect", title: "Connect", state: "done" },
        { key: "pair", title: "Get pairing file", state: "done" },
        { key: "signin", title: "Sign in to Apple ID", state: "done" },
        { key: "sign", title: "Sign the app", state: "done" },
        { key: "install", title: "Install", state: "done" },
      ],
    };
    return { ok: true };
  }
  if (action === "cancel") {
    state.pairing = null;
    state.run = { running: false, error: "Install cancelled." };
    return { ok: true };
  }
  if (action === "app_ids") {
    state.app_ids = [
      {
        id: "APPID-1",
        identifier: "ABCDE12345.com.SideStore.SideStore.T1",
        name: "SideStore",
        expires: now + 2 * 86400 + 5 * 3600,
        app: "SideStore",
        title: "SideStore",
        note: "",
      },
      {
        id: "APPID-2",
        identifier: "ABCDE12345.com.SideStore.SideStore.T1.Widget",
        name: "SideStore Widget",
        expires: now + 2 * 86400 + 5 * 3600,
        app: "SideStore",
        title: "SideStore",
        note: "extension",
      },
      {
        id: "APPID-3",
        identifier: "ABCDE12345.com.example.parked",
        name: "Parked App",
        expires: now + 8 * 86400,
        app: "",
        title: "Parked App",
        note: "under Parked App",
      },
    ];
    state.app_ids_info = { free: true, max: 10, left: 8 };
    return { ok: true };
  }
  if (action === "settings") {
    Object.assign(state.settings, body.settings ?? {});
    return { ok: true };
  }
  if (action === "app_options") {
    const k = state.installed.find((e: any) => e.bundle_id === body.bundle_id);
    if (k) {
      if (typeof body.increased_memory === "boolean") k.options.increased_memory = body.increased_memory;
      if (typeof body.icon === "string") k.options.icon = body.icon;
    }
    return { ok: true };
  }
  if (action === "set_channel") {
    const k = state.installed.find((e: any) => e.bundle_id === body.bundle_id);
    if (k) k.channel = String(body.channel ?? "");
    return { ok: true };
  }
  if (action === "dismiss") {
    state.task = null;
    return { ok: true };
  }
  if (action === "apps") {
    return { ok: true };
  }
  if (action === "refresh") {
    const only = typeof body.bundle_id === "string" ? body.bundle_id : null;
    state.task = {
      running: true,
      tool: "apps",
      title: "Refreshing",
      status: only ? "Renewing its profile" : "Renewing profiles",
      progress: 10,
    };
    setTimeout(() => {
      if (!state.task || !state.task.running) return;
      const targets = state.apps.filter((a: any) => a.by_siboot && (!only || a.bundle_id === only));
      for (const a of targets) a.expires = Math.floor(Date.now() / 1000) + 7 * 86400;
      state.task = {
        running: false,
        tool: "apps",
        title: "Refreshing",
        result: only ? "Refreshed. It lasts 7 days." : `Refreshed ${targets.length} apps. They last 7 days.`,
      };
    }, 1400);
    return { ok: true };
  }
  if (action === "sign_again") {
    const name = String(body.name || "the app");
    state.task = { running: true, tool: "apps", title: `Signing ${name} again`, status: "Signing", progress: 25 };
    setTimeout(() => {
      if (state.task && state.task.running) {
        state.task = { running: false, tool: "apps", title: "Signing", result: `Signed ${name} again.` };
      }
    }, 1200);
    return { ok: true };
  }
  if (action === "check_updates") {
    state.task = { running: true, tool: "apps", title: "Checking for updates", progress: null };
    setTimeout(() => {
      if (state.task && state.task.running) {
        state.task = {
          running: false,
          tool: "apps",
          title: "Checking for updates",
          result: `Found ${state.updates.length} updates.`,
        };
      }
    }, 1000);
    return { ok: true };
  }
  if (action === "update_app") {
    const name = String(body.name || "the app");
    state.task = { running: true, tool: "apps", title: `Updating ${name}`, status: "Downloading and signing", progress: 30 };
    setTimeout(() => {
      if (!state.task || !state.task.running) return;
      state.updates = state.updates.filter((u: any) => u.bundle_id !== body.bundle_id);
      state.task = { running: false, tool: "apps", title: `Updating ${name}`, result: `${name} updated.` };
    }, 1400);
    return { ok: true };
  }
  if (action === "update_all") {
    state.task = { running: true, tool: "apps", title: "Updating", status: "Downloading and signing", progress: 30 };
    setTimeout(() => {
      if (!state.task || !state.task.running) return;
      state.updates = [];
      state.task = { running: false, tool: "apps", title: "Updating", result: "Updated every app." };
    }, 1600);
    return { ok: true };
  }
  if (action === "update") {
    state.task = { running: true, tool: "apps", title: "Updating siboot", progress: 40 };
    setTimeout(() => {
      if (!state.task || !state.task.running) return;
      state.self_update = null;
      state.task = { running: false, tool: "apps", title: "Updating siboot", result: "siboot updated." };
    }, 1200);
    return { ok: true };
  }
  if (action === "lc_certificate") {
    state.task = { running: true, tool: "apps", title: "Giving LiveContainer the certificate", progress: null };
    setTimeout(() => {
      if (state.task && state.task.running) {
        state.task = {
          running: false,
          tool: "apps",
          title: "Giving LiveContainer the certificate",
          result: "Gave LiveContainer the certificate.",
        };
      }
    }, 1000);
    return { ok: true };
  }
  if (action === "check_self_update") {
    return { ok: true };
  }
  if (action === "export_pairing") {
    return { ok: true, file: { name: "pairingFile.plist", type: "application/octet-stream", data: "UEsDBAo=" } };
  }
  if (action === "export_cert") {
    return { ok: true, file: { name: "certificate.p12", type: "application/x-pkcs12", data: "UEsDBAo=" } };
  }
  if (action === "cache_size") {
    return { ok: true, cache: 1234567, ipas: 2345678 };
  }
  if (action === "switch_files") {
    return { ok: true, files: [] };
  }
  if (action === "log" || action === "checks") {
    return { ok: true, message: action === "checks" ? "checks: preview\nnetwork: ok\ntunnel: on" : "siboot preview log\n" };
  }
  if (action === "report") {
    return {
      ok: true,
      opened: false,
      url: "https://github.com/thinhphoenix/siboot/issues/new",
      whole: "siboot report preview",
      cut: true,
      copied: true,
      message: "Open GitHub to check your report and submit it.",
    };
  }
  if (action === "anisette" || action === "anisette_add") {
    const url = String(body.url || "");
    state.anisette = url;
    if (action === "anisette_add" && url && !state.anisette_added.includes(url)) {
      state.anisette_added.push(url);
    }
    return { ok: true, message: action === "anisette_add" ? "Added the server." : "Using the server." };
  }
  if (action === "anisette_remove") {
    state.anisette_added = state.anisette_added.filter((u: string) => u !== body.url);
    if (state.anisette === body.url) state.anisette = "";
    return { ok: true };
  }
  if (action === "add_source") {
    const url = String(body.url || "");
    if (url && !state.sources.some((x: any) => x.url === url)) {
      state.sources.push({ url, name: url.replace(/^https?:\/\//, "").split("/")[0] });
    }
    return { ok: true };
  }
  if (action === "remove_source") {
    state.sources = state.sources.filter((x: any) => x.url !== body.url);
    return { ok: true };
  }
  if (action === "sources_refresh") {
    return { ok: true };
  }
  if (action === "delete_download") {
    state.downloads = state.downloads.filter((d: any) => d.file !== body.file);
    return { ok: true };
  }
  if (action === "delete_app") {
    state.apps = state.apps.filter((a: any) => a.bundle_id !== body.bundle_id);
    state.installed = state.installed.filter((a: any) => a.bundle_id !== body.bundle_id);
    return { ok: true };
  }
  if (action === "revoke") {
    state.certs = state.certs.filter((c: any) => c.serial !== body.serial);
    return { ok: true };
  }
  if (action === "forget_team") {
    state.account.team = "";
    state.account.team_name = "";
    return { ok: true };
  }
  if (action === "sign_out") {
    state.account = { email: "", team: "", team_name: "", free: null };
    return { ok: true };
  }
  if (action === "forget_pairing") {
    state.device.paired = false;
    return { ok: true };
  }
  if (action === "select_device") {
    state.devices.target = String(body.udid || "");
    return { ok: true };
  }
  if (action === "pair_again" || action === "pair_other" || action === "find_devices" || action === "device_ip") {
    return { ok: true };
  }
  if (action === "reset" || action === "quit") {
    return { ok: true };
  }
  if (action === "remove_profiles") {
    state.profiles = state.profiles.filter((p: any) => !(body.uuids || []).includes(p.uuid));
    return { ok: true };
  }
  if (action === "capabilities" || action === "jit" || action === "lc_install" || action === "lc_install_local" || action === "source_get") {
    return { ok: true };
  }
  return { ok: true, message: "Preview only — this action is not simulated." };
}

/** Preview-only demo states: open /demo/<name> to put the mock in that situation. */
function applyDemo(kind: string): void {
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, JSON.parse(JSON.stringify(initialState)));
  const base = kind.replace(/-ashell$/, "");
  const q = (extra: Record<string, any>) => {
    state.question = {
      id: 9000 + Math.floor(Math.random() * 1000),
      kind: "",
      title: "",
      message: "",
      options: [],
      steps: [],
      notes: [],
      button: "",
      email: "",
      import: false,
      loopback: false,
      ...extra,
    };
  };
  if (base === "signin") {
    q({ kind: "signin", title: "Sign in with your Apple ID", message: "Your password goes only to Apple and isn’t kept.", email: "me@example.com" });
  } else if (base === "code") {
    q({ kind: "code", title: "Verification code", message: "Enter the code sent to your devices.", options: ["sms\tSend a code to +84 ••••", "resend\tResend"] });
  } else if (base === "choice") {
    q({ kind: "choice", title: "Which team signs?", message: "Free teams’ apps last 7 days, paid teams’ a year.", options: ["Free · Thinh Phoenix (ABCDE12345)", "Paid · Example Corp (XYZ9876543)"] });
  } else if (base === "pairq") {
    q({ kind: "pairing", title: "Pair this iPhone", message: "iOS 27 can pair with itself.", button: "Start pairing", import: true, steps: ["Open Settings › Privacy & Security › Developer Mode.", "Tap Pair with siboot."], notes: ["Wi-Fi on."] });
  } else if (base === "paircode") {
    state.pairing = { code: "482913" };
  } else if (base === "pairwait") {
    state.pairing = { stopped: 0 };
    state.run = { running: true, name: "SideStore", build: "sidestore", status: "Waiting for Settings", progress: 10, steps: [] };
  } else if (base === "loopback") {
    q({ kind: "guide", title: "Turn on Loopback", message: "siboot reaches this iPhone through a VPN that hands its connections back to it.", button: "Continue", loopback: true, steps: ["Get WireGuard from the App Store.", "Save Loopback.conf and create it in WireGuard.", "Turn on Loopback, then come back here."], notes: ["Keep Loopback connected while siboot works."] });
  } else if (base === "rundone") {
    state.run = { running: true, name: "SideStore", build: "sidestore", status: "Installing", progress: 80, steps: [] };
    setTimeout(() => {
      if (state.run?.running) {
        state.run = {
          running: false,
          name: "SideStore",
          build: "sidestore",
          done: { title: "SideStore is installed", notes: ["Refresh it in My Apps."], trust: true, open: "sidestore://", lc_certificate: null, device: null },
        };
      }
    }, 1600);
  } else if (base === "runerror") {
    state.run = { running: true, name: "SideStore", build: "sidestore", status: "Installing", progress: 40, steps: [] };
    setTimeout(() => {
      if (state.run?.running) {
        state.run = {
          running: false,
          name: "SideStore",
          build: "sidestore",
          error: "The route to this iPhone failed.",
          guide: { title: "Turn on Loopback", action: ["Set up Loopback", "loopback"], steps: ["Get WireGuard from the App Store.", "Turn on Loopback in WireGuard."] },
        };
      }
    }, 1600);
  } else if (base === "mobile") {
    q({ kind: "mobile", stage: "offer", title: "Try Mobile Data Mode?", message: "siboot can reach this iPhone over mobile data without Wi-Fi.", wifi: true, tip: "This iPhone is on Wi-Fi.", button: "Use Mobile Data Mode", notes: ["Beta feature."] });
  }
}

const server = Bun.serve({
  hostname: HOST,
  port: PORT,
  async fetch(req) {
    const url = new URL(req.url);
    const path = url.pathname;

    if (path === "/" || path === "/ish" || path === "/ish/") {
      const demo = url.searchParams.get("demo");
      if (demo) applyDemo(demo);
      return page("ish");
    }
    if (path === "/ashell" || path === "/ashell/") {
      const demo = url.searchParams.get("demo");
      if (demo) applyDemo(demo);
      return page("ashell");
    }

    // Open /demo/<name> (or /demo/<name>-ashell): redirect to the page with
    // ?demo= so relative asset paths still resolve from the root.
    if (path.startsWith("/demo/")) {
      const kind = path.slice("/demo/".length);
      const platform = kind.endsWith("-ashell") ? "ashell" : "ish";
      const base = platform === "ashell" ? "/ashell" : "/";
      return new Response(null, {
        status: 302,
        headers: { Location: `${base}?demo=${encodeURIComponent(kind)}` },
      });
    }

    if (path === "/assets/app.js") {
      return new Response(await Bun.file(join(DIST, "app.js")).arrayBuffer(), {
        headers: { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-store", "Content-Security-Policy": CSP_APP },
      });
    }
    if (path === "/assets/app.css") {
      return new Response(await Bun.file(join(DIST, "app.css")).arrayBuffer(), {
        headers: { "Content-Type": "text/css; charset=utf-8", "Cache-Control": "no-store", "Content-Security-Policy": CSP_APP },
      });
    }
    if (/^\/assets\/[A-Za-z0-9_-]+\.png$/.test(path)) {
      const name = path.substring(path.lastIndexOf("/") + 1);
      const file = Bun.file(join(ASSETS, name));
      if (await file.exists()) {
        return new Response(await file.arrayBuffer(), {
          headers: { "Content-Type": "image/png", "Cache-Control": "private, max-age=86400" },
        });
      }
    }

    if (path === "/api/state") return Response.json(state, { headers: { "Cache-Control": "no-store" } });
    if (path === "/api/log") return new Response(LOG, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
    if (path === "/api/icon") {
      return new Response(await Bun.file(join(ASSETS, "AppLogo.png")).arrayBuffer(), {
        headers: { "Content-Type": "image/png", "Cache-Control": "no-store" },
      });
    }
    if (path === "/api/use") return new Response(null, { status: 204 });

    if (req.method === "POST" && path === "/api/action") {
      const body = await req.json().catch(() => ({}));
      return Response.json(await handleAction(body as Record<string, any>));
    }
    if (req.method === "POST" && path === "/api/upload") {
      const buf = await req.arrayBuffer();
      state.custom = {
        name: "Uploaded.ipa",
        version: "1.0",
        bundle_id: "com.example.uploaded",
        size: buf.byteLength,
        recognized: null,
      };
      return Response.json({ ok: true, custom: state.custom });
    }

    return new Response("Not found", { status: 404 });
  },
});

console.log(`siboot UI preview (mock state)`);
console.log(`  iSH / Safari look : http://${HOST}:${server.port}/`);
console.log(`  a-Shell look      : http://${HOST}:${server.port}/ashell`);
