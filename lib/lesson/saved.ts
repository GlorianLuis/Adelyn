// The lesson behind each deck. It's kept apart from the decks, because they are
// saved and synced after every answer and a lesson can be very long.
type Saved = { id: string; text: string; sent: boolean };

const request = <T,>(r: IDBRequest<T>) => new Promise<T>((done, fail) => { r.onsuccess = () => done(r.result); r.onerror = () => fail(r.error); });
let opened: Promise<IDBDatabase> | undefined;

async function store(mode: IDBTransactionMode) {
  opened ??= new Promise<IDBDatabase>((done, fail) => {
    const r = indexedDB.open("adelyn-lessons", 1);
    r.onupgradeneeded = () => { r.result.createObjectStore("lessons", { keyPath: "id" }); };
    r.onsuccess = () => done(r.result);
    r.onerror = () => fail(r.error);
  }).catch((error) => { opened = undefined; throw error; });
  return (await opened).transaction("lessons", mode).objectStore("lessons");
}
const put = async (saved: Saved) => { await request((await store("readwrite")).put(saved)); };
const all = async (): Promise<Saved[]> => request((await store("readonly")).getAll());

/** Lessons that may still need sending. Checked once after opening the app, then only after a change. */
let unsent = true;

/** False when this browser can't keep it. */
export async function keepLesson(id: string, text: string) {
  try { await put({ id, text, sent: false }); unsent = true; return true; } catch { return false; }
}

export async function dropLesson(id: string) {
  try { await request((await store("readwrite")).delete(id)); } catch { /* Cleared after the next sync. */ }
}

/** Looks here first, then asks for the copy another device sent. Null when there isn't one. */
export async function readLesson(id: string): Promise<string | null> {
  try {
    const mine = await request<Saved | undefined>((await store("readonly")).get(id));
    if (mine) return mine.text;
  } catch { /* No storage here, so try the other copy. */ }
  const res = await fetch(`/api/lesson?id=${encodeURIComponent(id)}`).catch(() => null);
  if (!res?.ok) return null;
  const text: unknown = (await res.json().catch(() => null))?.text;
  if (typeof text !== "string") return null;
  await put({ id, text, sent: true }).catch(() => {});
  return text;
}

/** Runs after a sync: sends new lessons once, and clears the ones whose deck was deleted. */
export async function syncLessons(deleted: string[]) {
  try {
    const gone = new Set(deleted);
    const ids = (await request((await store("readonly")).getAllKeys())) as string[];
    for (const id of ids) if (gone.has(id)) await dropLesson(id);
    if (!unsent) return;
    unsent = false;
    for (const saved of await all()) {
      if (saved.sent) continue;
      const res = await fetch("/api/lesson", { method: "PUT", body: JSON.stringify({ id: saved.id, text: saved.text }) });
      if (res.ok) await put({ ...saved, sent: true }); else unsent = true;
    }
  } catch { unsent = true; }
}
