import { useSyncExternalStore } from "react";
import { applyShared, getState, onLocalChange } from "../decks/store";
import { syncLessons } from "../lesson/saved";
import { isShared, shared } from "./merge";

/** "off" means no database is connected, so this browser is the only copy. */
export type SyncStatus = "checking" | "synced" | "off" | "waiting" | "signed-out";

let status: SyncStatus = "checking";
let busy = false, again = false;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const setStatus = (next: SyncStatus) => { status = next; listeners.forEach((run) => run()); };

const later = (wait: number) => { clearTimeout(timer); timer = setTimeout(sync, wait); };

async function sync() {
  if (status === "off" || status === "signed-out") return;
  if (busy) { again = true; return; }
  clearTimeout(timer);
  busy = true;
  try {
    const res = await fetch("/api/sync", { method: "POST", body: JSON.stringify(shared(getState())) });
    if (res.status === 501) setStatus("off");
    else if (res.status === 401) setStatus("signed-out");
    else {
      const joined: unknown = res.ok && await res.json();
      if (!isShared(joined)) throw new Error("sync failed");
      applyShared(joined);
      setStatus("synced");
      void syncLessons(getState().deleted);
    }
  } catch {
    setStatus("waiting");
    later(30_000);
  }
  busy = false;
  if (again) { again = false; later(500); }
}

export function startSync() {
  const onShow = () => { void sync(); };
  const stop = onLocalChange(() => later(1000));
  document.addEventListener("visibilitychange", onShow);
  addEventListener("focus", onShow);
  addEventListener("online", onShow);
  void sync();
  return () => {
    stop();
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", onShow);
    removeEventListener("focus", onShow);
    removeEventListener("online", onShow);
  };
}

const subscribe = (run: () => void) => { listeners.add(run); return () => { listeners.delete(run); }; };
export const useSyncStatus = () => useSyncExternalStore<SyncStatus>(subscribe, () => status, () => "checking");
