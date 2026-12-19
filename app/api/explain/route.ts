import { gateState } from "@/lib/gate/pass";
import { isBadKey, isLimit, keyFrom } from "@/lib/quiz/access";
import { explainInside, isMissed } from "@/lib/quiz/explain";
import { explainAnswer } from "@/lib/quiz/gemini";

export const maxDuration = 60;
const fail = (error: string, status: number, needsKey = false) => Response.json({ error, needsKey }, { status });

export async function POST(request: Request) {
  if ((await gateState()) !== "open") return fail("Please sign in again.", 401);
  const apiKey = keyFrom(request);
  if (!apiKey) return fail("Add your Gemini key first.", 400, true);
  const missed: unknown = await request.json().catch(() => null);
  if (!isMissed(missed)) return fail("That question couldn’t be explained.", 400);
  try {
    const text = await explainInside(missed, (m, again) => explainAnswer(apiKey, m, again));
    return text ? Response.json({ text }) : fail("This couldn’t be explained using only your lesson. The marked line from your lesson is the part to remember.", 422);
  } catch (error) {
    console.error("explain failed", (error as { status?: number })?.status ?? "", error instanceof Error ? error.name : "");
    if (isBadKey(error)) return fail("Gemini didn’t accept this key. Check it, or paste a new one.", 400, true);
    if (isLimit(error)) return fail("Gemini’s limit has been reached for now. Try again in a minute.", 429);
    return fail("That didn’t work. Try again in a moment.", 502);
  }
}
