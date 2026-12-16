import { gateState } from "@/lib/gate/pass";
import { hasDatabase, readSaved, writeSaved } from "@/lib/sync/database";
import { isShared, merge, shared } from "@/lib/sync/merge";

export async function POST(request: Request) {
  if ((await gateState()) !== "open") return Response.json({ error: "Please sign in again." }, { status: 401 });
  if (!hasDatabase()) return Response.json({ error: "No database is connected." }, { status: 501 });

  const mine: unknown = await request.json().catch(() => null);
  if (!isShared(mine)) return Response.json({ error: "That data couldn’t be read." }, { status: 400 });
  try {
    const saved = await readSaved();
    const stored: unknown = saved && JSON.parse(saved);
    // Never overwrite a saved copy that can't be understood.
    if (stored && !isShared(stored)) throw new Error("saved copy is unreadable");
    const joined = stored ? merge(stored as typeof mine, mine) : merge(mine, shared(mine));
    const text = JSON.stringify(joined);
    if (text !== saved) await writeSaved(text);
    return Response.json(joined);
  } catch (error) {
    console.error("sync failed", error instanceof Error ? error.message : "");
    return Response.json({ error: "Syncing didn’t work. It will try again." }, { status: 502 });
  }
}
