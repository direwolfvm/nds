import { describe, expect, it } from "vitest";
import { loadContent } from "../src/lib/content";
import { check, tick, visible } from "../src/lib/engine";
import { makeWorld } from "../src/lib/world";
import { emptyState, type Content, type Gate, type State } from "../src/lib/types";
import { parseZoned, NY } from "../src/lib/time";

const content = loadContent(process.cwd(), true);
const at = (s: string) => parseZoned(s, NY);
const pz = content.puzzles.find((p) => p.id === "ep4.cal")!;
const answer = pz.answer as string[];
const seq = (xs: string[]) => Object.fromEntries(xs.map((x, i) => [`s${i}`, x]));
const labels = Object.fromEntries(pz.symbols!.map((s) => [s.label.toLowerCase(), s.id]));

/** A family that finished episodes 1 to 3 on their opening days. */
function upTo(now: string, solveEp4?: string): State {
  const s = emptyState();
  s.solved["ep1.restore"] = at("2026-12-04T18:00").toISOString();
  s.solved["ep2.relink"] = at("2026-12-08T18:00").toISOString();
  s.solved["ep3.map"] = at("2026-12-12T18:00").toISOString();
  if (solveEp4) s.solved["ep4.cal"] = at(solveEp4).toISOString();
  tick(content, s, at(now));
  return s;
}
const allApproved: Content = { ...content, media: content.media.map((a) => ({ ...a, status: "approved" as const, file: a.file ?? `${a.id}.jpg` })) };

/** The four written clues, read from the records the family opens. Stage 2 is a picture. */
function writtenClues(): Record<number, string> {
  const texts = [
    content.messages.find((m) => m.id === "m-nils-stage1")!.body,
    ...content.tables.find((t) => t.id === "per-shifts" || t.rows.some((r) => r.shift === "STS"))!.rows.filter((r) => r.shift === "STS" && r.when === "ep4.open").map((r) => String(r.note)),
    ...content.shipments.find((s) => s.id === "RCV-1215-01")!.stages.map((s) => s.note ?? ""),
    ...content.jobs.filter((j) => j.id === "VCRS-TLM" && j.when === "ep4.open").map((j) => j.detail ?? ""),
  ];
  const found: Record<number, string> = {};
  for (const t of texts) {
    const m = /stage (\d)(?: is the|,) (\w+)/i.exec(t);
    expect(m, t).not.toBeNull();
    found[Number(m![1])] = labels[m![2].toLowerCase()];
  }
  return found;
}

describe("RP-21 calibration sequence", () => {
  it("has an answer that follows from the five clue records", () => {
    const found = writtenClues();
    expect(Object.keys(found).map(Number).sort()).toEqual([1, 3, 4, 5]);
    // Stage 2 is only in the photograph. Its manifest entry says what the note must show.
    const note = content.media.find((a) => a.id === "cal-note")!;
    expect(content.messages.find((m) => m.id === "m-pip-stage2")!.media).toBe("cal-note");
    expect(note.prompt).toMatch(/digit 2, then an equals sign, then .*crescent moon/);
    found[2] = "moon";
    expect([1, 2, 3, 4, 5].map((n) => found[n])).toEqual(answer);
    expect(check(content, "ep4.cal", seq(answer), 1).ok).toBe(true);
  });
  it("puts every clue where the family can already look when the episode opens", () => {
    const now = at("2026-12-16T07:05");
    const s = upTo("2026-12-16T07:05");
    const w = makeWorld(allApproved, s, now);
    const ids = w.messages().map((m) => m.id);
    expect(ids).toContain("m-nils-stage1");
    expect(ids).toContain("m-pip-stage2");
    expect(w.media("cal-note")).not.toBeNull();
    expect(w.open("personnel")).toBe(true);
    expect(JSON.stringify(w.see(w.content.tables).flatMap((t) => w.see(t.rows)))).toMatch(/stage 3 is the Star/);
    expect(w.see(w.content.shipments).some((x) => x.id === "RCV-1215-01")).toBe(true);
    expect(w.see(w.content.jobs).find((j) => j.id === "VCRS-TLM")!.detail).toMatch(/stage 5, DIAMOND/);
    expect(w.see(w.content.docs).some((d) => d.puzzle === "ep4.cal")).toBe(true);
  });
  it("never names a stage outside its own record, or the two spare symbols anywhere", () => {
    const strings = (v: unknown): string[] => typeof v === "string" ? [v] : Array.isArray(v) ? v.flatMap(strings)
      : v && typeof v === "object" ? Object.values(v).flatMap(strings) : [];
    const seen = strings([content.messages, content.tables, content.shipments, content.jobs, content.docs, content.dashboard, content.cameras, content.modules]).join("\n");
    expect(seen).not.toMatch(/\b(Ring|Wave)\b/);
    // The picture clue's message must not say what is on the note.
    expect(content.messages.find((m) => m.id === "m-pip-stage2")!.body).not.toMatch(/moon/i);
    expect(seen.match(/stage \d(?: is the|,) \w+/gi)!.length).toBe(4);
    expect(seen).not.toMatch(/moon/i);
  });
  it("says which stage stopped", () => {
    const text = (input: string[]) => { const v = check(content, "ep4.cal", seq(input), 1); expect(v.ok).toBe(false); return v.text; };
    expect(text(["moon", "snow", "star", "tree", "diamond"])).toMatch(/wrong order/);
    expect(text(["ring", "moon", "star", "tree", "diamond"])).toMatch(/stage 1/);
    expect(text(["snow", "wave", "star", "tree", "diamond"])).toMatch(/stage 2/);
    expect(text(["snow", "moon", "ring", "tree", "diamond"])).toMatch(/stage 3/);
    expect(text(["snow", "moon", "star", "wave", "diamond"])).toMatch(/stage 4/);
    expect(text(["snow", "moon", "star", "tree", "ring"])).toMatch(/stage 5/);
    expect(text(["snow", "moon", "", "tree", "diamond"])).toMatch(/Every stage/);
    expect(text([])).toMatch(/No value|Every stage/);
  });
  it("keeps the near-answer for the parent", () => {
    expect(pz.hints.length).toBe(3);
    expect(pz.hints[2].auto).toBeUndefined();
    for (const h of pz.hints.slice(0, 2)) expect(h.text).not.toMatch(/snowflake|moon|star|tree|diamond/i);
  });
});

describe("Zone R arithmetic", () => {
  it("480 pallets at 12 to 1 take up 0.4 cubic metres", () => {
    const one = 1.44 / 12 ** 3;
    expect(one.toFixed(4)).toBe("0.0008");
    expect((480 * one).toFixed(1)).toBe("0.4");
    expect((13 * 1.44).toFixed(2)).toBe("18.72");
    expect((13 * 0.0008).toFixed(4)).toBe("0.0104");
    expect((31 * 1.44).toFixed(2)).toBe("44.64");
    expect((31 * 0.0008).toFixed(4)).toBe("0.0248");
    expect(480 + 1 + 13).toBe(494);
    expect(494 + 31).toBe(525);
  });
});

describe("episode 4 disclosure", () => {
  const ep4 = (g: Gate) => !!g.when?.startsWith("ep4.");
  const gated = (c: Content): [string, Gate][] => [
    ...c.messages.map((m) => [`message ${m.id}`, m] as [string, Gate]),
    ...c.docs.map((d) => [`doc ${d.id}`, d] as [string, Gate]),
    ...c.jobs.map((j) => [`job ${j.id}`, j] as [string, Gate]),
    ...c.shipments.map((x) => [`shipment ${x.id}`, x] as [string, Gate]),
    ...c.dashboard.map((d, i) => [`dashboard ${i}`, d] as [string, Gate]),
    ...c.media.map((a) => [`media ${a.id}`, a] as [string, Gate]),
    ...c.cameras.flatMap((cam) => [[`camera ${cam.id}`, cam] as [string, Gate], ...cam.feeds.map((f) => [`feed ${cam.id}/${f.label}`, f] as [string, Gate])]),
    ...c.tables.flatMap((t) => [[`table ${t.id}`, t] as [string, Gate], ...t.rows.map((r, i) => [`row ${t.id}/${i}`, r] as [string, Gate])]),
    ...c.modules.flatMap((m) => m.denials.map((d) => [`denial ${m.id}`, d] as [string, Gate])),
  ];

  it("shows nothing from episode 4 one minute before it opens", () => {
    const now = at("2026-12-16T06:59");
    const s = upTo("2026-12-16T06:59");
    expect(Object.keys(s.released).some((id) => id.startsWith("ep4."))).toBe(false);
    const w = makeWorld(allApproved, s, now);
    const mine = gated(allApproved).filter(([, g]) => ep4(g));
    expect(mine.length).toBeGreaterThan(35);
    for (const [name, g] of mine) expect(visible(s, g), name).toBe(false);
    expect(w.messages().some(ep4)).toBe(false);
    expect(w.has(pz.available)).toBe(false);
    expect(w.open("engineering")).toBe(false);
    expect(w.open("zoner")).toBe(false);
    expect(w.flags.zoneR).toBeFalsy();
    expect(w.see(w.content.cameras).some((c) => c.id === "CAM-07")).toBe(false);
    expect(w.see(w.content.jobs).find((j) => j.id === "VCRS-TLM")!.status).toBe("RESTRICTED");
    for (const a of allApproved.media.filter((x) => x.episode === "ep4")) expect(w.media(a.id), a.id).toBeNull();
  });
  it("every episode 4 asset waits for an episode 4 event", () => {
    for (const a of content.media.filter((x) => x.episode === "ep4")) expect(a.when, a.id).toMatch(/^ep4\./);
    // Only the note is a clue. Everything from inside Zone R waits for the calibration.
    for (const a of content.media.filter((x) => x.episode === "ep4" && x.id !== "cal-note")) expect(a.when, a.id).not.toBe("ep4.open");
  });
  it("after opening, Zone R and Engineering stay shut and point at RP-21", () => {
    const now = at("2026-12-16T07:05");
    const s = upTo("2026-12-16T07:05");
    const w = makeWorld(allApproved, s, now);
    expect(w.has(pz.available)).toBe(true);
    for (const m of ["engineering", "zoner"]) {
      expect(w.open(m)).toBe(false);
      expect(w.stage(w.content.modules.find((x) => x.id === m)!.denials)!.text).toMatch(/RP-21/);
    }
    expect(w.see(w.content.cameras).some((c) => c.id === "CAM-07")).toBe(false);
    for (const id of ["cam07-idle", "cam07-cycle-in", "cam07-cycle-out", "holdcase-01", "cam07-crew"]) expect(w.media(id), id).toBeNull();
    expect(w.messages().filter((m) => m.kind === "alert").map((m) => m.id)).toContain("a-vcrs-cal");
    expect(JSON.stringify(w.messages())).not.toMatch(/hold case|lunchbox|12 to 1/i);
  });
  it("after calibration, opens both modules and the Zone R camera", () => {
    const now = at("2026-12-16T19:00");
    const s = upTo("2026-12-16T19:00", "2026-12-16T18:00");
    const w = makeWorld(allApproved, s, now);
    expect(w.open("engineering")).toBe(true);
    expect(w.open("zoner")).toBe(true);
    expect(w.flags.zoneR).toBe(true);
    const cam = w.see(w.content.cameras).find((c) => c.id === "CAM-07")!;
    const feeds = w.see(cam.feeds);
    expect(feeds.map((f) => f.media)).toEqual(expect.arrayContaining(["cam07-cycle-in", "cam07-cycle-out", "cam07-idle"]));
    expect(feeds.some((f) => f.media === "cam07-crew")).toBe(false);
    expect(w.messages().some((m) => m.id === "a-vcrs-cal")).toBe(false);
    expect(w.see(w.content.tables).some((t) => t.id === "rpz-rules")).toBe(false);
    expect(w.see(w.content.jobs).find((j) => j.id === "VCRS-TLM")!.status).toBe("OK");
  });
  it("follows up on the next three mornings", () => {
    const s = upTo("2026-12-19T07:05", "2026-12-16T18:00");
    expect(Object.keys(s.released).filter((id) => id.startsWith("ep4.")).sort()).toEqual(["ep4.calibrated", "ep4.d1", "ep4.d2", "ep4.d3", "ep4.open"]);
    const early = upTo("2026-12-17T06:59", "2026-12-16T18:00");
    expect(early.released["ep4.d1"]).toBeUndefined();
    const w = makeWorld(allApproved, s, at("2026-12-19T07:05"));
    expect(w.see(w.content.tables).some((t) => t.id === "rpz-rules")).toBe(true);
    expect(w.media("cam07-crew")).not.toBeNull();
  });
  it("never names the consignee or calls anything a game", () => {
    // String values only (field names such as `level` never reach the screen); "Board Game" is a product.
    const strings = (v: unknown): string[] => typeof v === "string" ? [v] : Array.isArray(v) ? v.flatMap(strings)
      : v && typeof v === "object" ? Object.entries(v).filter(([k]) => !["id", "kind", "level", "when", "until", "match"].includes(k)).flatMap(([, x]) => strings(x)) : [];
    const mine = strings([content.messages.filter(ep4), content.tables.filter((t) => ["zoner", "engineering"].includes(t.module)), pz.intro, pz.steps, pz.success, pz.feedback, pz.wrong, pz.hints]).join("\n").replace(/Board Game/g, "");
    expect(mine).not.toMatch(/\b(santa|claus|elf|elves|north pole|christmas|reindeer|sleigh|magic)\b/i);
    expect(mine).not.toMatch(/\b(game|puzzle|hint|clue|unlock|level|score|congratulations)\b/i);
  });
});
