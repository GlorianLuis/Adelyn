import type { ReactNode } from "react";
import type { Card } from "@/lib/decks/store";
import { Icon } from "../shared/icons";
import "./styles/card-row.css";

/** A question that opens to show its answer and the lesson line it came from. "children" are its buttons. */
export function CardRow({ card, note, children }: { card: Card; note: string; children?: ReactNode }) {
  return (
    <details className="card-row">
      <summary><span><strong>{card.question}</strong><span className="muted small">{note}</span></span><Icon name="down" size={20} /></summary>
      <p><strong>{card.answer}</strong></p>
      <blockquote>{card.quote}</blockquote>
      {children && <div className="card-row-actions">{children}</div>}
    </details>
  );
}
