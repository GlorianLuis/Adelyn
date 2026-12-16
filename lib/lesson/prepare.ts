import type { Picture } from "./office";

/** Vercel refuses requests over 4.5 MB, so everything sent has to fit in this. */
const ROOM = 4 * 1024 * 1024;
const MAX_PICTURES = 20;
/** Anything smaller is nearly always a logo, bullet or line. */
const MIN_PICTURE = 12 * 1024;

export const ACCEPTS = ".pdf,.docx,.pptx,.txt,.md,image/png,image/jpeg,image/webp";
export type Prepared = { text: string; files: File[]; skipped: boolean };

/** Shrinks a photo to a size that is still easy to read. */
async function shrink(source: Blob, name: string) {
  const image = await createImageBitmap(source);
  const scale = Math.min(1, 1800 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const pen = canvas.getContext("2d")!;
  pen.fillStyle = "#fff";
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.8));
  if (!blob) throw new Error("picture");
  return new File([blob], `${name}.jpg`, { type: "image/jpeg" });
}

/** Reads files on the device where possible, so a big PowerPoint never has to be uploaded. */
export async function prepare(chosen: File[]): Promise<Prepared> {
  const texts: string[] = [], files: File[] = [];
  const pictures: (Picture | File)[] = [];
  let room = ROOM, skipped = false;

  for (const file of chosen) {
    const type = /\.(\w+)$/.exec(file.name)?.[1].toLowerCase() ?? "";
    const problem = (message: string) => new Error(`${file.name} ${message}`);
    if (type === "doc" || type === "ppt") throw problem(`is an older format. Save it as .${type}x, then try again.`);
    if (type === "txt" || type === "md") texts.push(await file.text());
    else if (type === "docx" || type === "pptx") {
      const { readOffice } = await import("./office");
      try {
        const read = readOffice(new Uint8Array(await file.arrayBuffer()));
        texts.push(read.text);
        pictures.push(...read.pictures.filter((p) => p.bytes.length >= MIN_PICTURE));
      } catch { throw problem("couldn’t be opened. Save it again or turn it into a PDF."); }
    } else if (type === "pdf") {
      if (file.size <= room) { files.push(file); room -= file.size; continue; }
      // Too big to send, so only its text is used.
      let text = "";
      try {
        const { extractText, getDocumentProxy } = await import("unpdf");
        text = (await extractText(await getDocumentProxy(new Uint8Array(await file.arrayBuffer())), { mergePages: true })).text.trim();
      } catch { throw problem("couldn’t be opened. It may be damaged or locked with a password."); }
      if (text.length < 80) throw problem("is a scan over the 4 MB limit. Split it, or add photos of the pages.");
      texts.push(text);
      skipped = true;
    } else if (/^(png|jpe?g|webp)$/.test(type)) pictures.push(file);
    else throw problem("can’t be used. Try a PDF, Word, PowerPoint, photo or text file.");
  }

  for (const [i, picture] of pictures.entries()) {
    const chosenPhoto = picture instanceof File;
    try {
      const small = await shrink(chosenPhoto ? picture : new Blob([picture.bytes as BlobPart]), `picture-${i + 1}`);
      if (i >= MAX_PICTURES || small.size > room) { skipped = true; continue; }
      files.push(small);
      room -= small.size;
    } catch {
      if (chosenPhoto) throw new Error(`${picture.name} couldn’t be opened. Try another photo.`);
      skipped = true;
    }
  }
  return { text: texts.map((t) => t.trim()).filter(Boolean).join("\n\n"), files, skipped };
}
