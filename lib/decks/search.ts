import { simple } from "../calendar/search.ts";
import type { Card, Deck } from "./types.ts";

/** Questions with every word somewhere in them. Ones with it in the answer come first, then in the question, then in the lesson line. */
export function searchCards(decks: Deck[], query: string) {
  const words = simple(query).split(/\s+/).filter(Boolean);
  if (!words.length) return { decks: [], cards: [] };
  const has = (text: string) => { const plain = simple(text); return words.every((w) => plain.includes(w)); };
  const cards: { deck: Deck; card: Card; rank: number }[] = [];
  for (const deck of decks) for (const card of deck.questions) {
    const answers = [card.answer, ...card.accepted].join(" ");
    const rank = has(answers) ? 0 : has(card.question) ? 1 : has(`${answers} ${card.question} ${card.quote}`) ? 2 : -1;
    if (rank >= 0) cards.push({ deck, card, rank });
  }
  return { decks: decks.filter((d) => has(`${d.name} ${d.subject ?? ""}`)), cards: cards.sort((a, b) => a.rank - b.rank) };
}
