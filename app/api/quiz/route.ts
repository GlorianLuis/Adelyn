import { extractText, getDocumentProxy } from "unpdf";
import { gateState } from "@/lib/gate/pass";
import { coverLesson } from "@/lib/quiz/cover";
import { readPicture, writeQuestions } from "@/lib/quiz/gemini";
import type { Style } from "@/lib/quiz/types";

export const maxDuration = 300;

// Vercel refuses request bodies over 4.5 MB.
const MAX_FILE = 4 * 1024 * 1024;
const MAX_TEXT = 100_000;
const fail = (error: string, status = 400) => Response.json({ error }, { status });

async function lessonFrom(file: File) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const base64 = Buffer.from(bytes).toString("base64");
  if (file.type.startsWith("text/")) return new TextDecoder().decode(bytes);
  if (file.type === "application/pdf") {
    const { text } = await extractText(await getDocumentProxy(bytes), { mergePages: true });
    return text.trim().length > 80 ? text : readPicture(base64, file.type);
  }
  return readPicture(base64, file.type);
}

export async function POST(request: Request) {
  if ((await gateState()) !== "open") return fail("Please sign in again.", 401);
  if (!process.env.GEMINI_API_KEY) return fail("The Gemini key isn’t set up yet. Add GEMINI_API_KEY, then try again.", 503);

  const form = await request.formData().catch(() => null);
  if (!form) return fail("That lesson couldn’t be read. Try again.");
  const file = form.get("file");
  const asked = form.get("style");
  const style: Style = asked === "choice" || asked === "typed" ? asked : "both";

  try {
    let lesson = String(form.get("text") ?? "").trim();
    if (file instanceof File && file.size) {
      if (file.size > MAX_FILE) return fail("That file is over 4 MB. Try a smaller one.");
      if (!/^(text\/plain|application\/pdf|image\/(png|jpeg|webp))$/.test(file.type)) return fail("Use a PDF, a photo or a text file.");
      lesson = [lesson, (await lessonFrom(file)).trim()].filter(Boolean).join("\n\n");
    }
    if (lesson.length < 40) return fail("There isn’t enough text here to make questions. Add a bit more.");
    if (lesson.length > MAX_TEXT) return fail("This lesson is too long. Split it into smaller parts.");

    const { questions, partial } = await coverLesson(lesson, style, writeQuestions);
    if (!questions.length) return fail("No questions matched your lesson closely enough. Try again or add more detail.", 422);
    return Response.json({ questions, partial });
  } catch (error) {
    const status = (error as { status?: number }).status;
    console.error("quiz failed", status ?? "", error instanceof Error ? error.name : "");
    if (status === 429) return fail("Gemini’s limit has been reached for now. Try again later.", 429);
    return fail("Your questions couldn’t be made. Try again in a moment.", 502);
  }
}
