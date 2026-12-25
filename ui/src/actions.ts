import { useEffect, useState } from "react";
import { act, type ActionResult } from "./api";

export interface ToastMessage {
  id: number;
  text: string;
  bad: boolean;
}

let nextId = 1;
let current: ToastMessage | null = null;
const subscribers = new Set<() => void>();

function emit() {
  for (const fn of subscribers) fn();
}

export function showToast(text: string, bad = false) {
  current = { id: nextId++, text, bad };
  emit();
}

export function clearToast(id: number) {
  if (current?.id === id) {
    current = null;
    emit();
  }
}

export function useToast(): ToastMessage | null {
  const [toast, setToast] = useState<ToastMessage | null>(current);
  useEffect(() => {
    const update = () => setToast(current);
    subscribers.add(update);
    update();
    return () => {
      subscribers.delete(update);
    };
  }, []);
  return toast;
}

/** Runs an action, shows the server's error as a toast, and refreshes state. */
export async function runAct(
  action: string,
  args?: Record<string, unknown>,
  refresh?: () => void,
  quiet = false,
): Promise<ActionResult> {
  try {
    const result = await act(action, args);
    if (result && result.ok === false && result.message && !quiet) {
      showToast(String(result.message), true);
    }
    refresh?.();
    return result ?? {};
  } catch {
    if (!quiet) showToast("siboot isn’t answering.", true);
    refresh?.();
    return { ok: false };
  }
}
