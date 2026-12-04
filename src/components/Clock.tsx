"use client";
import { useEffect, useState } from "react";

const MON = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

function render(ms: number, tz: string, seconds: boolean) {
  const p: Record<string, string> = {};
  for (const x of new Intl.DateTimeFormat("en-GB", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(new Date(ms))) p[x.type] = x.value;
  return `${p.day} ${MON[+p.month - 1]} ${p.year} ${p.hour}:${p.minute}${seconds ? ":" + p.second : ""}`;
}

/** Station clock. Starts from the server's idea of "now" so rehearsals with an overridden clock look right. */
export function Clock({ start, tz, seconds = true }: { start: number; tz: string; seconds?: boolean }) {
  const [ms, setMs] = useState(start);
  useEffect(() => {
    const skew = start - Date.now();
    const id = setInterval(() => setMs(Date.now() + skew), 1000);
    return () => clearInterval(id);
  }, [start]);
  return <span suppressHydrationWarning>{render(ms, tz, seconds)}</span>;
}
