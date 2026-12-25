import { useSyncExternalStore } from "react";

export type PopupIcon = "about" | "warn" | "file" | "link" | "lock" | "person" | "seal";

export interface LocalPopupInput {
  type?: string;
  placeholder?: string;
  value?: string;
  autoComplete?: string;
  inputMode?: "none" | "text" | "decimal" | "numeric" | "tel" | "search" | "email" | "url";
  maxLength?: number;
}

/** The page's own popups: confirmations, a password prompt, Turn on Loopback, a file to save. */
export interface LocalPopupSpec {
  id: number;
  icon?: PopupIcon;
  danger?: boolean;
  title?: string;
  message?: string;
  steps?: string[];
  notes?: string[];
  ok?: string;
  onok?: (value?: string) => void | Promise<void>;
  input?: LocalPopupInput;
  loopback?: boolean;
  /** Close by itself once Loopback is on (Turn on Loopback opened while it's off). */
  closeWhenOn?: boolean;
}

let local: LocalPopupSpec | null = null;
let nextLocalId = 1;
const localSubs = new Set<() => void>();

function emitLocal() {
  for (const fn of localSubs) fn();
}

function subscribeLocal(fn: () => void): () => void {
  localSubs.add(fn);
  return () => {
    localSubs.delete(fn);
  };
}

export function showLocalPopup(p: Omit<LocalPopupSpec, "id">): void {
  local = { ...p, id: nextLocalId++ };
  emitLocal();
}

export function closeLocalPopup(): void {
  if (!local) return;
  local = null;
  emitLocal();
}

export function useLocalPopup(): LocalPopupSpec | null {
  return useSyncExternalStore(subscribeLocal, () => local);
}

let runPopupOpen = false;
const runSubs = new Set<() => void>();

function emitRun() {
  for (const fn of runSubs) fn();
}

function subscribeRun(fn: () => void): () => void {
  runSubs.add(fn);
  return () => {
    runSubs.delete(fn);
  };
}

export function showRunPopup(): void {
  runPopupOpen = true;
  emitRun();
}

export function hideRunPopup(): void {
  if (!runPopupOpen) return;
  runPopupOpen = false;
  emitRun();
}

export function useRunPopupOpen(): boolean {
  return useSyncExternalStore(subscribeRun, () => runPopupOpen);
}

let quitShown = false;
const quitSubs = new Set<() => void>();

function emitQuit() {
  for (const fn of quitSubs) fn();
}

function subscribeQuit(fn: () => void): () => void {
  quitSubs.add(fn);
  return () => {
    quitSubs.delete(fn);
  };
}

export function markQuit(): void {
  if (quitShown) return;
  quitShown = true;
  emitQuit();
}

export function useQuit(): boolean {
  return useSyncExternalStore(subscribeQuit, () => quitShown);
}
