import { gateState } from "@/lib/gate/pass";
import { hasDatabase, readLessonText, writeLessonText } from "@/lib/sync/database";

const isId = (id: unknown): id is string => typeof id === "string" && /^[\w~-]{1,100}$/.test(id);
const LONGEST = 120_000;

async function blocked() {
  if ((await gateState()) !== "open") return Response.json({ error: "Please sign in again." }, { status: 401 });
  return hasDatabase() ? null : Response.json({ error: "No database is connected." }, { status: 501 });
}
async function guard(work: () => Promise<Response>) {
  try { return await work(); } catch (error) {
    console.error("lesson failed", error instanceof Error ? error.message : "");
    return Response.json({ error: "That didn’t work. Try again." }, { status: 502 });
  }
}

export async function GET(request: Request) {
  const stop = await blocked();
  if (stop) return stop;
  const id = new URL(request.url).searchParams.get("id");
  if (!isId(id)) return Response.json({ error: "That lesson couldn’t be found." }, { status: 400 });
  return guard(async () => {
    const text = await readLessonText(id);
    return text === null ? Response.json({ error: "That lesson couldn’t be found." }, { status: 404 }) : Response.json({ text });
  });
}

export async function PUT(request: Request) {
  const stop = await blocked();
  if (stop) return stop;
  const { id, text } = (await request.json().catch(() => null)) ?? {};
  if (!isId(id) || typeof text !== "string" || !text || text.length > LONGEST) return Response.json({ error: "That lesson couldn’t be saved." }, { status: 400 });
  return guard(async () => { await writeLessonText(id, text); return Response.json({ ok: true }); });
}
