import { useEffect, useState } from "react";
import { IS_ISH } from "./platform";
import type { SibootState } from "./api";

/**
 * Picture in Picture for a-Shell (wrapped from the legacy page).
 *
 * iOS stops a-Shell when it isn't in front unless it plays something. Two
 * things wait behind another app: pairing (Settings) and SideStore's
 * certificate (SideStore, then Safari). Their tap starts a Picture in
 * Picture of this canvas: it keeps a-Shell running and shows how it goes,
 * the pairing code above all (a-Shell posts no notifications). a-Shell's
 * browser plays video only full screen on an iPhone (no
 * allowsInlineMediaPlayback), so Picture in Picture is asked for on the
 * paused video first, then it plays, inside it: both only in the tap, never
 * a play() outside one (BariStore, device-proven).
 *
 * The canvas and video live outside React so a render can never break them.
 */

export type PipKind = "pair" | "lc" | "certs";

type Line = [text: string, px: number, colour: string, weight: number];

const PIP_FONT = '-apple-system, "SF Pro Display", system-ui, sans-serif';
const PIP_GOOD = "#30d158";
const PIP_BAD = "#ff453a";
const PIP_SOFT = "rgba(235, 235, 245, 0.72)";
const PIP_TEXT = "#ffffff";

let S: SibootState | null = null;
let pipWantedKind: PipKind | "" = "";
let pipSince = 0;
let pipWentHidden = false;
let pipShown = false;
let pipSeen = false;
let pipTick = 0;
let initialized = false;
let revision = 0;
const subs = new Set<() => void>();

let pipCv: HTMLCanvasElement | null = null;
let pipCtx: CanvasRenderingContext2D | null = null;
let pipVid: HTMLVideoElement | null = null;
let pipLogo: HTMLImageElement | null = null;

function emit(): void {
  revision += 1;
  for (const fn of subs) fn();
}

function obj(v: unknown): Record<string, any> {
  return v && typeof v === "object" ? (v as Record<string, any>) : {};
}

const busy = (): boolean =>
  !!(S && ((S.run && S.run.running) || (S.task && (S.task as Record<string, any>).running)));

const appName = (): string => (S && S.app_name) || "a-Shell";

/** Re-renders a component when Picture in Picture opens, closes or its offer changes. */
export function usePipRevision(): number {
  const [, setRev] = useState(revision);
  useEffect(() => {
    const update = () => setRev(revision);
    subs.add(update);
    return () => {
      subs.delete(update);
    };
  }, []);
  return revision;
}

function ensurePip(): void {
  if (initialized || IS_ISH || typeof document === "undefined") return;
  initialized = true;

  const wrap = document.createElement("div");
  wrap.id = "pipwrap";
  wrap.setAttribute("aria-hidden", "true");
  const cv = document.createElement("canvas");
  cv.id = "pipcv";
  cv.width = 640;
  cv.height = 352;
  const vid = document.createElement("video");
  vid.id = "pipvid";
  vid.muted = true;
  vid.playsInline = true;
  vid.setAttribute("playsinline", "");
  vid.setAttribute("webkit-playsinline", "");
  vid.setAttribute("autopictureinpicture", "");
  wrap.append(cv, vid);
  document.body.append(wrap);

  pipCv = cv;
  pipCtx = cv.getContext("2d");
  pipVid = vid;
  try {
    (vid as any).srcObject = (cv as any).captureStream(8);
  } catch {
    /* no captureStream */
  }
  pipLogo = new Image();
  pipLogo.src = "assets/SibootLogo.png?v=2";

  vid.addEventListener("enterpictureinpicture", () => {
    pipShown = true;
    pipSeen = true;
    emit();
  });
  vid.addEventListener("leavepictureinpicture", () => {
    pipShown = false;
    emit();
  });
  vid.addEventListener("webkitpresentationmodechanged", () => {
    const mode = (vid as any).webkitPresentationMode as string | undefined;
    pipShown = mode === "picture-in-picture";
    if (pipShown) pipSeen = true;
    if (mode === "fullscreen") {
      if (pipWantedKind) toPip();
      else (vid as any).webkitSetPresentationMode?.("inline");
    }
    emit();
  });
  vid.addEventListener("pause", () => window.setTimeout(keepPlaying, 50));

  window.setInterval(() => {
    if (pipWantedKind || ++pipTick % 4 === 0) pipDraw();
  }, 250);
  window.setInterval(keepPlaying, 1000);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (pipWantedKind) pipWentHidden = true;
      keepPlaying();
      window.setTimeout(keepPlaying, 500);
    } else {
      pipFollow();
    }
  });
}

/** What the Picture in Picture shows: lines [text, px, colour, weight]. */
function pipFace(): Line[] {
  const L = (text: string, px: number, colour = PIP_TEXT, weight = 700): Line => [
    text,
    px,
    colour,
    weight,
  ];
  const run = obj(S?.run);
  const task = obj(S?.task);
  const status = S ? (run.running ? run.status : task.status) || "" : "";
  if (pipWantedKind === "pair") {
    const pairing = obj(S?.pairing);
    const code = typeof pairing.code === "string" ? pairing.code : "";
    if (code) {
      return [L("Pairing code", 28, PIP_SOFT, 600), L(`${code.slice(0, 3)} ${code.slice(3)}`, 112)];
    }
    if (String(status).startsWith("Wrong code")) {
      return [L("Wrong code", 60, PIP_BAD), L("Tap Pair with siboot again.", 26, PIP_TEXT, 500)];
    }
    if (S && !S.pairing) {
      return obj(S.device).paired
        ? [L("✓ Paired", 76, PIP_GOOD), L(`Go back to ${appName()}.`, 26, PIP_SOFT, 500)]
        : [L("Not paired", 56, PIP_BAD), L("See siboot for why.", 26, PIP_SOFT, 500)];
    }
    return [
      L("Settings › Privacy & Security", 28, PIP_TEXT, 600),
      L("› Developer Mode", 28, PIP_TEXT, 600),
      L("Tap Pair with siboot", 34),
    ];
  }
  if (pipWantedKind === "lc") {
    const t = task.tool === "lc" ? task : null;
    if (t && !t.running) {
      return t.error
        ? [L("Not sent", 60, PIP_BAD), L(`Go back to ${appName()}.`, 26, PIP_SOFT, 500)]
        : [L("✓ Sent", 76, PIP_GOOD), L("LiveContainer installs it.", 26, PIP_SOFT, 500)];
    }
    return [
      L("To LiveContainer", 44),
      L(t && t.progress != null ? `${t.progress}%` : "Waiting for it to ask", 30, PIP_SOFT, 500),
    ];
  }
  if (pipWantedKind === "certs") {
    if (task.tool === "certs") {
      return [L("SideStore answered", 44), L(`Go back to ${appName()}.`, 26, PIP_SOFT, 500)];
    }
    return [L("Waiting for SideStore", 44), L("Export its certificate there.", 26, PIP_SOFT, 500)];
  }
  return [L("siboot", 44)];
}

/** Splits `text` into lines no wider than `width` in the context's font (at most `max`). */
function pipWrap(text: string, width: number, max: number): string[] {
  const out: string[] = [];
  if (!pipCtx) return out;
  let line = "";
  for (const word of String(text).split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (pipCtx.measureText(next).width <= width || !line) line = next;
    else {
      out.push(line);
      line = word;
    }
  }
  if (line) out.push(line);
  if (out.length > max) {
    out.length = max;
    out[max - 1] += " …";
  }
  return out;
}

/** siboot's look: its dark navy, its logo and name at the top left, the system font. */
function pipDraw(): void {
  if (!pipCtx || !pipCv) return;
  const lines = pipFace();
  const c = pipCtx;
  const W = pipCv.width;
  const H = pipCv.height;
  const bg = c.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#141a26");
  bg.addColorStop(1, "#05060c");
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);
  const glow = c.createRadialGradient(W * 0.2, 0, 0, W * 0.2, 0, W * 0.9);
  glow.addColorStop(0, "rgba(10, 132, 255, 0.22)");
  glow.addColorStop(1, "rgba(10, 132, 255, 0)");
  c.fillStyle = glow;
  c.fillRect(0, 0, W, H);
  if (pipLogo && pipLogo.complete && pipLogo.naturalWidth) c.drawImage(pipLogo, 24, 20, 44, 44);
  c.fillStyle = PIP_TEXT;
  c.textAlign = "left";
  c.textBaseline = "middle";
  c.font = `700 28px ${PIP_FONT}`;
  c.fillText("siboot", 78, 43);
  c.textAlign = "center";
  const rows: [string, number, string, string][] = [];
  for (const [text, px, colour, weight] of lines) {
    const font = `${weight} ${px}px ${PIP_FONT}`;
    c.font = font;
    for (const r of pipWrap(text, W - 64, px > 60 ? 1 : 2)) rows.push([r, px, colour, font]);
  }
  const top = 76;
  let y = top + (H - top - 20 - rows.reduce((sum, [, px]) => sum + px * 1.25, 0)) / 2;
  for (const [r, px, colour, font] of rows) {
    c.font = font;
    c.fillStyle = colour;
    c.fillText(r, W / 2, y + px * 0.62);
    y += px * 1.25;
  }
  // A new frame each time: some WebKit builds only refresh a capture stream when the canvas changes.
  c.fillStyle = (Date.now() / 500) % 2 < 1 ? "#05060c" : "#05060d";
  c.fillRect(W - 1, H - 1, 1, 1);
}

function toPip(): void {
  try {
    const v = pipVid as any;
    if (v && v.webkitSupportsPresentationMode && v.webkitSupportsPresentationMode("picture-in-picture")) {
      v.webkitSetPresentationMode("picture-in-picture");
    } else if (v && v.requestPictureInPicture) {
      v.requestPictureInPicture().catch(() => undefined);
    }
  } catch {
    /* no Picture in Picture here */
  }
}

export function inPip(): boolean {
  if (!pipVid) return false;
  const v = pipVid as any;
  return (
    pipShown ||
    v.webkitPresentationMode === "picture-in-picture" ||
    document.pictureInPictureElement === pipVid
  );
}

/** Called straight from a tap: kind "pair", "certs" or "lc". */
export function startPip(kind: PipKind): void {
  if (IS_ISH) return;
  ensurePip();
  pipWantedKind = kind;
  pipSince = Date.now();
  pipWentHidden = false;
  pipSeen = false;
  pipDraw();
  toPip();
  pipVid?.play().catch(() => undefined);
  emit();
}

export function stopPip(): void {
  if (IS_ISH || !pipWantedKind) return;
  pipWantedKind = "";
  pipVid?.pause();
  try {
    const v = pipVid as any;
    if (inPip()) {
      if (v && v.webkitPresentationMode === "picture-in-picture") v.webkitSetPresentationMode("inline");
      else if ((document as any).exitPictureInPicture) (document as any).exitPictureInPicture().catch(() => undefined);
    }
  } catch {
    /* gone already */
  }
  emit();
}

export function pipWanted(): boolean {
  return !!pipWantedKind;
}

export function pipKind(): PipKind | "" {
  return pipWantedKind;
}

/** Its button, in the popup that waits, once it had time to open (or after it closed). */
export function offerPip(): boolean {
  return !!pipWantedKind && !inPip() && (pipSeen || Date.now() - pipSince > 4000);
}

function keepPlaying(): void {
  if (pipWantedKind && inPip() && pipVid && pipVid.paused) pipVid.play().catch(() => undefined);
}

/**
 * The Picture in Picture ends once its wait is over and the user is back in
 * a-Shell: until then it keeps a-Shell running (iOS closes it itself when
 * a-Shell comes back to the front).
 */
export function pipFollow(): void {
  if (IS_ISH || !pipWantedKind || !S || document.hidden || Date.now() - pipSince < 3000) return;
  const s = S;
  const waiting =
    pipWantedKind === "pair"
      ? !!s.pairing || !!(s.question && obj(s.question).kind === "pairing")
      : pipWantedKind === "lc"
        ? !!(s.task && obj(s.task).tool === "lc" && obj(s.task).running)
        : !pipWentHidden;
  if (!waiting && (pipWentHidden || !busy())) stopPip();
}

export function setPipState(next: SibootState | null): void {
  S = next;
  if (IS_ISH || !next) return;
  ensurePip();
  pipDraw();
}
