import { setSetting } from "@/lib/decks/store";
import { Segments } from "../shared/Segments";

export const ROUNDS = [{ value: 10, label: "10" }, { value: 20, label: "20" }, { value: 0, label: "All" }];

/** How many questions come up at a time. The deck keeps all of them either way (ark, 2026-12-19). */
export const RoundChoice = ({ round }: { round: number }) =>
  <Segments label="Questions per round" showLabel options={ROUNDS} value={round} onChange={(value) => setSetting({ round: value })} />;
