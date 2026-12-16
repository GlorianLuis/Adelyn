import { extractText, getDocumentProxy } from "unpdf";
import { gateState } from "@/lib/gate/pass";
import { coverLesson } from "@/lib/quiz/cover";
import { readPictures, writeQuestions, type Attachment } from "@/lib/quiz/gemini";
import type { Style } from "@/lib/quiz/types";

export const maxDuration = 300;

const MAX_TEXT = 100_000;
const fail = (error: string, status = 400) => Response.json({ error }, { status });
const isLimit = (error: unknown) => (error as { status?: number })?.status === 429;

const isBadKey = (error: unknown) => {
  const { status, message = "" } = (error ?? {}) as { status?: number; message?: string };
  return status === 401 || status === 403 || (status === 400 && /api.?key/i.test(message));
};
/** Tells the app to open the key pop-up. */
const askForKey = (error: string) => Response.json({ error, needsKey: true }, { status: 400 });

const attach = async (file: File): Promise<Attachment> => ({ data: Buffer.from(await file.arrayBuffer()).toString("base64"), mimeType: file.type });

/** A PDF's normal text is read exactly. Gemini only reads scans and pictures. */
async function readPdf(apiKey: string, file: File) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const hasPictures = /\/Subtype\s*\/Image/.test(Buffer.from(bytes).toString("latin1"));
  const text = (await extractText(await getDocumentProxy(bytes), { mergePages: true })).text.trim();
  if (text.length <= 80) return { text: await readPictures(apiKey, [await attach(file)], false), partial: false };
  if (!hasPictures) return { text, partial: false };
  try {
    return { text: `${text}\n\n${await readPictures(apiKey, [await attach(file)], true)}`, partial: false };
  } catch { return { text, partial: true }; }
}

export async function POST(request: Request) {
  if ((await gateState()) !== "open") return fail("Please sign in again.", 401);
  // A key pasted in the app wins over the one set on the server.
  const pasted = request.headers.get("x-gemini-key") ?? "";
  const apiKey = /^[\w.-]{20,200}$/.test(pasted) ? pasted : process.env.GEMINI_API_KEY;
  if (!apiKey) return askForKey("Add your Gemini key first.");

  const form = await request.formData().catch(() => null);
  if (!form) return fail("That lesson couldn’t be read. Try again.");
  const files = form.getAll("file").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.some((f) => !/^(application\/pdf|image\/(png|jpeg|webp))$/.test(f.type))) return fail("One of those files can’t be used here.");
  const asked = form.get("style");
  const style: Style = asked === "choice" || asked === "typed" ? asked : "both";

  try {
    const pictures = files.filter((f) => f.type !== "application/pdf");
    const typed = String(form.get("text") ?? "").trim();
    const reads = await Promise.allSettled([
      ...files.filter((f) => f.type === "application/pdf").map((f) => readPdf(apiKey, f)),
      ...(pictures.length ? [Promise.all(pictures.map(attach)).then(async (p) => ({ text: await readPictures(apiKey, p, false), partial: false }))] : []),
    ]);
    const good = reads.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
    const broken = reads.find((r) => r.status === "rejected");
    const lesson = [typed, ...good.map((r) => r.text.trim())].filter(Boolean).join("\n\n");
    if (lesson.length < 40) {
      if (isLimit(broken?.reason) || isBadKey(broken?.reason)) throw broken?.reason;
      return fail(broken ? "That file couldn’t be read. It may be damaged or locked with a password." : "There isn’t enough text here to make questions. Add a bit more.");
    }
    if (lesson.length > MAX_TEXT) return fail("This lesson is too long. Split it into smaller parts.");

    const { questions, partial } = await coverLesson(lesson, style, (...part) => writeQuestions(apiKey, ...part));
    if (!questions.length) return fail("No questions matched your lesson closely enough. Try again or add more detail.", 422);
    return Response.json({ questions, partial: partial || !!broken || good.some((r) => r.partial) });
  } catch (error) {
    console.error("quiz failed", (error as { status?: number })?.status ?? "", error instanceof Error ? error.name : "");
    if (isBadKey(error)) return askForKey("Gemini didn’t accept this key. Check it, or paste a new one.");
    if (isLimit(error)) return fail("Gemini’s limit has been reached for now. Try again later.", 429);
    return fail("Your questions couldn’t be made. Try again in a moment.", 502);
  }
}
