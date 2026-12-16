import { strFromU8, unzipSync } from "fflate";

export type Picture = { name: string; bytes: Uint8Array };
const PICTURE = /^(word|ppt)\/media\/.+\.(png|jpe?g|webp)$/i;
const MAX_XML = 40 * 1024 * 1024;

const entities: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const decode = (text: string) => text.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (all, code: string) =>
  code[0] !== "#" ? entities[code] ?? all : String.fromCodePoint(code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : Number(code.slice(1))));

const runs = (xml: string) => [...xml.matchAll(/<[wa]:t(?:\s[^>]*)?>([^<]*)<\/[wa]:t>|<[wa]:(?:tab|br|cr)\b[^>]*\/>/g)].map((m) => m[1] ?? " ").join("");

/** Pulls the words out of Word or PowerPoint XML, one paragraph or table row per line. */
export function xmlText(xml: string) {
  const clean = xml
    // Older-version copies of text boxes, and slide numbers, would repeat or add noise.
    .replace(/<mc:Fallback>[\s\S]*?<\/mc:Fallback>/g, "").replace(/<a:fld\b[\s\S]*?<\/a:fld>/g, "")
    // Keep each table row on one line, so a term stays next to its meaning.
    .replace(/<([wa]):tr\b[\s\S]*?<\/\1:tr>/g, (row, p: string) => {
      const cells = row.split(`</${p}:tc>`).map((cell) => cell.split(`</${p}:p>`).map((x) => runs(x).trim()).filter(Boolean).join(" ")).filter(Boolean);
      return `<${p}:p><${p}:t>${cells.join(" | ")}</${p}:t></${p}:p>`;
    });
  return clean.split(/<\/[wa]:p>/).map((p) => decode(runs(p)).replace(/\s+/g, " ").trim()).filter(Boolean).join("\n");
}

/** Reads a .docx or .pptx. Throws when the file is neither. */
export function readOffice(bytes: Uint8Array) {
  let size = 0;
  const files = unzipSync(bytes, { filter: (f) => {
    if (!/\.(xml|rels)$/.test(f.name) && !PICTURE.test(f.name)) return false;
    size += f.originalSize;
    if (size > MAX_XML * 4 || (f.name.endsWith(".xml") && f.originalSize > MAX_XML)) throw new Error("too big");
    return true;
  } });
  const xml = (name: string) => (files[name] ? strFromU8(files[name]) : "");
  const links = (name: string) => Object.fromEntries([...xml(name).matchAll(/<Relationship\b[^>]*>/g)].map(([tag]) =>
    [/\bId="([^"]+)"/.exec(tag)?.[1] ?? "", /\bTarget="([^"]+)"/.exec(tag)?.[1] ?? ""]));

  let text: string;
  if (files["word/document.xml"]) {
    text = ["word/document.xml", "word/footnotes.xml", "word/endnotes.xml"].map((n) => xmlText(xml(n))).filter(Boolean).join("\n");
  } else if (files["ppt/presentation.xml"]) {
    const targets = links("ppt/_rels/presentation.xml.rels");
    const slides = [...xml("ppt/presentation.xml").matchAll(/<p:sldId\b[^>]*\br:id="([^"]+)"/g)].map((m) => targets[m[1]]?.replace(/^\/?(ppt\/)?/, "")).filter(Boolean);
    text = slides.map((slide) => {
      const notes = Object.values(links(`ppt/${slide.replace("slides/", "slides/_rels/")}.rels`)).find((t) => t.includes("notesSlide"));
      return [xmlText(xml(`ppt/${slide}`)), notes && xmlText(xml(`ppt/notesSlides/${notes.split("/").pop()}`))].filter(Boolean).join("\n");
    }).filter(Boolean).join("\n\n");
  } else throw new Error("not an office file");

  const pictures: Picture[] = Object.entries(files).filter(([name]) => PICTURE.test(name)).map(([name, data]) => ({ name, bytes: data }));
  return { text, pictures };
}
