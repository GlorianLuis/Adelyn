"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Deck } from "@/lib/decks/store";
import { readLesson } from "@/lib/lesson/saved";
import { splitByAnswer } from "@/lib/quiz/highlight";
import { paragraphs } from "@/lib/quiz/sentence";
import { Dialog } from "../shared/Dialog";
import "./styles/lesson.css";

/** The lesson a deck was made from. "quote" is marked and scrolled to. */
export function LessonDialog({ deck, quote, onClose }: { deck: Deck; quote?: string; onClose: () => void }) {
  const [text, setText] = useState<string | null>();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let open = true;
    void readLesson(deck.id).then((found) => { if (open) setText(found); });
    return () => { open = false; };
  }, [deck.id]);

  const blocks = useMemo(() => {
    let marked = false;
    return paragraphs(text ?? "").map((block) => {
      const parts = quote && !marked ? splitByAnswer(block, quote) : [block];
      if (parts.length > 1) marked = true;
      return parts;
    });
  }, [text, quote]);
  useEffect(() => { box.current?.querySelector("mark")?.scrollIntoView({ block: "center" }); }, [blocks]);

  return (
    <Dialog title={deck.name} kind="sheet" onClose={onClose}>
      <div className="lesson-text" ref={box} tabIndex={0} aria-busy={text === undefined}>
        {text === undefined ? <p className="muted">Opening your lesson…</p>
          : text === null ? <p className="muted">This lesson couldn’t be opened here. Check your internet, or open it on the device where you added it.</p>
          : blocks.map((parts, i) => <p key={i}>{parts.map((part, n) => (n % 2 ? <mark key={n}>{part}</mark> : part))}</p>)}
      </div>
      <div className="dialog-actions"><button className="primary" onClick={onClose}>Close</button></div>
    </Dialog>
  );
}
