/** Cuts a lesson line into parts, so the answer in it can be marked. Odd parts are the answer. */
export function splitByAnswer(line: string, answer: string) {
  const words = answer.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/['‘’]/g, "['‘’]").replace(/["“”]/g, '["“”]').replace(/[-‐-―]/g, "[-‐-―]").replace(/\s+/g, "\\s+");
  return words ? line.split(new RegExp(`(?<![\\p{L}\\p{N}])(${words})(?![\\p{L}\\p{N}])`, "giu")) : [line];
}
