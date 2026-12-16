// Redis over HTTPS. Vercel adds these variables when the database is connected.
const url = () => process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = () => process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const KEY = "adelyn:shared";

export const hasDatabase = () => !!url() && !!token();

async function run(command: string[]): Promise<unknown> {
  const res = await fetch(url()!, { method: "POST", headers: { Authorization: `Bearer ${token()}` }, body: JSON.stringify(command), cache: "no-store" });
  if (!res.ok) throw new Error(`database ${res.status}`);
  return (await res.json()).result;
}

export async function readSaved() {
  const saved = await run(["GET", KEY]);
  return typeof saved === "string" ? saved : null;
}
/** Each lesson has its own place, so answering a question never moves it around. */
const lessonKey = (id: string) => `adelyn:lesson:${id}`;
export async function readLessonText(id: string) {
  const saved = await run(["GET", lessonKey(id)]);
  return typeof saved === "string" ? saved : null;
}
export const writeLessonText = (id: string, text: string) => run(["SET", lessonKey(id), text]);
export const deleteLessonTexts = (ids: string[]) => run(["DEL", ...ids.map(lessonKey)]);

export const writeSaved = (value: string) => run(["SET", KEY, value]);
