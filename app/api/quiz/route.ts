import { extractText, getDocumentProxy, inspectPages } from "unpdf";
import { gateState } from "@/lib/gate/pass";
import { isBadKey, isLimit, keyFrom } from "@/lib/quiz/access";
import { coverLesson, uncovered } from "@/lib/quiz/cover";
import { readPictures, reviewQuestions, writeQuestions, type Attachment, type Caller } from "@/lib/quiz/gemini";
import type { Progress, QuizLine } from "@/lib/quiz/progress";
import type { Style } from "@/lib/quiz/types";

export const maxDuration = 300;

const MAX_TEXT = 100_000;
const fail = (error: string, status = 400) => Response.json({ error }, { status });
const TOO_LONG = "This lesson is too long. Split it into smaller parts.";
const attach = async (file: File): Promise<Attachment> => ({ data: Buffer.from(await file.arrayBuffer()).toString("base64"), mimeType: file.type });

/** A PDF's normal text is read exactly, right here. "pages" are the ones with pictures big enough to hold something. */
async function readPdf(file: File) {
  const pdf = await getDocumentProxy(new Uint8Array(await file.arrayBuffer()));
  const text = (await extractText(pdf, { mergePages: true })).text.trim();
  if (text.length <= 80) return { file, text: "", pages: undefined };
  const pages = (await inspectPages(pdf)).pages.flatMap((p, i) => (p.imageCoverage > 0.03 ? [i + 1] : []));
  return { file, text, pages };
}

export async function POST(request: Request) {
  if ((await gateState()) !== "open") return fail("Please sign in again.", 401);
  const apiKey = keyFrom(request);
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
      const progress: Progress = { step: "read", drafted: 0, expect: 0, words: 0, reading: false, waiting: false };
      const tell = (change: Partial<Progress>) => send({ progress: Object.assign(progress, change) });
      const caller: Caller = { apiKey, onDraft: (more) => tell({ drafted: progress.drafted + more }), onRead: (more) => tell({ words: progress.words + more }), onWait: (waiting) => tell({ waiting }) };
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
    const pdfs = await Promise.allSettled(files.filter((f) => f.type === "application/pdf").map(readPdf));
    const good = pdfs.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
    let broken: { reason: unknown } | undefined = pdfs.find((r) => r.status === "rejected");
    let lesson = [typed, ...good.map((r) => r.text)].filter(Boolean).join("\n\n");
    if (lesson.length > MAX_TEXT) return { error: TOO_LONG };

    // Gemini only reads scans and pictures. That is slow, so it runs next to the writing.
    const photos = files.filter((f) => f.type !== "application/pdf");
    const jobs = [
      ...good.filter((r) => !r.pages || r.pages.length).map(async (r) => readPictures(caller, [await attach(r.file)], r.pages)),
      ...(photos.length ? [Promise.all(photos.map(attach)).then((p) => readPictures(caller, p))] : []),
    ];
    tell({ reading: jobs.length > 0 });
    const pictures = Promise.allSettled(jobs).then((reads) => {
      broken ??= reads.find((r) => r.status === "rejected");
      tell({ reading: false });
      return reads.flatMap((r) => (r.status === "fulfilled" && r.value ? [r.value] : [])).join("\n\n");
    });

    let later: Promise<string> | undefined;
    if (lesson.length >= 40) {
      const start = lesson;
      later = pictures.then((text) => {
        if (start.length + text.length > MAX_TEXT) { broken ??= { reason: "too long" }; return ""; }
        tell({ expect: uncovered(`${start}\n\n${text}`, []).of });
        return text;
      });
    } else lesson = [lesson, await pictures].filter(Boolean).join("\n\n");
    if (lesson.length < 40) {
      if (isLimit(broken?.reason) || isBadKey(broken?.reason)) throw broken?.reason;
      return { error: broken ? "That file couldn’t be read. It may be damaged or locked with a password." : "There isn’t enough text here to make questions. Add a bit more." };
    }
    if (lesson.length > MAX_TEXT) return { error: TOO_LONG };

    tell({ step: "write", expect: uncovered(lesson, []).of });
    const { questions, partial, lesson: whole } = await coverLesson(lesson, style, (...part) => writeQuestions(caller, ...part), {
      onCheck: () => tell({ step: "check" }), later,
      review: (all, found) => { tell({ step: "review", drafted: found.length }); return reviewQuestions(caller, all, found); },
    });
    if (!questions.length) return { error: "No questions matched your lesson closely enough. Try again or add more detail." };
    return { questions, partial: partial || !!broken, lesson: whole };
  } catch (error) {
    console.error("quiz failed", (error as { status?: number })?.status ?? "", error instanceof Error ? error.name : "");
    if (isBadKey(error)) return { error: "Gemini didn’t accept this key. Check it, or paste a new one.", needsKey: true };
    if (isLimit(error)) return { error: "Gemini’s limit has been reached for now. Try again later." };
    return { error: "Your questions couldn’t be made. Try again in a moment." };
  }
}
