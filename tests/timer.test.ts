import test from "node:test";
import assert from "node:assert/strict";
import { extended, FIRST, isTimer, leftText, LONGEST, paused, resumed, started, startedFocus, stopped, studied, timeLeft, turned, typedLength } from "../lib/timer/timer.ts";

const MIN = 60_000;

test("counts down by the clock and stops at zero", () => {
  const t = started(25 * MIN, 1000);
  assert.deepEqual([1000, 1000 + MIN, 1000 + 25 * MIN, 1000 + 99 * MIN].map((now) => timeLeft(t, now)), [25 * MIN, 24 * MIN, 0, 0]);
});
test("a pause keeps the time left, however long it lasts", () => {
  const p = paused(started(10 * MIN, 0), 4 * MIN);
  assert.equal(timeLeft(p, 500 * MIN), 6 * MIN);
  assert.equal(timeLeft(resumed(p, 500 * MIN), 501 * MIN), 5 * MIN);
});
test("adds a minute while running or paused", () => {
  const t = started(10 * MIN, 0);
  assert.equal(timeLeft(extended(t, MIN, 4 * MIN), 4 * MIN), 7 * MIN);
  assert.equal(timeLeft(extended(paused(t, 4 * MIN), MIN, 9 * MIN), 20 * MIN), 7 * MIN);
  assert.equal(extended(started(LONGEST, 0), MIN, 0).left, LONGEST);
});
test("stopping keeps the length for next time", () => assert.deepEqual([stopped(started(5 * MIN, 0)).status, stopped(started(5 * MIN, 0)).length], ["idle", 5 * MIN]));
test("writes the time left", () => assert.deepEqual([25 * MIN, 61_000, 60_001, 900, 0, 65 * MIN].map(leftText), ["25:00", "1:01", "1:01", "0:01", "0:00", "1:05:00"]));
test("reads a typed length", () => {
  assert.deepEqual([["25", "00"], ["", "30"], ["1", "90"], ["600", "0"]].map(([m, s]) => typedLength(m, s)), [25 * MIN, 30_000, 150_000, LONGEST]);
  for (const [m, s] of [["", ""], ["0", "00"], ["601", "0"], ["-1", "0"], ["abc", "0"]]) assert.equal(typedLength(m, s), undefined);
});
test("rejects damaged saves", () => {
  assert.ok(isTimer(FIRST) && isTimer(started(MIN, 5)));
  for (const bad of [null, {}, { ...FIRST, status: "x" }, { ...FIRST, length: 0 }, { ...FIRST, end: "soon" }]) assert.ok(!isTimer(bad));
});

test("focus goes from study to break and back, counting only study time", () => {
  const t = startedFocus(25 * MIN, 5 * MIN, 0), rest = turned(t, 25 * MIN), next = turned(rest, 30 * MIN);
  assert.deepEqual([t, rest, next].map((x) => [x.focus!.phase, x.focus!.round, x.length / MIN]), [["work", 1, 25], ["rest", 1, 5], ["work", 2, 25]]);
  assert.deepEqual([studied(t, 10 * MIN), studied(rest, 27 * MIN), studied(paused(t, 4 * MIN), 99 * MIN), studied(started(MIN, 0), MIN)], [10 * MIN, 0, 4 * MIN, 0]);
  assert.deepEqual([stopped(next).focus!.round, stopped(rest).length], [1, 25 * MIN]);
  assert.ok(isTimer(rest) && !isTimer({ ...rest, focus: { phase: "nap" } }));
});
