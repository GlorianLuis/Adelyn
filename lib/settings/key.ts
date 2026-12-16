import { useSyncExternalStore } from "react";

// Kept apart from the decks on purpose, so the key is never synced or put in a backup.
const KEY = "adelyn-gemini-key";
const listeners = new Set<() => void>();

export function getKey() {
  try { return localStorage.getItem(KEY) ?? ""; } catch { return ""; }
}
/** Returns false when the browser could not save. */
export function setKey(key: string) {
  let saved = true;
  try { if (key) localStorage.setItem(KEY, key); else localStorage.removeItem(KEY); } catch { saved = false; }
  listeners.forEach((run) => run());
  return saved;
}
const subscribe = (run: () => void) => { listeners.add(run); return () => { listeners.delete(run); }; };
export const useKey = () => useSyncExternalStore(subscribe, getKey, () => "");

/** Asks Google whether the key works. Returns what is wrong, or nothing when it is fine. */
export async function checkKey(key: string) {
  // Keys never have spaces or symbols like these, so this is a stray paste.
  if (!/^[\w.-]{20,200}$/.test(key)) return "That doesn’t look like a Gemini key. Copy the whole key and paste it again.";
  try {
    const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=1", { headers: { "x-goog-api-key": key } });
    // Over the limit still means the key is real.
    if (res.ok || res.status === 429) return "";
    if (res.status >= 500) return "Google couldn’t check the key right now. Try again in a moment.";
    return "Gemini didn’t accept that key. Check it and try again.";
  } catch { return "The key couldn’t be checked. Check your internet and try again."; }
}
