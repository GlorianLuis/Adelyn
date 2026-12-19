/** What one device did in a day: answers given, how many were right, and seconds of focus time. */
export type DayLog = { n: number; right: number; focus: number };
/** By day, then by device, so two devices' numbers can be added up. */
export type Log = Record<string, Record<string, DayLog>>;

export const NOTHING: DayLog = { n: 0, right: 0, focus: 0 };

export function addToLog(log: Log, day: string, device: string, more: Partial<DayLog>): Log {
  const now = log[day]?.[device] ?? NOTHING;
  return { ...log, [day]: { ...log[day], [device]: { n: now.n + (more.n ?? 0), right: now.right + (more.right ?? 0), focus: now.focus + (more.focus ?? 0) } } };
}

export function dayTotal(log: Log, day: string): DayLog {
  return Object.values(log[day] ?? {}).reduce((sum, d) => ({ n: sum.n + d.n, right: sum.right + d.right, focus: sum.focus + d.focus }), NOTHING);
}

/** A device's numbers only ever go up, so the bigger one is the newer one. */
export function joinLogs(a: Log, b: Log): Log {
  const out: Log = {};
  for (const day of [...new Set([...Object.keys(a), ...Object.keys(b)])].sort()) {
    out[day] = {};
    for (const device of [...new Set([...Object.keys(a[day] ?? {}), ...Object.keys(b[day] ?? {})])].sort()) {
      const x = a[day]?.[device] ?? NOTHING, y = b[day]?.[device] ?? NOTHING;
      out[day][device] = { n: Math.max(x.n, y.n), right: Math.max(x.right, y.right), focus: Math.max(x.focus, y.focus) };
    }
  }
  return out;
}

export function isLog(v: unknown): v is Log {
  return !!v && typeof v === "object" && Object.entries(v).every(([day, devices]) => /^\d{4}-\d\d-\d\d$/.test(day) && !!devices && typeof devices === "object"
    && Object.values(devices as Record<string, DayLog>).every((d) => [d?.n, d?.right, d?.focus].every(Number.isFinite)));
}

/** Such as "45 min" or "2 h 5 min". */
export function durationText(seconds: number) {
  const total = Math.floor(seconds / 60), h = Math.floor(total / 60), m = total % 60;
  return h ? `${h} h${m ? ` ${m} min` : ""}` : `${m} min`;
}
