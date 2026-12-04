import { describe, expect, it } from "vitest";
import { loadContent } from "../src/lib/content";
import { check, tick, visible } from "../src/lib/engine";
import { makeWorld } from "../src/lib/world";
import { pct, stock } from "../src/lib/ledger";
import { emptyState, type Content, type Gate, type State } from "../src/lib/types";
import { parseZoned, NY } from "../src/lib/time";

const content = loadContent(process.cwd(), true);
const at = (s: string) => parseZoned(s, NY);
const pz = content.puzzles.find((p) => p.id === "ep6.clear")!;
const answer = pz.answer as Record<string, string>;
const puzzle = (id: string) => content.puzzles.find((p) => p.id === id)!;

/** A family that finished episodes 1 to 5 on their opening days (or episode 5 at `ep5`). */
function upTo(now: string, solveEp6?: string, ep5 = "2026-12-20T18:00"): State {
  const s = emptyState();
  s.solved["ep1.restore"] = at("2026-12-04T18:00").toISOString();
  s.solved["ep2.relink"] = at("2026-12-08T18:00").toISOString();
  s.solved["ep3.map"] = at("2026-12-12T18:00").toISOString();
  s.solved["ep4.cal"] = at("2026-12-16T18:00").toISOString();
  s.solved["ep5.manifest"] = at(ep5).toISOString();
  if (solveEp6) s.solved["ep6.clear"] = at(solveEp6).toISOString();
  tick(content, s, at(now));
  return s;
}
const allApproved: Content = { ...content, media: content.media.map((a) => ({ ...a, status: "approved" as const, file: a.file ?? `${a.id}.jpg` })) };
const label = (item: string, slot: string) => pz.items!.find((i) => i.id === item)!.slots!.find((s) => s.id === slot)!.label;

describe("RP-1 final dispatch authority", () => {
  it("asks five things, each of which follows from an earlier episode's records", () => {
    // 1. The dock that received nothing on the snapshot day.
    const day = content.facility.snapshot.slice(0, 10);
    const used = new Set(content.shipments.flatMap((s) => s.stages).filter((st) => st.status === "RECEIVED" && st.ts?.startsWith(day)).map((st) => st.dock));
    const idle = [1, 2, 3, 4].filter((d) => !used.has(d));
    expect(idle.length).toBe(1);
    expect(label("c1", answer.c1)).toBe(`Dock ${idle[0]}`);
    // 2. The entity key from RP-12.
    expect(label("c2", answer.c2)).toBe(puzzle("ep2.relink").answers![0]);
    // 3. The camera on Pad 9.
    const pad = content.cameras.filter((c) => /Pad 9/.test(c.location));
    expect(pad.length).toBe(1);
    expect(label("c3", answer.c3)).toBe(pad[0].id);
    // 4. Stage 1 of RP-21.
    expect(answer.c4).toBe((puzzle("ep4.cal").answer as string[])[0]);
    expect(pz.items!.find((i) => i.id === "c4")!.slots!.map((s) => s.id)).toEqual(puzzle("ep4.cal").symbols!.map((s) => s.id));
    // 5. The band of the plush case, which RP-30 puts in the last position.
    const plush = content.tables.find((t) => t.id === "rpz-trial")!.rows.find((r) => /plush/i.test(String(r.load)))!;
    expect(label("c5", answer.c5)).toBe(`${plush.band} band`);
    const ep5 = puzzle("ep5.manifest");
    expect((ep5.answer as Record<string, string>)[answer.c5]).toBe(ep5.slots!.at(-1)!.id);
    expect(check(content, "ep6.clear", answer, 1).ok).toBe(true);
  });
  it("names the first check that is wrong and where to look", () => {
    const text = (input: Record<string, string>) => { const v = check(content, "ep6.clear", input, 1); expect(v.ok).toBe(false); return v.text; };
    expect(text({ ...answer, c1: "d4" })).toMatch(/check 1.*Receiving/);
    expect(text({ ...answer, c2: "sledge" })).toMatch(/check 2/);
    expect(text({ ...answer, c3: "cam08" })).toMatch(/check 3/);
    expect(text({ ...answer, c4: "star" })).toMatch(/check 4/);
    expect(text({ ...answer, c5: "blue" })).toMatch(/check 5/);
    expect(text({ ...answer, c2: "signal", c5: "blue" })).toMatch(/check 2/);
    expect(text({ ...answer, c3: "" })).toMatch(/All five/);
    expect(check(content, "ep6.clear", {}, 1).text).toBe("No value entered.");
  });
  it("gives every check its own choices, with the answer among them and nothing marking it", () => {
    for (const it of pz.items!) {
      expect(it.slots!.length, it.id).toBeGreaterThanOrEqual(4);
      expect(it.slots!.some((s) => s.id === answer[it.id]), it.id).toBe(true);
      // Choices are in alphabetical or numerical order, so position says nothing.
      const labels = it.slots!.map((s) => s.label.replace(/^\W+\s/, ""));
      expect(labels, it.id).toEqual([...labels].sort());
    }
  });
  it("keeps the near-answer for the parent", () => {
    expect(pz.hints.length).toBe(3);
    expect(pz.hints[2].auto).toBeUndefined();
    expect(pz.hints[0].text).not.toMatch(/dock 3|sleigh|cam-09|snowflake|green/i);
  });
});

describe("episode 6 disclosure", () => {
  const ep6 = (g: Gate) => !!g.when?.startsWith("ep6.");
  const gated = (c: Content): [string, Gate][] => [
    ...c.messages.map((m) => [`message ${m.id}`, m] as [string, Gate]),
    ...c.docs.map((d) => [`doc ${d.id}`, d] as [string, Gate]),
    ...c.jobs.map((j) => [`job ${j.id}`, j] as [string, Gate]),
    ...c.dashboard.map((d, i) => [`dashboard ${i}`, d] as [string, Gate]),
    ...c.media.map((a) => [`media ${a.id}`, a] as [string, Gate]),
    ...c.cameras.flatMap((cam) => cam.feeds.map((f) => [`feed ${cam.id}/${f.label}`, f] as [string, Gate])),
    ...c.tables.flatMap((t) => [[`table ${t.id}`, t] as [string, Gate], ...t.rows.map((r, i) => [`row ${t.id}/${i}`, r] as [string, Gate])]),
    ...c.modules.flatMap((m) => m.denials.map((d) => [`denial ${m.id}`, d] as [string, Gate])),
  ];
  const liveOf = (w: ReturnType<typeof makeWorld>, cam: string) => w.see(w.see(w.content.cameras).find((c) => c.id === cam)!.feeds).filter((f) => f.live).map((f) => f.media);

  it("shows nothing from episode 6 one minute before it opens", () => {
    const now = at("2026-12-24T06:59");
    const s = upTo("2026-12-24T06:59");
    expect(Object.keys(s.released).some((id) => id.startsWith("ep6."))).toBe(false);
    const w = makeWorld(allApproved, s, now);
    const mine = gated(allApproved).filter(([, g]) => ep6(g));
    expect(mine.length).toBeGreaterThan(30);
    for (const [name, g] of mine) expect(visible(s, g), name).toBe(false);
    expect(w.messages().some(ep6)).toBe(false);
    expect(w.has(pz.available)).toBe(false);
    expect(w.open("seasonal")).toBe(false);
    expect(w.see(w.content.jobs).some((j) => j.id === "FINAL-DISP")).toBe(false);
    expect(liveOf(w, "CAM-09")).toEqual(["cam09-live"]);
    expect(liveOf(w, "CAM-08")).toEqual(["cam08-live"]);
    for (const a of allApproved.media.filter((x) => x.episode === "ep6")) expect(w.media(a.id), a.id).toBeNull();
    expect(stock(w).reduce((a, r) => a + r.units, 0)).toBeGreaterThan(80000);
  });
  it("every episode 6 picture waits for an episode 6 event, and the figure in red for the dispatch", () => {
    for (const a of content.media.filter((x) => x.episode === "ep6")) expect(a.when, a.id).toMatch(/^ep6\./);
    for (const id of ["cam09-final", "cam09-final-departure", "cam09-after"]) expect(content.media.find((a) => a.id === id)!.when, id).toBe("ep6.dispatched");
  });
  it("on the morning of the 24th shows the held lift and points Seasonal at RP-1", () => {
    const now = at("2026-12-24T07:05");
    const s = upTo("2026-12-24T07:05");
    const w = makeWorld(allApproved, s, now);
    expect(w.has(pz.available)).toBe(true);
    expect(w.see(w.content.docs).some((d) => d.puzzle === "ep6.clear")).toBe(true);
    expect(w.open("seasonal")).toBe(false);
    expect(w.stage(w.content.modules.find((x) => x.id === "seasonal")!.denials)!.text).toMatch(/RP-1/);
    expect(liveOf(w, "CAM-09")).toEqual(["cam09-hold"]);
    expect(liveOf(w, "CAM-08")).toEqual(["cam08-empty"]);
    expect(w.media("cam09-final-departure")).toBeNull();
    expect(w.messages().filter((m) => m.kind === "alert").map((m) => m.id)).toContain("a-final");
    expect(JSON.stringify([w.messages(), w.see(w.content.tables).flatMap((t) => w.see(t.rows))])).not.toMatch(/Claus|red coat/);
  });
  it("still opens on the 24th for a family that finished episode 5 the night before", () => {
    const s = upTo("2026-12-24T07:05", undefined, "2026-12-23T20:00");
    expect(s.released["ep6.open"]).toBeDefined();
    expect(s.released["ep5.d2"]).toBeUndefined();
  });
  it("after authority, shows the departure and the final record, and the building still has its numbers", () => {
    const now = at("2026-12-24T18:30");
    const s = upTo("2026-12-24T18:30", "2026-12-24T18:00");
    const w = makeWorld(allApproved, s, now);
    expect(w.open("seasonal")).toBe(true);
    expect(w.flags.dispatched).toBe(true);
    expect(w.flags.empty).toBeFalsy();
    expect(liveOf(w, "CAM-09")).toEqual(["cam09-after"]);
    expect(w.media("cam09-final-departure")).not.toBeNull();
    expect(w.messages().some((m) => m.id === "a-final")).toBe(false);
    expect(w.see(w.content.tables).map((t) => t.id)).toEqual(expect.arrayContaining(["sop-final", "sop-season"]));
    expect(w.see(w.content.tables).some((t) => t.id === "sop-account")).toBe(false);
    expect(w.messages().some((m) => m.id === "m-consignee")).toBe(false);
  });
  it("an hour later every count is zero", () => {
    const now = at("2026-12-24T19:05");
    const s = upTo("2026-12-24T19:05", "2026-12-24T18:00");
    const w = makeWorld(allApproved, s, now);
    expect(w.flags.empty).toBe(true);
    const rows = stock(w);
    expect(rows.reduce((a, r) => a + r.units + r.pallets, 0)).toBe(0);
    expect(pct(0, 0)).toBe("0.0");
    expect(Number(w.stage(w.content.dashboard)!.values.staff)).toBe(1);
    expect(w.flags.siteImage).toBe("site-ext-03");
    expect(w.media("site-ext-03")).not.toBeNull();
    expect(w.messages().map((m) => m.id)).toEqual(expect.arrayContaining(["m-voss-zero", "m-pip-bye"]));
  });
  it("names the consignee only on the 25th", () => {
    const named = gated(content).filter(([, g]) => /Claus/.test(JSON.stringify(g)));
    // The account table is gated as a whole; its rows carry no gate of their own.
    expect(named.map(([n]) => n).filter((n) => !n.startsWith("row sop-account")).sort()).toEqual(["message m-consignee", "table sop-account"]);
    for (const [name, g] of named.filter(([n]) => !n.startsWith("row "))) expect(g.when, name).toBe("ep6.thanks");
    const before = makeWorld(allApproved, upTo("2026-12-25T06:59", "2026-12-24T18:00"), at("2026-12-25T06:59"));
    expect(before.messages().some((m) => m.id === "m-consignee")).toBe(false);
    const after = makeWorld(allApproved, upTo("2026-12-25T07:05", "2026-12-24T18:00"), at("2026-12-25T07:05"));
    expect(after.messages().some((m) => m.id === "m-consignee")).toBe(true);
    expect(after.see(after.content.tables).some((t) => t.id === "sop-account")).toBe(true);
    // No family names in the repository: the message is addressed to the terminal.
    expect(content.messages.find((m) => m.id === "m-consignee")!.body).toMatch(/To the operators at RT-07/);
  });
  it("never calls anything a game", () => {
    const strings = (v: unknown): string[] => typeof v === "string" ? [v] : Array.isArray(v) ? v.flatMap(strings)
      : v && typeof v === "object" ? Object.entries(v).filter(([k]) => !["id", "kind", "level", "when", "until", "match", "media"].includes(k)).flatMap(([, x]) => strings(x)) : [];
    const mine = strings([content.messages.filter(ep6), content.tables.filter((t) => t.module === "seasonal"), pz.intro, pz.steps, pz.items, pz.success, pz.feedback, pz.wrong, pz.hints]).join("\n");
    expect(mine).not.toMatch(/\b(game|puzzle|hint|clue|unlock|level|score|congratulations|player|episode|chapter)\b/i);
  });
});
