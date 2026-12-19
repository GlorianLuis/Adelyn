type Art = { back?: string; body: string; lines?: string };

const BELL = "M6 16.2V11a6 6 0 0 1 12 0v5.2l1.5 1.9a.6.6 0 0 1-.5.9H5a.6.6 0 0 1-.5-.9z";
/* Dark outlines over a yellow shape that sits a little off, like a printed sticker (ark, 2026-12-18).
   "back" is a second shape behind the body, and "lines" have no yellow under them. */
const stickers = {
  decks: { back: "M10 3.5h8a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3h-8a3 3 0 0 1-3-3v-7a3 3 0 0 1 3-3z", body: "M6 8h8a3 3 0 0 1 3 3v6.5a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V11a3 3 0 0 1 3-3z", lines: "M6.8 12.5h6.4M6.8 16h3.8" },
  study: { body: "M7 5.4v13.2a1.5 1.5 0 0 0 2.3 1.27l10.3-6.6a1.5 1.5 0 0 0 0-2.54L9.3 4.13A1.5 1.5 0 0 0 7 5.4z" },
  mistakes: { body: "M7 3h10a2.5 2.5 0 0 1 2.5 2.5v14.3a.8.8 0 0 1-1.2.7L12 17.2l-6.3 3.3a.8.8 0 0 1-1.2-.7V5.5A2.5 2.5 0 0 1 7 3z", lines: "M9.5 7.3l5 5M14.5 7.3l-5 5" },
  exam: { body: "M7 4.5h10A2.5 2.5 0 0 1 19.5 7v11.5A2.5 2.5 0 0 1 17 21H7a2.5 2.5 0 0 1-2.5-2.5V7A2.5 2.5 0 0 1 7 4.5z", lines: "M9 4.5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 4.5V6H9zM8.8 13.6l2.2 2.2 4.4-4.6" },
  progress: { body: "M4.9 13.5h2a1.3 1.3 0 0 1 1.3 1.3v4.4a1.3 1.3 0 0 1-1.3 1.3h-2a1.3 1.3 0 0 1-1.3-1.3v-4.4a1.3 1.3 0 0 1 1.3-1.3zM11 8.5h2a1.3 1.3 0 0 1 1.3 1.3v9.4a1.3 1.3 0 0 1-1.3 1.3h-2a1.3 1.3 0 0 1-1.3-1.3V9.8A1.3 1.3 0 0 1 11 8.5zM17.1 3.5h2a1.3 1.3 0 0 1 1.3 1.3v14.4a1.3 1.3 0 0 1-1.3 1.3h-2a1.3 1.3 0 0 1-1.3-1.3V4.8a1.3 1.3 0 0 1 1.3-1.3z" },
  add: { body: "M9 3.5h6A5.5 5.5 0 0 1 20.5 9v6a5.5 5.5 0 0 1-5.5 5.5H9A5.5 5.5 0 0 1 3.5 15V9A5.5 5.5 0 0 1 9 3.5z", lines: "M12 8v8M8 12h8" },
  calendar: { body: "M6.5 5h11a3 3 0 0 1 3 3v9.5a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3z", lines: "M3.5 10h17M8 3v4M16 3v4M8 14h.1M12 14h.1M16 14h.1M8 17h.1M12 17h.1" },
  timer: { body: "M12 5.5a8 8 0 1 0 0 16a8 8 0 1 0 0-16z", lines: "M12 9.5v4l2.6 1.8M9.5 2.5h5M12 2.5v3M18.6 5.4l1.6 1.6" },
  flame: { body: "M12.8 2.2c.5 4 6.2 6 6.2 11.8a7 7 0 0 1-14 0c0-2.7 1.2-4.6 2.8-5.9.2 1.5.8 2.4 1.7 2.8 0-3.5 1-6.4 3.3-8.7z", lines: "M12 18.3c-1.5 0-2.6-1-2.6-2.4 0-1.3 1.3-2 2.1-3.3 1.3.9 3.1 1.9 3.1 3.3 0 1.4-1.1 2.4-2.6 2.4z" },
  bell: { body: BELL, lines: "M9 11.5a3 3 0 0 1 2.6-3M10 21.5h4" },
  quiet: { body: BELL, lines: "M10 21.5h4M4 3.5l16 17" },
  settings: { body: "M10.16 5.14L10.45 2.73L13.55 2.73L13.84 5.14L15.55 5.85L17.46 4.35L19.65 6.54L18.15 8.45L18.86 10.16L21.27 10.45L21.27 13.55L18.86 13.84L18.15 15.55L19.65 17.46L17.46 19.65L15.55 18.15L13.84 18.86L13.55 21.27L10.45 21.27L10.16 18.86L8.45 18.15L6.54 19.65L4.35 17.46L5.85 15.55L5.14 13.84L2.73 13.55L2.73 10.45L5.14 10.16L5.85 8.45L4.35 6.54L6.54 4.35L8.45 5.85z", lines: "M12 9.3a2.7 2.7 0 1 0 0 5.4a2.7 2.7 0 1 0 0-5.4z" },
  sound: { body: "M3.5 10.4v3.2A1.4 1.4 0 0 0 4.9 15h2.3l3.7 3.3a.9.9 0 0 0 1.5-.7V6.4a.9.9 0 0 0-1.5-.7L7.2 9H4.9a1.4 1.4 0 0 0-1.4 1.4z", lines: "M15.8 9.3a4 4 0 0 1 0 5.4M18.4 6.8a7.5 7.5 0 0 1 0 10.4" },
  haptics: { body: "M10 3h4a2.5 2.5 0 0 1 2.5 2.5v13A2.5 2.5 0 0 1 14 21h-4a2.5 2.5 0 0 1-2.5-2.5v-13A2.5 2.5 0 0 1 10 3z", lines: "M11 17.8h2M4.2 8.5v7M1.8 10.5v3M19.8 8.5v7M22.2 10.5v3" },
  moon: { body: "M20.2 14.6A8.6 8.6 0 1 1 9.6 3.7a.6.6 0 0 1 .8.8 7.3 7.3 0 0 0 9.3 9.3.6.6 0 0 1 .5.8z", lines: "M17 4.2v3.6M15.2 6h3.6" },
  font: { body: "M8 4h8a4.5 4.5 0 0 1 4.5 4.5v7A4.5 4.5 0 0 1 16 20H8a4.5 4.5 0 0 1-4.5-4.5v-7A4.5 4.5 0 0 1 8 4z", lines: "M8.3 16.2L12 7.8l3.7 8.4M9.7 13.3h4.6" },
  account: { body: "M12 3.2a4.3 4.3 0 1 0 0 8.6a4.3 4.3 0 1 0 0-8.6zM4.8 20.8a.9.9 0 0 1-.9-1C4.4 16.2 7.8 14 12 14s7.6 2.2 8.1 5.8a.9.9 0 0 1-.9 1z" },
  key: { body: "M8 10.2a5 5 0 1 0 0 10a5 5 0 1 0 0-10z", lines: "M7.2 15.9v.1M11.7 11.7L20 3.4M16.2 7.2l3 3M13.8 9.6l1.8 1.8" },
  backup: { body: "M7.3 19.5a4.8 4.8 0 0 1-.7-9.55 6 6 0 0 1 11.5 1.15A4.25 4.25 0 0 1 17.4 19.5z", lines: "M12 10.8v5.4M9.7 14.1l2.3 2.3 2.3-2.3" },
  out: { body: "M7 3.5h4.5A2.5 2.5 0 0 1 14 6v12a2.5 2.5 0 0 1-2.5 2.5H7A2.5 2.5 0 0 1 4.5 18V6A2.5 2.5 0 0 1 7 3.5z", lines: "M11 12h10M17.8 8.6L21.2 12l-3.4 3.4" },
} satisfies Record<string, Art>;
/* Small marks inside controls stay plain lines. */
const marks = { down: "M6 9l6 6 6-6", close: "M6 6l12 12M18 6L6 18", check: "M5 12.5l4.5 4.5L19 7.5", next: "M9 5l7 7-7 7", prev: "M15 5l-7 7 7 7", plus: "M12 5v14M5 12h14", snow: "M12 2.5v19M3.8 7.2l16.4 9.6M20.2 7.2l-16.4 9.6M9.4 3.9L12.0 6.5L14.6 3.9M17.7 5.7L16.8 9.2L20.3 10.2M20.3 13.8L16.8 14.7L17.7 18.3M14.6 20.1L12.0 17.5L9.4 20.1M6.3 18.3L7.2 14.8L3.7 13.8M3.7 10.2L7.2 9.2L6.3 5.7", search: "M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13zM15.3 15.3L20 20" };
export type IconName = keyof typeof stickers | keyof typeof marks;

export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  const art: Art | undefined = name in stickers ? stickers[name as keyof typeof stickers] : undefined;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={art ? 1.7 : 2} strokeLinecap="round" strokeLinejoin="round" overflow="visible" aria-hidden="true">
      {art ? <>
        <path className="icon-fill" stroke="none" transform="translate(1.5 1.4)" fillRule="nonzero" d={(art.back ?? "") + art.body} />
        {art.back && <path d={art.back} />}
        <path className={art.back ? "icon-front" : undefined} d={art.body} />
        {art.lines && <path d={art.lines} />}
      </> : <path d={marks[name as keyof typeof marks]} />}
    </svg>
  );
}

export type Mood = "adelyn" | "dancing" | "impressed" | "pout" | "sleeping";
export function Buddy({ mood, size }: { mood: Mood; size: number }) {
  return <img className="buddy" src={`/icons/${mood}.webp`} alt="" style={{ height: size }} />;
}
