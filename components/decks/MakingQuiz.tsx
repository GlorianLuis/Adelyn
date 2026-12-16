"use client";
import { useEffect, useRef, useState } from "react";
import { count } from "@/lib/decks/store";
import { share, type Progress } from "@/lib/quiz/progress";
import { react } from "@/lib/settings/feedback";
import { Buddy, type Mood } from "../shared/icons";
import "./styles/making-quiz.css";

const MOODS: Mood[] = ["impressed", "adelyn", "dancing", "pout"];
const TIPS = [
  "Missed questions come back first the next time you study.",
  "Try explaining a fact out loud. It helps it stick.",
  "Every question shows the lesson line it came from.",
  "A few short sessions on different days beat one long one.",
  "Capital letters never matter when you type an answer.",
  "Marked wrong when you were right? Tap I Was Right.",
  "You can tap any question in a deck to fix it.",
];
const REPLIES = ["Hey!", "That tickles.", "I’m reading!", "Almost there.", "Again?", "Okay, one more."];
const TITLES = { read: "Reading your lesson", write: "Writing your questions", check: "Looking for missed facts", review: "Checking every question against your lesson" };

/** Something to watch, and to poke, while Gemini works. The bar and the count are real. */
export function MakingQuiz({ progress }: { progress: Progress }) {
  const [seconds, setSeconds] = useState(0);
  const [pokes, setPokes] = useState(0);
  const [reply, setReply] = useState("");
  // The estimate can drop when a part is tried again, but the bar shouldn't go backward.
  const furthest = useRef(0);
  furthest.current = Math.max(furthest.current, share(progress));

  useEffect(() => {
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!reply) return;
    const timer = setTimeout(() => setReply(""), 1800);
    return () => clearTimeout(timer);
  }, [reply, pokes]);

  function poke() {
    setPokes(pokes + 1);
    setReply(REPLIES[pokes % REPLIES.length]);
    react("poke");
  }
  const turn = Math.floor(seconds / 7);
  const { drafted, words, reading, step } = progress;
  const soFar = step === "read" && words > 0 ? `${words.toLocaleString("en-US")} words read` : `${drafted > 0 ? `${count(drafted, "question")} so far` : "Looking for every fact"}${reading && step === "write" ? ", still reading pictures" : ""}`;
  const mood = MOODS[(turn + pokes) % MOODS.length];

  return (
    <div className="making">
      <div className="making-scene">
        {reply && <span className="making-reply" key={pokes}>{reply}</span>}
        <button type="button" className="making-buddy" aria-label="Poke" onClick={poke}>
          <span className="making-jump" key={pokes}><span className="making-sway"><Buddy key={mood} mood={mood} size={176} /></span></span>
        </button>
        <div className="making-page" aria-hidden="true"><i /><i /><i /><i /><b /></div>
        {progress.drafted > 0 && <span className="making-card" key={progress.drafted} aria-hidden="true">?</span>}
      </div>
      <h2 role="status">{progress.waiting ? "Gemini is busy. Trying again soon" : TITLES[progress.step]}</h2>
      <p className="muted">{soFar}<span aria-hidden="true"> · {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</span></p>
      <div className="making-bar"><i style={{ transform: `translateX(${(furthest.current - 1) * 100}%)` }} /></div>
      <p className="making-tip" key={turn}>{TIPS[turn % TIPS.length]}</p>
      <p className="muted small">Long lessons can take a few minutes, so keep this page open.</p>
    </div>
  );
}
