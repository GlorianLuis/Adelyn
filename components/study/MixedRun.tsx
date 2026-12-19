"use client";
import { useState, type ReactNode } from "react";
import type { Card, Deck } from "@/lib/decks/store";
import type { Review } from "@/lib/decks/types";
import { Ask } from "./Ask";

export type Mixed = { deck: Deck; card: Card };
type Props = {
  list: Mixed[]; decks: Deck[]; exit: string;
  /** "right" has every answer so far, this one included. */
  onSave: (now: Mixed, right: boolean[], before: Review | undefined, again: boolean, shaky: boolean) => void;
  /** What shows after the last question. */
  children: (right: boolean[]) => ReactNode;
};

/** Asks questions from several decks in one go. "list" must stay the same from start to end. */
export function MixedRun({ list, decks, exit, onSave, children }: Props) {
  const [right, setRight] = useState<boolean[]>([]);
  const step = right.length, now = list[step];
  if (!now) return children(right);
  const deck = decks.find((d) => d.id === now.deck.id) ?? now.deck;
  return <Ask key={step} deck={deck} card={now.card} step={step} total={list.length} exit={exit}
    onSave={(ok, before, again, shaky) => onSave(now, [...right, ok], before, again, shaky)}
    onNext={(ok) => { setRight([...right, ok]); scrollTo(0, 0); }} />;
}
