import { extractText, getDocumentProxy } from "unpdf";
import { gateState } from "@/lib/gate/pass";
import { coverLesson, uncovered } from "@/lib/quiz/cover";
import { readPictures, writeQuestions, type Attachment, type Caller } from "@/lib/quiz/gemini";
import type { Progress, QuizLine } from "@/lib/quiz/progress";
import type { Style } from "@/lib/quiz/types";

export const maxDuration = 300;

const MAX_TEXT = 100_000;
const fail = (error: string, status = 400) => Response.json({ error }, { status });
const isLimit = (error: unknown) => (error as { status?: number })?.status === 429;

const isBadKey = (error: unknown) => {
  const { status, message = "" } = (error ?? {}) as { status?: number; message?: string };
  return status === 401 || status === 403 || (status === 400 && /api.?key/i.test(message));
};
const attach = async (file: File): Promise<Attachment> => ({ data: Buffer.from(await file.arrayBuffer()).toString("base64"), mimeType: file.type });

/** A PDF's normal text is read exactly. Gemini only reads scans and pictures. */
async function readPdf(caller: Caller, file: File) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const hasPictures = /\/Subtype\s*\/Image/.test(Buffer.from(bytes).toString("latin1"));
  const text = (await extractText(await getDocumentProxy(bytes), { mergePages: true })).text.trim();
  if (text.length <= 80) return { text: await readPictures(caller, [await attach(file)], false), partial: false };
  if (!hasPictures) return { text, partial: false };
  try {
    return { text: `${text}\n\n${await readPictures(caller, [await attach(file)], true)}`, partial: false };
  } catch { return { text, partial: true }; }
}

export async function POST(request: Request) {
  if ((await gateState()) !== "open") return fail("Please sign in again.", 401);
  // A key pasted in the app wins over the one set on the server.
  const pasted = request.headers.get("x-gemini-key") ?? "";
  const apiKey = /^[\w.-]{20,200}$/.test(pasted) ? pasted : process.env.GEMINI_API_KEY;
  if (!apiKey) return Response.json({ error: "Add your Gemini key first.", needsKey: true }, { status: 400 });

  const form = await request.formData().catch(() => null);
  if (!form) return fail("That lesson couldn’t be read. Try again.");
  const files = form.getAll("file").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.some((f) => !/^(application\/pdf|image\/(png|jpeg|webp))$/.test(f.type))) return fail("One of those files can’t be used here.");
  const asked = form.get("style");
  const style: Style = asked === "choice" || asked === "typed" ? asked : "both";

  const text = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(out) {
      // The person may have left the page. The rest then has nowhere to go.
      const send = (line: QuizLine) => { try { out.enqueue(text.encode(`${JSON.stringify(line)}\n`)); } catch { /* Closed. */ } };
      const progress: Progress = { step: "read", drafted: 0, expect: 0, waiting: false };
      const tell = (change: Partial<Progress>) => send({ progress: Object.assign(progress, change) });
      const caller: Caller = { apiKey, onDraft: (more) => tell({ drafted: progress.drafted + more }), onWait: (waiting) => tell({ waiting }) };
      tell({});
      send(await makeQuiz(caller, files, String(form.get("text") ?? "").trim(), style, tell));
      try { out.close(); } catch { /* Closed. */ }
    },
  });
  // "no-transform" stops compression from holding lines back.
  return new Response(body, { headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store, no-transform" } });
}

async function makeQuiz(caller: Caller, files: File[], typed: string, style: Style, tell: (change: Partial<Progress>) => void): Promise<QuizLine> {
  try {
    const pictures = files.filter((f) => f.type !== "application/pdf");
    const reads = await Promise.allSettled([
      ...files.filter((f) => f.type === "application/pdf").map((f) => readPdf(caller, f)),
      ...(pictures.length ? [Promise.all(pictures.map(attach)).then(async (p) => ({ text: await readPictures(caller, p, false), partial: false }))] : []),
    ]);
    const good = reads.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
    const broken = reads.find((r) => r.status === "rejected");
    const lesson = [typed, ...good.map((r) => r.text.trim())].filter(Boolean).join("\n\n");
    if (lesson.length < 40) {
      if (isLimit(broken?.reason) || isBadKey(broken?.reason)) throw broken?.reason;
      return { error: broken ? "That file couldn’t be read. It may be damaged or locked with a password." : "There isn’t enough text here to make questions. Add a bit more." };
    }
    if (lesson.length > MAX_TEXT) return { error: "This lesson is too long. Split it into smaller parts." };

    tell({ step: "write", expect: uncovered(lesson, []).of });
    const { questions, partial } = await coverLesson(lesson, style, (...part) => writeQuestions(caller, ...part), () => tell({ step: "check" }));
    if (!questions.length) return { error: "No questions matched your lesson closely enough. Try again or add more detail." };
    return { questions, partial: partial || !!broken || good.some((r) => r.partial) };
  } catch (error) {
    console.error("quiz failed", (error as { status?: number })?.status ?? "", error instanceof Error ? error.name : "");
    if (isBadKey(error)) return { error: "Gemini didn’t accept this key. Check it, or paste a new one.", needsKey: true };
    if (isLimit(error)) return { error: "Gemini’s limit has been reached for now. Try again later." };
    return { error: "Your questions couldn’t be made. Try again in a moment." };
  }
}
