import { loadContent } from "./content";
import { forecast, hintLevel, tick } from "./engine";
import { clock, getStore, isProduction } from "./store";
import type { Message } from "./types";

// Parent operations. Used by the CLI (tools/nds.ts) directly against the local
// store, and by /api/admin against production. Nothing here is reachable from
// the fictional console.

type Args = Record<string, string | undefined>;

export async function runOp(op: string, a: Args = {}): Promise<unknown> {
  const content = loadContent();
  const store = getStore();
  const need = (k: string) => { if (!a[k]) throw new Error(`Missing argument: ${k}`); return a[k]!; };
  const event = () => { const id = need("event"); if (!content.events.some((e) => e.id === id)) throw new Error(`Unknown event ${id}`); return id; };
  const puzzle = () => { const id = need("puzzle"); if (!content.puzzles.some((p) => p.id === id)) throw new Error(`Unknown puzzle ${id}`); return id; };
  const logged = (kind: string, detail: string) => (s: { log: { t: string; kind: string; detail: string }[] }) => { s.log.push({ t: new Date().toISOString(), kind, detail }); };

  switch (op) {
    case "status": {
      const s = await store.mutate((st) => tick(content, st, clock(st)).length > 0);
      return {
        now: clock(s).toISOString(), clockOverride: s.devNow ?? null,
        solved: s.solved, attempts: s.attempts,
        hints: Object.fromEntries(content.puzzles.map((p) => [p.id, `${hintLevel(content, s, p.id)}/${p.hints.length}`])),
        released: s.released, overrides: s.overrides, flags: s.flags, notices: s.dynamic.map((m) => ({ id: m.id, subject: m.subject })),
      };
    }
    case "upcoming": {
      const s = await store.read();
      return forecast(content, s, clock(s));
    }
    case "log": return (await store.read()).log.slice(-60);
    case "release": { const id = event(); await store.mutate((s) => { (s.overrides[id] ??= {}).force = true; delete s.overrides[id].hold; logged("parent", `release ${id}`)(s); tick(content, s, clock(s)); }); return { released: id }; }
    case "hold": { const id = event(); await store.mutate((s) => { (s.overrides[id] ??= {}).hold = true; logged("parent", `hold ${id}`)(s); }); return { held: id }; }
    case "unhold": { const id = event(); await store.mutate((s) => { delete s.overrides[id]?.hold; }); return { unheld: id }; }
    case "approve": { const id = event(); await store.mutate((s) => { (s.overrides[id] ??= {}).approved = true; logged("parent", `approve ${id}`)(s); }); return { approved: id }; }
    case "at": { const id = event(); const at = need("at"); await store.mutate((s) => { (s.overrides[id] ??= {}).at = at; logged("parent", `at ${id} ${at}`)(s); }); return { event: id, at }; }
    case "solve": { const id = puzzle(); await store.mutate((s) => { s.solved[id] ??= clock(s).toISOString(); logged("parent", `solve ${id}`)(s); tick(content, s, clock(s)); }); return { solved: id }; }
    case "hint": {
      const id = puzzle();
      const max = content.puzzles.find((p) => p.id === id)!.hints.length;
      const s = await store.mutate((st) => {
        const cur = hintLevel(content, st, id);
        st.hints[id] = Math.min(max, a.level ? Number(a.level) : cur + 1);
        logged("parent", `hint ${id} -> ${st.hints[id]}`)(st);
      });
      return { puzzle: id, level: `${s.hints[id]}/${max}` };
    }
    case "unlock": { const m = need("module"); await store.mutate((s) => { s.flags[`unlock.${m}`] = true; logged("parent", `unlock ${m}`)(s); }); return { unlocked: m }; }
    case "lock": { const m = need("module"); await store.mutate((s) => { delete s.flags[`unlock.${m}`]; }); return { locked: m }; }
    case "notice": {
      const msg: Message = {
        id: `dyn-${Date.now().toString(36)}`,
        kind: (a.kind as Message["kind"]) ?? "notice",
        board: a.board ?? "General", from: need("from"), subject: need("subject"), body: need("body"),
        level: a.level as Message["level"], when: a.when, to: a.to,
      };
      await store.mutate((s) => {
        // Stored with an absolute instant; rendered in facility time.
        (msg as Message & { ts: string }).ts = (a.ts ? new Date(a.ts) : clock(s)).toISOString();
        s.dynamic.push(msg);
        logged("parent", `notice ${msg.id}`)(s);
      });
      return { added: msg.id };
    }
    case "unnotice": { const id = need("id"); await store.mutate((s) => { s.dynamic = s.dynamic.filter((m) => m.id !== id); }); return { removed: id }; }
    case "clock": {
      if (isProduction()) throw new Error("The clock cannot be overridden in production.");
      await store.mutate((s) => { if (a.now) s.devNow = new Date(a.now).toISOString(); else delete s.devNow; });
      return { now: a.now ?? "real time" };
    }
    case "unsolve": {
      if (isProduction()) throw new Error("Not available in production.");
      const id = puzzle(); await store.mutate((s) => { delete s.solved[id]; delete s.attempts[id]; }); return { unsolved: id };
    }
    case "reset": {
      if (isProduction()) throw new Error("Refusing to reset production state.");
      await store.reset(); return { reset: true };
    }
    default: throw new Error(`Unknown operation: ${op}`);
  }
}
