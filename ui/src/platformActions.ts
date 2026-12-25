import { act, type ActionResult } from "./api";
import { showToast } from "./actions";
import { IS_ISH } from "./platform";
import { showLocalPopup } from "./overlayStore";

/**
 * What a platform lets the page do differently (wrapped from the legacy
 * iSH Safari and a-Shell pages):
 * - iSH/Safari: share sheet, clipboard, <a download>, window.open.
 * - a-Shell: open_url, save_file and copy through siboot's server.
 */

export interface FileData {
  name: string;
  type?: string;
  /** Base64, without the data: prefix. */
  data: string;
}

export function base64Bytes(data: string): Uint8Array<ArrayBuffer> {
  const bin = atob(data);
  const bytes = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

export function textToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

/** The share sheet when the browser has one; a-Shell's has none, so siboot saves the file in the Files app. */
export async function saveFile(f: FileData): Promise<void> {
  try {
    const file = new File([base64Bytes(f.data)], f.name, {
      type: f.type || "application/octet-stream",
    });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file] });
      return;
    }
  } catch (e) {
    if (e && (e as DOMException).name === "AbortError") return;
  }

  if (!IS_ISH) {
    const j = await act("save_file", { name: f.name, data: f.data }).catch(
      () => ({ ok: false } as ActionResult),
    );
    if (j.ok) showToast(j.message ? String(j.message) : "Saved.");
    else showToast(j.message ? String(j.message) : "Couldn’t save the file.", true);
    return;
  }

  const url = URL.createObjectURL(
    new Blob([base64Bytes(f.data)], { type: f.type || "application/octet-stream" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = f.name;
  document.body.append(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}

/** Opens an http(s) link: a new tab in Safari, or through siboot on a-Shell. */
export async function openLink(url: string): Promise<void> {
  if (IS_ISH) {
    window.open(url, "_blank", "noopener,noreferrer");
    return;
  }
  const j = await act("open_url", { url }).catch((e) => ({
    ok: false,
    message: e instanceof Error ? e.message : String(e),
  }));
  if (j.ok === false) {
    showToast(
      j.message
        ? String(j.message)
        : "It didn’t open. Is the app installed, and trusted in Settings › General › VPN & Device Management?",
      true,
    );
  }
}

/** Opens an app's own URL scheme (sidestore://, livecontainer://…): straight from Safari, through siboot on a-Shell. */
export async function openAppLink(url: string): Promise<void> {
  if (IS_ISH) {
    window.location.href = url;
    return;
  }
  const j = await act("open_url", { url }).catch((e) => ({
    ok: false,
    message: e instanceof Error ? e.message : String(e),
  }));
  if (j.ok === false) {
    showToast(
      j.message
        ? String(j.message)
        : "It didn’t open. Is the app installed, and trusted in Settings › General › VPN & Device Management?",
      true,
    );
  }
}

/** Copies through the browser's clipboard; iSH tries Safari's selected-field copy first, a-Shell pbcopy first. */
export async function copyText(text: string): Promise<void> {
  if (IS_ISH) {
    const field = document.createElement("textarea");
    field.readOnly = true;
    field.style.cssText = "position:fixed;top:0;left:0;opacity:0;font-size:16px;";
    field.value = text;
    document.body.append(field);
    field.focus();
    field.select();
    field.setSelectionRange(0, text.length);
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    field.remove();
    if (ok) {
      showToast("Copied.");
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      showToast("Copied.");
      return;
    } catch {
      /* the terminal's own */
    }
    const j = await act("copy", { text }).catch(() => ({ ok: false } as ActionResult));
    showToast(j.ok ? "Copied." : "Couldn’t copy: select the text and copy it.", !j.ok);
    return;
  }
  const j = await act("copy", { text }).catch(() => ({ ok: false } as ActionResult));
  if (j.ok !== false) {
    showToast("Copied.");
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    showToast("Copied.");
  } catch {
    showToast("Couldn’t copy.", true);
  }
}

/** Offers a file siboot made (a pairing file, an exported certificate): Save hands it to Files/share. */
export function offerFile(file: FileData): void {
  showLocalPopup({
    icon: "file",
    title: "Your file is ready",
    message: file.name,
    ok: "Save",
    onok: () => saveFile(file),
  });
}

/** A small file picked in Files, as base64 (a .p12). */
export function pickFileBase64(
  accept: string,
  tooBig = "That file is too big for a certificate.",
): Promise<string | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.style.display = "none";
    let done = false;
    const finish = (value: string | null) => {
      if (done) return;
      done = true;
      resolve(value);
    };
    input.onchange = () => {
      const file = input.files && input.files[0];
      input.remove();
      if (!file) return finish(null);
      if (file.size > 1 << 20) {
        showToast(tooBig, true);
        return finish(null);
      }
      const reader = new FileReader();
      reader.onload = () => finish(String(reader.result).split(",")[1] || "");
      reader.onerror = () => {
        showToast("Couldn’t read that file.", true);
        finish(null);
      };
      reader.readAsDataURL(file);
    };
    input.addEventListener("cancel", () => {
      input.remove();
      finish(null);
    });
    document.body.append(input);
    input.click();
  });
}

/** A switch file picked in Files, as text. */
export function pickTextFile(
  accept: string,
  maxBytes: number,
  tooBig: string,
): Promise<{ name: string; text: string } | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.style.display = "none";
    let done = false;
    const finish = (value: { name: string; text: string } | null) => {
      if (done) return;
      done = true;
      resolve(value);
    };
    input.onchange = () => {
      const file = input.files && input.files[0];
      input.remove();
      if (!file) return finish(null);
      if (file.size > maxBytes) {
        showToast(tooBig, true);
        return finish(null);
      }
      const reader = new FileReader();
      reader.onload = () => finish({ name: file.name, text: String(reader.result) });
      reader.onerror = () => {
        showToast("Couldn’t read that file.", true);
        finish(null);
      };
      reader.readAsText(file);
    };
    input.addEventListener("cancel", () => {
      input.remove();
      finish(null);
    });
    document.body.append(input);
    input.click();
  });
}

/**
 * A pairing file picked from Files, handed to `done` as base64. No `accept`,
 * which would grey out .mobiledevicepairing files in Files.
 */
export function pickPairingFile(done: (data: string, name: string) => void): void {
  const input = document.createElement("input");
  input.type = "file";
  input.style.display = "none";
  input.onchange = () => {
    const file = input.files && input.files[0];
    input.remove();
    if (!file) return;
    if (file.size > 1 << 20) {
      showToast(`${file.name} isn’t a pairing file.`, true);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => done(String(reader.result).replace(/^data:[^,]*,/, ""), file.name);
    reader.onerror = () => showToast("That file couldn’t be read.", true);
    reader.readAsDataURL(file);
  };
  document.body.appendChild(input);
  input.click();
}
