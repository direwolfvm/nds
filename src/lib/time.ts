// Time helpers. Release schedule runs on America/New_York; the facility
// displays its own local time.

export const NY = "America/New_York";

function tzOffsetMs(utc: Date, tz: string): number {
  const f = new Intl.DateTimeFormat("en-US", {
    timeZone: tz, hourCycle: "h23",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  });
  const p: Record<string, number> = {};
  for (const part of f.formatToParts(utc)) if (part.type !== "literal") p[part.type] = Number(part.value);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(utc.getTime() / 1000) * 1000;
}

/** Parse "2026-12-04T06:00" as wall-clock time in tz. Strings with Z/offset parse as-is. */
export function parseZoned(s: string, tz: string): Date {
  if (/[zZ]$|[+-]\d\d:?\d\d$/.test(s)) return new Date(s);
  const m = /^(\d{4})-(\d\d)-(\d\d)(?:[T ](\d\d):(\d\d)(?::(\d\d))?)?$/.exec(s.trim());
  if (!m) throw new Error(`Bad time: ${s}`);
  const guess = Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] ?? 0), +(m[5] ?? 0), +(m[6] ?? 0));
  let t = guess - tzOffsetMs(new Date(guess), tz);
  t = guess - tzOffsetMs(new Date(t), tz);
  return new Date(t);
}

export function parts(d: Date, tz: string) {
  const f = new Intl.DateTimeFormat("en-GB", {
    timeZone: tz, hourCycle: "h23", weekday: "short",
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
  });
  const p: Record<string, string> = {};
  for (const part of f.formatToParts(d)) p[part.type] = part.value;
  return p;
}

const MON = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

/** "04 DEC 2026 16:42" */
export function fmt(d: Date, tz: string, opts: { date?: boolean; time?: boolean; seconds?: boolean } = {}): string {
  const p = parts(d, tz);
  const date = `${p.day} ${MON[+p.month - 1]} ${p.year}`;
  const time = `${p.hour}:${p.minute}${opts.seconds ? ":" + p.second : ""}`;
  if (opts.date === false) return time;
  if (opts.time === false) return date;
  return `${date} ${time}`;
}

/** "18h", "30m", "2d", "90s" */
export function durationMs(s: string): number {
  const m = /^(-?\d+(?:\.\d+)?)\s*([smhd])$/.exec(s.trim());
  if (!m) throw new Error(`Bad duration: ${s}`);
  return +m[1] * { s: 1e3, m: 6e4, h: 36e5, d: 864e5 }[m[2] as "s" | "m" | "h" | "d"];
}

/** First instant strictly after `from` when the wall clock in tz reads hh:mm. */
export function nextTimeOfDay(from: Date, hhmm: string, tz: string): Date {
  const p = parts(from, tz);
  const base = `${p.year}-${p.month}-${p.day}T${hhmm}`;
  let t = parseZoned(base, tz);
  if (t.getTime() <= from.getTime()) {
    const next = new Date(Date.UTC(+p.year, +p.month - 1, +p.day + 1));
    const iso = next.toISOString().slice(0, 10);
    t = parseZoned(`${iso}T${hhmm}`, tz);
  }
  return t;
}

/** Delay spec: "18h" or "next 07:00" (New York) or "next 07:00 +1d". */
export function applyDelay(from: Date, spec: string): Date {
  const m = /^next\s+(\d\d:\d\d)(?:\s*\+\s*(\d+)d)?$/.exec(spec.trim());
  if (m) {
    const t = nextTimeOfDay(from, m[1], NY);
    if (!m[2]) return t;
    const p = parts(t, NY);
    const d = new Date(Date.UTC(+p.year, +p.month - 1, +p.day + +m[2])).toISOString().slice(0, 10);
    return parseZoned(`${d}T${m[1]}`, NY);
  }
  return new Date(from.getTime() + durationMs(spec));
}
