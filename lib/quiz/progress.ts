import type { Question } from "./types.ts";

/** What the server is doing while a quiz is made. "expect" is a rough guess at how many questions there will be, "words" is how many were read from pictures, and "reading" says if that is still going. */
export type Progress = { step: "read" | "write" | "check" | "review"; drafted: number; expect: number; words: number; reading: boolean; waiting: boolean };
/** The answer to /api/quiz comes as one of these per line: progress, then a result or an error. */
export type QuizLine = { progress: Progress } | { questions: Question[]; partial: boolean; lesson: string } | { error: string; needsKey?: boolean };

/** Reads the lines as they arrive, and returns the last one. */
export async function readLines(body: ReadableStream<Uint8Array>, onProgress: (p: Progress) => void) {
  const reader = body.pipeThrough(new TextDecoderStream() as ReadableWritablePair<string, Uint8Array>).getReader();
  let rest = "", last: Exclude<QuizLine, { progress: Progress }> | undefined;
  const take = (line: string) => {
    if (!line.trim()) return;
    const data = JSON.parse(line) as QuizLine;
    if ("progress" in data) onProgress(data.progress); else last = data;
  };
  for (;;) {
    const { done, value } = await reader.read();
    const lines = (rest + (value ?? "")).split("\n");
    rest = done ? "" : lines.pop()!;
    lines.forEach(take);
    if (done) break;
  }
  return last;
}

/** How full the bar should be, from 0 to 1. It never claims to be finished. */
export function share({ step, drafted, expect, words }: Progress) {
  if (step === "read") return 0.04 + 0.14 * (1 - Math.exp(-words / 600));
  return step === "review" ? 0.95 : step === "check" ? 0.9 : 0.18 + 0.7 * Math.min(1, drafted / Math.max(1, expect));
}
