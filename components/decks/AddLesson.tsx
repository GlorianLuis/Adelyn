"use client";
import { useRef, useState, type FormEvent } from "react";
import { addDeck } from "@/lib/decks/store";
import { Buddy } from "../shared/icons";
import { Select } from "../shared/Select";
import "./styles/decks.css";

type Problem = { field: "title" | "text" | "send"; message: string };

const styles = [{ value: "both", label: "Both" }, { value: "choice", label: "Multiple choice" }, { value: "typed", label: "Type the answer" }];

export function AddLesson({ onMessage }: { onMessage: (message: string) => void }) {
  const [problem, setProblem] = useState<Problem>();
  const [style, setStyle] = useState("both");
  const [busy, setBusy] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const error = (field: Problem["field"]) => <p className="error" role="alert">{problem?.field === field && problem.message}</p>;

  async function make(e: FormEvent) {
    e.preventDefault();
    if (busy || !form.current) return;
    const data = new FormData(form.current);
    const title = String(data.get("title")).trim();
    const file = data.get("file") as File;
    const stop = (field: Problem["field"], message: string) => {
      setProblem({ field, message });
      setBusy(false);
      if (field !== "send") form.current?.querySelector<HTMLElement>(`[name=${field}]`)?.focus();
    };
    if (!title) return stop("title", "Give your deck a name.");
    if (!String(data.get("text")).trim() && !file.size) return stop("text", "Paste some notes or choose a file.");
    if (file.size > 4 * 1024 * 1024) return stop("send", "That file is over 4 MB. Try a smaller one.");
    setProblem(undefined);
    setBusy(true);
    try {
      const res = await fetch("/api/quiz", { method: "POST", body: data });
      const body = await res.json();
      if (!res.ok) return stop("send", body.error);
      const { id, saved } = addDeck(title, body.questions);
      if (!saved) onMessage("This browser is out of space, so this deck won’t be kept after you close it.");
      else if (body.partial) onMessage("Part of this lesson couldn’t be covered. For full coverage, delete this deck and try again later.");
      if (location.hash === "#/add") location.hash = `#/deck/${id}`;
    } catch { stop("send", "The connection dropped. Check your internet and try again."); }
  }

  return <>
    <h1>Add Lesson</h1>
    {busy && <div className="making" role="status"><Buddy mood="impressed" size={168} /><h2>Reading your lesson</h2><p className="muted">Making a question for every fact. Long lessons can take a few minutes, so keep this page open.</p></div>}
    <form ref={form} onSubmit={make} noValidate hidden={busy}>
      <label className="field" htmlFor="title">Deck name</label>
      <input id="title" name="title" type="text" maxLength={60} placeholder="Biology chapter 3" aria-invalid={problem?.field === "title"} />
      {error("title")}
      <label className="field" htmlFor="text">Lesson text</label>
      <textarea id="text" name="text" placeholder="Paste your notes here" aria-invalid={problem?.field === "text"} />
      {error("text")}
      <label className="field" htmlFor="file">Or choose a file</label>
      <input id="file" name="file" type="file" accept=".pdf,.txt,image/png,image/jpeg,image/webp" aria-describedby="file-help" />
      <p id="file-help" className="muted small">A PDF, photo or text file, up to 4 MB.</p>
      <Select label="Question style" name="style" options={styles} value={style} onChange={setStyle} />
      {error("send")}
      <div className="center"><button className="primary">Make My Quiz</button></div>
    </form>
  </>;
}
