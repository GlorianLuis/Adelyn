export type Style = "both" | "choice" | "typed";

export type Question = {
  kind: "choice" | "typed";
  question: string;
  answer: string;
  /** Other spellings that also count for typed answers. */
  accepted: string[];
  /** Wrong options, only for multiple choice. */
  wrong: string[];
  /** The exact line of the lesson the question comes from. */
  quote: string;
};
