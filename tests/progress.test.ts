import test from "node:test";
import assert from "node:assert/strict";
import { readLines, share, type Progress } from "../lib/quiz/progress.ts";

test("reads lines however the network cuts them up", async () => {
  const p = (drafted: number): Progress => ({ step: "write", drafted, expect: 4, words: 0, reading: false, waiting: false });
  const bytes = new TextEncoder().encode([{ progress: p(1) }, { progress: p(2) }, { error: "señor ✓" }].map((l) => JSON.stringify(l)).join("\n"));
  for (const size of [1, 7, 1000]) {
    const seen: number[] = [];
    const body = new ReadableStream<Uint8Array>({ start(c) { for (let i = 0; i < bytes.length; i += size) c.enqueue(bytes.slice(i, i + size)); c.close(); } });
    assert.deepEqual(await readLines(body, (x) => seen.push(x.drafted)), { error: "señor ✓" });
    assert.deepEqual(seen, [1, 2]);
  }
});
test("the bar moves forward and stops short of full", () => {
  const at = (step: Progress["step"], drafted: number) => share({ step, drafted, expect: 10, words: step === "read" ? drafted : 0, reading: false, waiting: false });
  const all = [at("read", 0), at("read", 900), at("write", 0), at("write", 5), at("write", 99), at("check", 99)];
  assert.deepEqual(all, [...all].sort((a, b) => a - b));
  assert.ok(all.at(-1)! < 1);
});
