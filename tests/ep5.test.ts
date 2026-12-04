import { describe, expect, it } from "vitest";
import { loadContent } from "../src/lib/content";
import { check, tick, visible } from "../src/lib/engine";
import { makeWorld } from "../src/lib/world";
import { emptyState, type Content, type Gate, type State } from "../src/lib/types";
import { parseZoned, NY } from "../src/lib/time";

const content = loadContent(process.cwd(), true);
const at = (s: string) => parseZoned(s, NY);
const pz = content.puzzles.find((p) => p.id === "ep5.manifest")!;
const answer = pz.answer as Record<string, string>;

/** A family that finished episodes 1 to 4 on their opening days. */
function upTo(now: string, solveEp5?: string): State {
  const s = emptyState();
  s.solved["ep1.restore"] = at("2026-12-04T18:00").toISOString();
  s.solved["ep2.relink"] = at("2026-12-08T18:00").toISOString();
  s.solved["ep3.map"] = at("2026-12-12T18:00").toISOString();
  s.solved["ep4.cal"] = at("2026-12-16T18:00").toISOString();
  if (solveEp5) s.solved["ep5.manifest"] = at(solveEp5).toISOString();
  tick(content, s, at(now));
  return s;
}
const allApproved: Content = { ...content, media: content.media.map((a) => ({ ...a, status: "approved" as const, file: a.file ?? `${a.id}.jpg` })) };
const perms = (xs: string[]): string[][] => xs.length < 2 ? [xs] : xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map((r) => [x, ...r]));
const table = (id: string) => content.tables.find((t) => t.id === id)!;
const message = (id: string) => content.messages.find((m) => m.id === id)!;

/** The three loading rules, read out of the records the family opens. */
function rules() {
  const cases = table("rpz-trial").rows.map((r) => ({ id: String(r.band).toLowerCase(), weight: Number(r.weight), rattles: /^Rattles/.test(String(r.shake)), plush: /plush/i.test(String(r.load)) }));
  const limit = Object.fromEntries(table("eng-carrier").rows.map((r) => [`p${r.pos}`, Number(r.limit)]));
  const plushAt = `p${/Always position (\d)/.exec(message("m-tova-loading").body)![1]}`;
  const quietAt = `p${/Nothing that rattles goes in position (\d)/.exec(message("m-bramble-rattle").body)![1]}`;
  return { cases, limit, plushAt, quietAt };
}

describe("RP-30 dispatch manifest correction", () => {
  it("has exactly one manifest the three rules allow, and it is the answer", () => {
    const { cases, limit, plushAt, quietAt } = rules();
    expect(cases.map((c) => c.id).sort()).toEqual(pz.items!.map((i) => i.id).sort());
    expect(Object.keys(limit).sort()).toEqual(pz.slots!.map((s) => s.id).sort());
    const allowed = perms(Object.keys(limit)).map((p) => Object.fromEntries(cases.map((c, i) => [c.id, p[i]]))).filter((m) =>
      cases.every((c) => c.weight <= limit[m[c.id]] && (!c.plush || m[c.id] === plushAt) && (!c.rattles || m[c.id] !== quietAt)));
    expect(allowed).toEqual([answer]);
    expect(check(content, "ep5.manifest", answer, 1).ok).toBe(true);
  });
  it("needs the rattle rule and the weight rule", () => {
    const { cases, limit, quietAt } = rules();
    const count = (ok: (c: (typeof cases)[number], pos: string) => boolean) =>
      perms(Object.keys(limit)).filter((p) => cases.every((c, i) => ok(c, p[i]))).length;
    expect(count((c, pos) => c.weight <= limit[pos])).toBeGreaterThan(1);
    expect(count((c, pos) => !c.rattles || pos !== quietAt)).toBeGreaterThan(1);
  });
  it("labels the cases the way the records do", () => {
    for (const r of table("rpz-trial").rows) {
      const item = pz.items!.find((i) => i.id === String(r.band).toLowerCase())!;
      expect(item.label.startsWith(`${r.band} band`), item.label).toBe(true);
    }
    // The corrected manifest shown afterwards agrees with the answer.
    for (const r of table("obl-manifest").rows) expect(answer[String(r.band).toLowerCase()]).toBe(`p${r.pos}`);
  });
  it("puts every rule where the family can already look when the episode opens", () => {
    const now = at("2026-12-20T07:05");
    const s = upTo("2026-12-20T07:05");
    const w = makeWorld(allApproved, s, now);
    const ids = w.messages().map((m) => m.id);
    expect(ids).toEqual(expect.arrayContaining(["m-tova-loading", "m-bramble-rattle", "a-manifest"]));
    expect(w.open("zoner")).toBe(true);
    expect(w.open("engineering")).toBe(true);
    const seen = w.see(w.content.tables).map((t) => t.id);
    expect(seen).toEqual(expect.arrayContaining(["rpz-trial", "eng-carrier"]));
    expect(w.see(w.content.docs).some((d) => d.puzzle === "ep5.manifest")).toBe(true);
  });
  it("gives a specific reason for every wrong manifest", () => {
    const text = (input: Record<string, string>) => { const v = check(content, "ep5.manifest", input, 1); expect(v.ok).toBe(false); return v.text; };
    expect(text({ ...answer, green: "p1", orange: "p4" })).toMatch(/plush/);
    expect(text({ ...answer, yellow: "p1", orange: "p3" })).toMatch(/rattles/);
    expect(text({ ...answer, blue: "p3", yellow: "p2" })).toMatch(/heavier/);
    expect(text({ ...answer, orange: "" })).toMatch(/incomplete/);
    expect(text({ ...answer, orange: "p2" })).toMatch(/twice/);
    expect(check(content, "ep5.manifest", {}, 1).text).toBe("No value entered.");
    for (const p of perms(pz.slots!.map((s) => s.id))) {
      const v = check(content, "ep5.manifest", Object.fromEntries(Object.keys(answer).map((k, i) => [k, p[i]])), 1);
      if (!v.ok) expect(pz.wrong).not.toContain(v.text);
    }
  });
  it("keeps the near-answer for the parent", () => {
    expect(pz.hints.length).toBe(3);
    expect(pz.hints[2].auto).toBeUndefined();
    for (const h of pz.hints.slice(0, 2)) expect(h.text).not.toMatch(/orange|blue|yellow|green|football|brick|walrus/i);
  });
});

describe("episode 5 disclosure", () => {
  const ep5 = (g: Gate) => !!g.when?.startsWith("ep5.");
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
  const staff = (w: ReturnType<typeof makeWorld>) => {
    const sum = (id: string) => w.see(w.see(w.content.tables).find((t) => t.id === id)!.rows).reduce((a, r) => a + Number(r.staff), 0);
    return [sum("per-depts"), sum("per-shifts"), Number(w.stage(w.content.dashboard)!.values.staff)];
  };

  it("shows nothing from episode 5 one minute before it opens", () => {
    const now = at("2026-12-20T06:59");
    const s = upTo("2026-12-20T06:59");
    expect(Object.keys(s.released).some((id) => id.startsWith("ep5."))).toBe(false);
    const w = makeWorld(allApproved, s, now);
    const mine = gated(allApproved).filter(([, g]) => ep5(g));
    expect(mine.length).toBeGreaterThan(40);
    for (const [name, g] of mine) expect(visible(s, g), name).toBe(false);
    expect(w.messages().some(ep5)).toBe(false);
    expect(w.has(pz.available)).toBe(false);
    expect(w.open("outbound")).toBe(false);
    expect(w.see(w.content.cameras).map((c) => c.id)).toEqual(["CAM-01", "CAM-02", "CAM-03", "CAM-04", "CAM-05", "CAM-07"]);
    expect(w.see(w.content.jobs).find((j) => j.id === "COLL-WIN")!.status).toBe("WAITING");
    expect(w.see(w.content.jobs).some((j) => j.id === "DISP-MAN")).toBe(false);
    expect(staff(w)).toEqual([55, 55, 55]);
    for (const a of allApproved.media.filter((x) => x.episode === "ep5")) expect(w.media(a.id), a.id).toBeNull();
  });
  it("keeps every episode 5 picture until the manifest is corrected", () => {
    for (const a of content.media.filter((x) => x.episode === "ep5")) {
      expect(a.when, a.id).toMatch(/^ep5\./);
      expect(a.when, a.id).not.toBe("ep5.open");
    }
    for (const cam of content.cameras.filter((c) => /^CAM-0[689]$/.test(c.id))) expect(cam.when).toBe("ep5.cleared");
  });
  it("after opening, Outbound stays shut and points at RP-30", () => {
    const now = at("2026-12-20T07:05");
    const s = upTo("2026-12-20T07:05");
    const w = makeWorld(allApproved, s, now);
    expect(w.has(pz.available)).toBe(true);
    expect(w.open("outbound")).toBe(false);
    expect(w.stage(w.content.modules.find((x) => x.id === "outbound")!.denials)!.text).toMatch(/RP-30/);
    expect(w.see(w.content.cameras).some((c) => /^CAM-0[689]$/.test(c.id))).toBe(false);
    expect(staff(w)).toEqual([104, 104, 104]);
    expect(JSON.stringify(w.messages())).not.toMatch(/90N|large animals|harness/i);
  });
  it("after the correction, opens Outbound and three cameras, without the team", () => {
    const now = at("2026-12-20T19:00");
    const s = upTo("2026-12-20T19:00", "2026-12-20T18:00");
    const w = makeWorld(allApproved, s, now);
    expect(w.open("outbound")).toBe(true);
    expect(w.flags.collection).toBe(true);
    expect(w.see(w.content.cameras).map((c) => c.id)).toEqual(expect.arrayContaining(["CAM-06", "CAM-08", "CAM-09"]));
    const feeds = w.see(w.see(w.content.cameras).find((c) => c.id === "CAM-09")!.feeds).map((f) => f.media);
    expect(feeds).toEqual(expect.arrayContaining(["cam09-tracks", "cam09-live"]));
    expect(feeds).not.toContain("cam09-team-dusk");
    expect(feeds).not.toContain("cam09-beacon");
    for (const id of ["cam09-team", "cam09-team-dusk", "cam09-beacon", "fence-damage"]) expect(w.media(id), id).toBeNull();
    expect(w.see(w.content.tables).some((t) => t.id === "obl-team")).toBe(false);
    expect(w.messages().some((m) => m.id === "a-manifest")).toBe(false);
    const rows = w.see(w.see(w.content.tables).find((t) => t.id === "sec-channels")!.rows);
    expect(rows.map((r) => r.status)).toEqual(Array(9).fill("ONLINE"));
  });
  it("follows up on the next three mornings", () => {
    const s = upTo("2026-12-23T07:05", "2026-12-20T18:00");
    expect(Object.keys(s.released).filter((id) => id.startsWith("ep5.")).sort()).toEqual(["ep5.cleared", "ep5.d1", "ep5.d2", "ep5.d3", "ep5.open"]);
    expect(upTo("2026-12-21T06:59", "2026-12-20T18:00").released["ep5.d1"]).toBeUndefined();
    const w = makeWorld(allApproved, s, at("2026-12-23T07:05"));
    expect(w.see(w.see(w.content.tables).find((t) => t.id === "obl-team")!.rows).length).toBe(9);
    for (const id of ["cam09-team-dusk", "cam09-beacon", "fence-damage"]) expect(w.media(id), id).not.toBeNull();
  });
  it("never names the consignee, the animals or a game", () => {
    const strings = (v: unknown): string[] => typeof v === "string" ? [v] : Array.isArray(v) ? v.flatMap(strings)
      : v && typeof v === "object" ? Object.entries(v).filter(([k]) => !["id", "kind", "level", "when", "until", "match", "media"].includes(k)).flatMap(([, x]) => strings(x)) : [];
    const mine = strings([content.messages.filter(ep5), content.tables.filter((t) => t.module === "outbound" || ["rpz-trial", "eng-carrier"].includes(t.id)),
      content.cameras.filter((c) => /^CAM-0[689]$/.test(c.id)), pz.intro, pz.steps, pz.items, pz.slots, pz.success, pz.feedback, pz.wrong, pz.hints,
      content.media.filter((a) => a.episode === "ep5").map((a) => a.alt)]).join("\n").replace(/board game/gi, "");
    expect(mine).not.toMatch(/\b(santa|claus|elf|elves|north pole|christmas|reindeer|caribou|deer|sleigh|sled|rudolph|magic|fly|flies|flying|flew)\b/i);
    expect(mine).not.toMatch(/\b(game|puzzle|hint|clue|unlock|level|score|congratulations)\b/i);
  });
});
