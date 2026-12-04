import type { Content, Gate, NarrativeEvent, State } from "./types";
import { NY, applyDelay, durationMs, parseZoned } from "./time";

// The narrative engine. Pure functions over (content, state, now).
//
// An event is released once every condition holds: its calendar time has
// passed, the events it follows are released, its puzzles are solved, any
// relative delay has elapsed, and (if asked for) the parent has approved it.
// The release time recorded is the moment the last condition became true,
// not the moment someone happened to load a page, so a late puzzle solve
// shifts the follow-ups without reordering them.

function readyAt(e: NarrativeEvent, state: State, now: Date): Date | null {
  const ov = state.overrides[e.id];
  if (ov?.hold) return null;
  if (ov?.force) return now;
  let t = 0;
  const at = ov?.at ?? e.at;
  if (at) t = parseZoned(at, NY).getTime();
  let dep = 0;
  for (const id of e.after ?? []) {
    const r = state.released[id];
    if (!r) return null;
    dep = Math.max(dep, Date.parse(r));
  }
  for (const id of e.puzzles ?? []) {
    const s = state.solved[id];
    if (!s) return null;
    dep = Math.max(dep, Date.parse(s));
  }
  if (e.delay && dep) dep = applyDelay(new Date(dep), e.delay).getTime();
  t = Math.max(t, dep);
  if (e.approval && !ov?.approved) return null;
  if (t > now.getTime()) return null;
  return new Date(t || now.getTime());
}

/** Releases every event that is due. Idempotent; returns ids released by this call. */
export function tick(content: Content, state: State, now: Date): string[] {
  const fired: string[] = [];
  for (let changed = true; changed; ) {
    changed = false;
    for (const e of content.events) {
      if (state.released[e.id]) continue;
      const t = readyAt(e, state, now);
      if (!t) continue;
      state.released[e.id] = t.toISOString();
      state.log.push({ t: now.toISOString(), kind: "release", detail: e.id });
      fired.push(e.id);
      changed = true;
    }
  }
  if (state.log.length > 400) state.log.splice(0, state.log.length - 400);
  return fired;
}

/** When would this event release, given the present state? For `nds upcoming`. */
export function forecast(content: Content, state: State, now: Date) {
  return content.events.filter((e) => !state.released[e.id]).map((e) => {
    const ov = state.overrides[e.id];
    const blockers: string[] = [];
    if (ov?.hold) blockers.push("held by parent");
    for (const id of e.after ?? []) if (!state.released[id]) blockers.push(`after ${id}`);
    for (const id of e.puzzles ?? []) if (!state.solved[id]) blockers.push(`puzzle ${id}`);
    if (e.approval && !ov?.approved) blockers.push("needs approval");
    let eta: string | null = null;
    if (!blockers.length) {
      const far = new Date(now.getTime() + 400 * 864e5);
      eta = readyAt(e, state, far)?.toISOString() ?? null;
    }
    const at = ov?.at ?? e.at;
    return { id: e.id, note: e.note, at, delay: e.delay, blockers, eta };
  });
}

export const isReleased = (state: State, id?: string) => !id || !!state.released[id];

export function visible(state: State, g: Gate): boolean {
  if (g.when && !state.released[g.when]) return false;
  if (g.until && state.released[g.until]) return false;
  return true;
}

/** Last visible entry of a staged list. */
export function stage<T extends Gate>(state: State, list: T[]): T | undefined {
  let hit: T | undefined;
  for (const s of list) if (visible(state, s)) hit = s;
  return hit;
}

/** Timestamp of a record: absolute facility-local `ts`, or `rel` offset from its gating event. */
export function recordTime(state: State, tz: string, r: Gate & { ts?: string; rel?: string }, fallback?: Date): Date {
  if (r.ts) return parseZoned(r.ts, tz);
  const base = r.when && state.released[r.when] ? new Date(state.released[r.when]) : fallback ?? new Date(0);
  return r.rel ? new Date(base.getTime() + durationMs(r.rel.replace(/^\+/, ""))) : base;
}

/** Flags set by released events (in release order), then manual flags on top. */
export function flags(content: Content, state: State): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  const done = content.events.filter((e) => state.released[e.id] && e.set)
    .sort((a, b) => state.released[a.id].localeCompare(state.released[b.id]));
  for (const e of done) Object.assign(out, e.set);
  return Object.assign(out, state.flags);
}

export function moduleOpen(content: Content, state: State, id: string): boolean {
  const m = content.modules.find((x) => x.id === id);
  if (!m) return false;
  if (state.flags[`unlock.${id}`]) return true;
  if (m.open === "never") return false;
  return isReleased(state, m.open);
}

// ---- puzzles ---------------------------------------------------------------

export function normalize(s: string): string {
  return s.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export interface Verdict { ok: boolean; text: string }

export function check(content: Content, puzzleId: string, input: Record<string, string>, attempt: number): Verdict {
  const p = content.puzzles.find((x) => x.id === puzzleId);
  if (!p) return { ok: false, text: "Procedure not found." };
  let given = "";
  let ok = false;
  if (p.kind === "code") {
    given = normalize((p.fields ?? [{ id: "code", label: "" }]).map((f) => input[f.id] ?? "").join(""));
    ok = (p.answers ?? []).some((a) => normalize(a) === given);
  } else if (p.kind === "select") {
    given = input.choice ?? "";
    ok = given === p.answer;
  } else if (p.kind === "sequence") {
    const want = p.answer as string[];
    const got = want.map((_, i) => input[`s${i}`] ?? "");
    given = got.join(",");
    ok = got.every((g, i) => g === want[i]);
  } else if (p.kind === "match") {
    const want = p.answer as Record<string, string>;
    given = Object.keys(want).map((k) => `${k}=${input[k] ?? ""}`).join(",");
    ok = Object.entries(want).every(([k, v]) => input[k] === v);
    // The item ids are part of `given`, so an untouched form is judged by its values.
    if (Object.keys(want).every((k) => !input[k])) given = "";
  }
  if (ok) return { ok, text: p.success };
  if (!given.replace(/[,=]/g, "")) return { ok, text: "No value entered." };
  for (const f of p.feedback ?? []) {
    if (new RegExp(`^(?:${f.match})$`).test(given)) return { ok, text: f.text };
  }
  return { ok, text: p.wrong[(attempt - 1) % p.wrong.length] };
}

/** Hint level reached: automatic thresholds by failed attempts, or parent-released, whichever is higher. */
export function hintLevel(content: Content, state: State, puzzleId: string): number {
  const p = content.puzzles.find((x) => x.id === puzzleId);
  if (!p) return 0;
  const tries = state.attempts[puzzleId] ?? 0;
  let auto = 0;
  p.hints.forEach((h, i) => { if (h.auto && tries >= h.auto) auto = i + 1; });
  return Math.min(p.hints.length, Math.max(auto, state.hints[puzzleId] ?? 0));
}
