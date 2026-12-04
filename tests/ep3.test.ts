import { describe, expect, it } from "vitest";
import { loadContent } from "../src/lib/content";
import { check, tick, visible } from "../src/lib/engine";
import { makeWorld } from "../src/lib/world";
import { emptyState, type Content, type Gate, type State } from "../src/lib/types";
import { fmt, parseZoned, NY } from "../src/lib/time";

const content = loadContent(process.cwd(), true);
const at = (s: string) => parseZoned(s, NY);
const pz = content.puzzles.find((p) => p.id === "ep3.map")!;
const answer = pz.answer as Record<string, string>;

/** A family that finished episodes 1 and 2 on their opening days. */
function upTo(now: string, solveEp3?: string): State {
  const s = emptyState();
  s.solved["ep1.restore"] = at("2026-12-04T18:00").toISOString();
  s.solved["ep2.relink"] = at("2026-12-08T18:00").toISOString();
  if (solveEp3) s.solved["ep3.map"] = at(solveEp3).toISOString();
  tick(content, s, at(now));
  return s;
}

/** As if the parent had approved every asset, so only the release gate is under test. */
const allApproved: Content = { ...content, media: content.media.map((a) => ({ ...a, status: "approved" as const, file: a.file ?? `${a.id}.jpg` })) };

describe("RP-15 camera channel assignment", () => {
  it("has an answer that follows from the cameras' own live views", () => {
    const derived: Record<string, string> = {};
    for (const it of pz.items!) {
      const cams = content.cameras.filter((c) => c.feeds.some((f) => f.live && f.media === it.media));
      expect(cams.length, `${it.id} must be the live view of exactly one camera`).toBe(1);
      derived[it.id] = cams[0].id;
    }
    expect(derived).toEqual(answer);
    expect(new Set(Object.values(derived)).size).toBe(5);
    expect(check(content, "ep3.map", derived, 1).ok).toBe(true);
  });
  it("agrees with the channel table shown on the Security screen", () => {
    const rows = content.tables.find((t) => t.id === "sec-channels")!.rows;
    for (const it of pz.items!) expect(rows.find((r) => `ch${r.ch}` === it.id)!.cam).toBe(answer[it.id]);
  });
  it("offers exactly the five cameras as positions", () => {
    expect(pz.slots!.map((s) => s.id).sort()).toEqual(content.cameras.filter((c) => c.when === "ep3.mapped").map((c) => c.id).sort());
  });
  it("gives nothing away in what the browser is sent", () => {
    for (const it of pz.items!) {
      // The still's id is in the page as /media/<id>; the channel number must not be the camera number.
      expect(it.media).not.toMatch(/cam|yard|dock|aisle|break|porch|entr/i);
      expect(answer[it.id]).not.toBe(`CAM-0${it.id.slice(2)}`);
      expect(it.label).toMatch(/^Channel \d$/);
    }
  });
  it("rejects wrong maps with a specific reason", () => {
    const swap = (a: string, b: string) => ({ ...answer, [a]: answer[b], [b]: answer[a] });
    const text = (input: Record<string, string>) => { const v = check(content, "ep3.map", input, 1); expect(v.ok).toBe(false); return v.text; };
    expect(text(swap("ch2", "ch4"))).toMatch(/indoor/);
    expect(text(swap("ch2", "ch5"))).toMatch(/mast/);
    expect(text(swap("ch1", "ch3"))).toMatch(/channel 1.*sign/i);
    expect(text(swap("ch3", "ch5"))).toMatch(/channel 3/i);
    expect(text({ ...answer, ch5: "" })).toMatch(/incomplete/);
    expect(text({ ...answer, ch5: answer.ch1 })).toMatch(/twice/);
    expect(check(content, "ep3.map", {}, 1).text).toBe("No value entered.");
    // Every wrong complete map gets some reason other than the rotating fallback.
    const cams = content.cameras.filter((c) => c.when === "ep3.mapped").map((c) => c.id);
    const perms = (xs: string[]): string[][] => xs.length < 2 ? [xs] : xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map((r) => [x, ...r]));
    for (const p of perms(cams)) {
      const input = Object.fromEntries(Object.keys(answer).map((k, i) => [k, p[i]]));
      const v = check(content, "ep3.map", input, 1);
      if (!v.ok) expect(pz.wrong).not.toContain(v.text);
    }
  });
});

describe("episode 3 disclosure", () => {
  const ep3 = (g: Gate) => !!g.when?.startsWith("ep3.");
  const gated = (c: Content): [string, Gate][] => [
    ...c.messages.map((m) => [`message ${m.id}`, m] as [string, Gate]),
    ...c.docs.map((d) => [`doc ${d.id}`, d] as [string, Gate]),
    ...c.jobs.map((j) => [`job ${j.id}`, j] as [string, Gate]),
    ...c.dashboard.map((d, i) => [`dashboard ${i}`, d] as [string, Gate]),
    ...c.media.map((a) => [`media ${a.id}`, a] as [string, Gate]),
    ...c.cameras.flatMap((cam) => [[`camera ${cam.id}`, cam] as [string, Gate], ...cam.feeds.map((f) => [`feed ${cam.id}/${f.label}`, f] as [string, Gate])]),
    ...c.tables.flatMap((t) => [[`table ${t.id}`, t] as [string, Gate], ...t.rows.map((r, i) => [`row ${t.id}/${i}`, r] as [string, Gate])]),
    ...c.modules.flatMap((m) => m.denials.map((d) => [`denial ${m.id}`, d] as [string, Gate])),
  ];

  it("shows nothing from episode 3 one minute before it opens", () => {
    const now = at("2026-12-12T06:59");
    const s = upTo("2026-12-12T06:59");
    expect(Object.keys(s.released).some((id) => id.startsWith("ep3."))).toBe(false);
    const w = makeWorld(allApproved, s, now);
    const mine = gated(allApproved).filter(([, g]) => ep3(g));
    expect(mine.length).toBeGreaterThan(40);
    for (const [name, g] of mine) expect(visible(s, g), name).toBe(false);
    expect(w.messages().some(ep3)).toBe(false);
    expect(w.see(w.content.docs).some((d) => d.puzzle === "ep3.map")).toBe(false);
    expect(w.has(pz.available)).toBe(false);
    expect(w.see(w.content.cameras)).toEqual([]);
    expect(w.open("security")).toBe(false);
    expect(w.open("personnel")).toBe(false);
    expect(w.stage(w.content.modules.find((m) => m.id === "security")!.denials)!.ref).toBe("SEC-0409");
    for (const a of allApproved.media.filter((x) => x.episode === "ep3")) expect(w.media(a.id), a.id).toBeNull();
  });
  it("every episode 3 asset waits for an episode 3 event", () => {
    for (const a of content.media.filter((x) => x.episode === "ep3")) expect(a.when, a.id).toMatch(/^ep3\./);
    // Anything a camera shows is hidden at least until the cameras are.
    for (const cam of content.cameras.filter((c) => /^CAM-0[1-5]$/.test(c.id))) expect(cam.when).toBe("ep3.mapped");
  });
  it("after opening, shows the five stills and the procedure but no cameras or staff", () => {
    const now = at("2026-12-12T07:05");
    const s = upTo("2026-12-12T07:05");
    const w = makeWorld(allApproved, s, now);
    expect(w.has(pz.available)).toBe(true);
    expect(w.see(w.content.docs).some((d) => d.puzzle === "ep3.map")).toBe(true);
    for (const it of pz.items!) expect(w.media(it.media!), it.media).not.toBeNull();
    expect(w.open("security")).toBe(false);
    expect(w.open("personnel")).toBe(false);
    expect(w.see(w.content.cameras)).toEqual([]);
    for (const m of ["security", "personnel"]) expect(w.stage(w.content.modules.find((x) => x.id === m)!.denials)!.text).toMatch(/RP-15/);
    for (const id of ["cam04-short-figure", "id-voss", "id-larkspur", "cam05-breakroom-visit", "cam01-night-quiet"]) expect(w.media(id), id).toBeNull();
    expect(w.messages().filter((m) => m.kind === "alert").map((m) => m.id)).toContain("a-nvr-map");
  });
  it("on the first night shows ordinary footage and no STS", () => {
    const now = at("2026-12-12T20:00");
    const s = upTo("2026-12-12T20:00", "2026-12-12T18:00");
    const w = makeWorld(allApproved, s, now);
    expect(w.see(w.content.cameras).map((c) => c.id)).toEqual(["CAM-01", "CAM-02", "CAM-03", "CAM-04", "CAM-05"]);
    const feeds = w.see(w.content.cameras).flatMap((c) => w.see(c.feeds));
    expect(feeds.some((f) => /motion/i.test(f.label))).toBe(false);
    for (const f of feeds) expect(w.media(f.media!), f.media).not.toBeNull();
    const rows = w.see(w.content.tables).filter((t) => t.module === "personnel").flatMap((t) => w.see(t.rows));
    expect(JSON.stringify(rows)).not.toMatch(/STS|Secondment|Larkspur|Quickthorn|Underhill|consignee/);
    expect(w.media("id-larkspur")).toBeNull();
    expect(w.messages().some((m) => m.id === "a-nvr-map")).toBe(false);
  });
  it("keeps the site's secrets out of everything the family can read in episode 3", () => {
    // String values only: field names such as `hints` and `level` never reach the screen.
    const strings = (v: unknown): string[] => typeof v === "string" ? [v] : Array.isArray(v) ? v.flatMap(strings)
      : v && typeof v === "object" ? Object.entries(v).filter(([k]) => !["id", "kind", "level", "puzzle", "when", "until", "match"].includes(k)).flatMap(([, x]) => strings(x)) : [];
    const text = strings([
      content.messages.filter(ep3), content.docs.filter(ep3), content.tables.filter((t) => ["personnel", "security"].includes(t.module)),
      content.cameras, content.modules.flatMap((m) => m.denials.filter(ep3)), pz,
    ]).join("\n");
    expect(text.length).toBeGreaterThan(5000);
    expect(text.match(/puzzle|hint|clue|unlock|congratulat|\bgame|\blevel|chapter|santa|christmas|\bel(f|ves)\b|reindeer|north pole/i)?.[0]).toBeUndefined();
  });
});

describe("episode 3 cadence", () => {
  it("opens on 12 December at 07:00 and not by calendar alone", () => {
    expect(upTo("2026-12-12T06:59").released["ep3.open"]).toBeUndefined();
    expect(upTo("2026-12-12T07:00").released["ep3.open"]).toBe(at("2026-12-12T07:00").toISOString());
    const s = emptyState();
    s.solved["ep1.restore"] = at("2026-12-04T18:00").toISOString();
    tick(content, s, at("2026-12-20T12:00"));
    expect(s.released["ep3.open"]).toBeUndefined();
  });
  it("releases one follow-up each morning after the solve", () => {
    const s = upTo("2026-12-12T18:00", "2026-12-12T18:00");
    expect(s.released["ep3.mapped"]).toBe(at("2026-12-12T18:00").toISOString());
    expect(s.released["ep3.d1"]).toBeUndefined();
    tick(content, s, at("2026-12-13T07:00"));
    expect(s.released["ep3.d1"]).toBe(at("2026-12-13T07:00").toISOString());
    expect(s.released["ep3.d2"]).toBeUndefined();
    tick(content, s, at("2026-12-16T12:00"));
    expect(s.released["ep3.d2"]).toBe(at("2026-12-14T07:00").toISOString());
    expect(s.released["ep3.d3"]).toBe(at("2026-12-15T07:00").toISOString());
  });
  it("moves the whole chain, in order, when solved late", () => {
    const s = upTo("2026-12-14T21:00", "2026-12-14T21:00");
    tick(content, s, at("2026-12-15T07:30"));
    expect(s.released["ep3.d1"]).toBe(at("2026-12-15T07:00").toISOString());
    expect(s.released["ep3.d2"]).toBeUndefined();
    tick(content, s, at("2026-12-17T07:30"));
    expect(s.released["ep3.d3"]).toBe(at("2026-12-17T07:00").toISOString());
  });
  it("stamps the motion events at 02:14 and 03:02 station time", () => {
    const s = upTo("2026-12-16T12:00", "2026-12-12T18:00");
    const w = makeWorld(content, s, at("2026-12-16T12:00"));
    const feed = (cam: string, media: string) => content.cameras.find((c) => c.id === cam)!.feeds.find((f) => f.media === media)!;
    expect(fmt(w.time(feed("CAM-04", "cam04-short-figure")), w.tz)).toBe("13 DEC 2026 02:14");
    expect(fmt(w.time(feed("CAM-05", "cam05-breakroom-visit")), w.tz)).toBe("15 DEC 2026 03:02");
    // Every message is dated before the moment it appears, so nothing arrives from the future.
    for (const m of w.messages().filter((x) => x.when?.startsWith("ep3.d"))) expect(m.at.getTime()).toBeLessThan(Date.parse(s.released[m.when!]));
  });
});

describe("personnel records", () => {
  const staffAt = (now: string, solved?: string) => {
    const s = upTo(now, solved);
    const w = makeWorld(content, s, at(now));
    const rows = (id: string) => w.see(w.content.tables.find((t) => t.id === id)!.rows);
    const sum = (id: string) => rows(id).reduce((a, r) => a + Number(r.staff), 0);
    return { w, rows, depts: sum("per-depts"), shifts: sum("per-shifts"), dash: Number(w.stage(w.content.dashboard)!.values.staff) };
  };
  it("adds up to the dashboard headcount before and after STS are listed", () => {
    const before = staffAt("2026-12-13T12:00", "2026-12-12T18:00");
    expect([before.depts, before.shifts, before.dash]).toEqual([44, 44, 44]);
    const after = staffAt("2026-12-14T12:00", "2026-12-12T18:00");
    expect([after.depts, after.shifts, after.dash]).toEqual([55, 55, 55]);
  });
  it("lists Pip Larkspur as the bible describes", () => {
    const { rows } = staffAt("2026-12-14T12:00", "2026-12-12T18:00");
    const pip = rows("per-staff").find((r) => r.name === "P. Larkspur")!;
    expect(pip).toMatchObject({ height: 104, employer: "N.P. Secondment", badge: "STS-0417", photo: "id-larkspur" });
    const heights = rows("per-staff").filter((r) => r.employer === "NDS").map((r) => Number(r.height));
    expect(Math.min(...heights)).toBeGreaterThan(150);
    for (const r of rows("per-staff")) if (r.photo) expect(content.media.some((a) => a.id === r.photo), String(r.photo)).toBe(true);
  });
});
