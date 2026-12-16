const paths = {
  decks: <><rect x="3" y="8" width="14" height="12" rx="3" /><path d="M7 4h11a3 3 0 0 1 3 3v9" /></>,
  settings: <><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" /><circle cx="12" cy="12" r="3" /></>,
  bell: <><path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z" /><path d="M10 21h4" /></>,
  flame: <path d="M12 3c.5 3.5 5.5 5.5 5.5 11a5.5 5.5 0 0 1-11 0c0-2 .9-3.500 2-4.500.3 1.500 1 2.200 1.800 2.500C10 9 10.500 5.500 12 3z" />,
  down: <path d="M6 9l6 6 6-6" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  add: <path d="M12 5v14M5 12h14" />,
  study: <path d="M8 5l11 7-11 7z" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  next: <path d="M9 5l7 7-7 7" />,
  sound: <><path d="M4 9.5v5h3.5l4.500 4v-13l-4.500 4z" /><path d="M15.5 9.5a3.5 3.5 0 0 1 0 5M18 7a7 7 0 0 1 0 10" /></>,
  music: <><circle cx="7" cy="18" r="2.5" /><circle cx="17" cy="16" r="2.5" /><path d="M9.5 18V6l10-2v12" /></>,
  haptics: <><rect x="8" y="4" width="8" height="16" rx="2" /><path d="M4.5 8.5v7M19.5 8.5v7" /></>,
  moon: <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z" />,
  quiet: <><path d="M8.5 6.200A6 6 0 0 1 18 11v4M6 11v5l-1.5 2H17" /><path d="M10 21h4M4 4l16 16" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M4 7.5l8 6 8-6" /></>,
  public: <><path d="M5 5a14 14 0 0 1 14 14M5 11a8 8 0 0 1 8 8" /><circle cx="6" cy="18" r="1" /></>,
  font: <><path d="M3 18L8 6l5 12M4.7 14h6.6" /><path d="M14.5 18l3-7 3 7M15.5 16h4" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8v.01" /></>,
  key: <><circle cx="8" cy="15" r="4.5" /><path d="M11.5 11.5L20 3M16 7l3 3" /></>,
  backup: <><path d="M12 4v11M7.5 10.5L12 15l4.5-4.5" /><path d="M4 16v2a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-2" /></>,
  out: <><path d="M10 4H7a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h3" /><path d="M9 12h11M16.5 8.5L20 12l-3.5 3.5" /></>,
};
export type IconName = keyof typeof paths;

export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

export type Mood = "adelyn" | "dancing" | "impressed" | "pout" | "sleeping";
export function Buddy({ mood, size }: { mood: Mood; size: number }) {
  return <img className="buddy" src={`/icons/${mood}.webp`} alt="" style={{ height: size }} />;
}
