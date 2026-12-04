// Parent command line. Local by default; set NDS_URL and NDS_PARENT_TOKEN to act on production.
//   npm run nds -- status
//   npm run nds -- hint ep1.restore
// See docs/OPERATIONS.md.
import { runOp } from "../src/lib/ops";

const [cmd, ...rest] = process.argv.slice(2);
const flags: Record<string, string> = {};
const pos: string[] = [];
for (let i = 0; i < rest.length; i++) {
  if (rest[i].startsWith("--")) flags[rest[i].slice(2)] = rest[i + 1] && !rest[i + 1].startsWith("--") ? rest[++i] : "true";
  else pos.push(rest[i]);
}

const HELP = `nds <command>
  status                         progress: solved puzzles, attempts, hint levels, released events
  upcoming                       events not yet released, what blocks them, and when they are due
  log                            recent engine and parent activity
  release <event>                release an event now, whatever its conditions
  hold <event> | unhold <event>  stop an event from releasing | let it go again
  approve <event>                approve an event that waits for parent approval
  at <event> "2026-12-09T07:00"  override an event's calendar time (America/New_York)
  solve <puzzle>                 mark a puzzle solved (unlocks what depends on it)
  hint <puzzle> [level]          release the next hint (or a specific level)
  unlock <module> | lock <module>
  notice --from "D. Purdy" --subject "..." --body "..." [--board Receiving] [--kind notice|alert|ticket|mail|handover] [--level warn|crit] [--when event]
  unnotice <id>
  clock "2026-12-09T08:00-05:00" | clock        (not production) set or clear the pretend time
  unsolve <puzzle> | reset                      (not production)
Remote: NDS_URL=https://... NDS_PARENT_TOKEN=... npm run nds -- status`;

const ARG: Record<string, string[]> = {
  release: ["event"], hold: ["event"], unhold: ["event"], approve: ["event"], at: ["event", "at"],
  solve: ["puzzle"], unsolve: ["puzzle"], hint: ["puzzle", "level"], unlock: ["module"], lock: ["module"], unnotice: ["id"], clock: ["now"],
};

async function main() {
  if (!cmd || cmd === "help") return console.log(HELP);
  const args: Record<string, string> = { ...flags };
  (ARG[cmd] ?? []).forEach((k, i) => { if (pos[i] !== undefined) args[k] = pos[i]; });
  let result: unknown;
  const url = process.env.NDS_URL;
  if (url) {
    const res = await fetch(`${url.replace(/\/$/, "")}/api/admin`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.NDS_PARENT_TOKEN ?? ""}` },
      body: JSON.stringify({ op: cmd, args }),
    });
    if (res.status === 404) throw new Error("Refused. Check NDS_URL and NDS_PARENT_TOKEN.");
    const j = (await res.json()) as { ok: boolean; result?: unknown; error?: string };
    if (!j.ok) throw new Error(j.error);
    result = j.result;
  } else result = await runOp(cmd, args);
  if (cmd === "upcoming") {
    for (const e of result as { id: string; note?: string; eta: string | null; blockers: string[] }[]) {
      const when = e.eta ? new Date(e.eta).toLocaleString("en-US", { timeZone: "America/New_York", dateStyle: "medium", timeStyle: "short" }) + " ET" : `blocked: ${e.blockers.join(", ")}`;
      console.log(`${e.id.padEnd(16)} ${when}\n${" ".repeat(17)}${e.note ?? ""}`);
    }
  } else console.log(JSON.stringify(result, null, 2));
}
main().catch((e) => { console.error(`nds: ${(e as Error).message}`); process.exit(1); });
