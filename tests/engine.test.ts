import { describe, expect, it } from "vitest";
import { loadContent } from "../src/lib/content";
import { check, hintLevel, tick } from "../src/lib/engine";
import { validate } from "../src/lib/validate";
import { makeWorld } from "../src/lib/world";
import { stock, shipments } from "../src/lib/ledger";
import { emptyState } from "../src/lib/types";
import { applyDelay, fmt, parseZoned, NY } from "../src/lib/time";

const content = loadContent(process.cwd(), true);
const at = (s: string) => parseZoned(s, NY);

describe("content", () => {
  it("validates", () => expect(validate(content)).toEqual([]));
});

describe("time", () => {
  it("parses New York wall time", () => expect(at("2026-12-08T07:00").toISOString()).toBe("2026-12-08T12:00:00.000Z"));
  it("finds the next 07:00", () => {
    expect(applyDelay(at("2026-12-04T19:30"), "next 07:00").toISOString()).toBe(at("2026-12-05T07:00").toISOString());
    expect(applyDelay(at("2026-12-05T06:00"), "next 07:00").toISOString()).toBe(at("2026-12-05T07:00").toISOString());
  });
  it("formats facility time, two hours behind New York", () => {
    expect(fmt(at("2026-12-04T18:42"), content.facility.timezone)).toBe("04 DEC 2026 16:42");
    expect(fmt(at("2026-12-24T07:00"), content.facility.timezone)).toBe("24 DEC 2026 05:00");
  });
});

describe("release engine", () => {
  it("opens episode 1 only, before any puzzle", () => {
    const s = emptyState();
    tick(content, s, at("2026-12-04T17:00"));
    expect(Object.keys(s.released)).toEqual(["ep1.open"]);
  });
  it("does not release episode 2 by calendar alone", () => {
    const s = emptyState();
    tick(content, s, at("2026-12-20T12:00"));
    expect(Object.keys(s.released)).toEqual(["ep1.open"]);
  });
  it("follows the planned cadence when solved on day one", () => {
    const s = emptyState();
    s.solved["ep1.restore"] = at("2026-12-04T18:00").toISOString();
    tick(content, s, at("2026-12-04T18:00"));
    expect(s.released["ep1.restored"]).toBeTruthy();
    expect(s.released["ep1.evening"]).toBeUndefined();
    tick(content, s, at("2026-12-08T07:01"));
    expect(s.released["ep1.evening"]).toBe(at("2026-12-04T22:00").toISOString());
    expect(s.released["ep1.d1"]).toBe(at("2026-12-05T07:00").toISOString());
    expect(s.released["ep1.d2"]).toBe(at("2026-12-06T07:00").toISOString());
    expect(s.released["ep1.d3"]).toBe(at("2026-12-07T07:00").toISOString());
    expect(s.released["ep2.open"]).toBe(at("2026-12-08T07:00").toISOString());
  });
  it("keeps the sequence when the puzzle is solved late", () => {
    const s = emptyState();
    tick(content, s, at("2026-12-09T20:00"));
    s.solved["ep1.restore"] = at("2026-12-09T20:00").toISOString();
    tick(content, s, at("2026-12-09T20:00"));
    expect(s.released["ep1.d1"]).toBeUndefined();
    expect(s.released["ep2.open"]).toBeUndefined();
    tick(content, s, at("2026-12-10T07:30"));
    expect(s.released["ep1.d1"]).toBeTruthy();
    expect(s.released["ep2.open"]).toBeTruthy();
    expect(s.released["ep1.d2"]).toBeUndefined();
  });
  it("is idempotent", () => {
    const s = emptyState();
    s.solved["ep1.restore"] = at("2026-12-04T18:00").toISOString();
    tick(content, s, at("2026-12-06T12:00"));
    const snap = JSON.stringify(s.released);
    expect(tick(content, s, at("2026-12-06T12:00"))).toEqual([]);
    expect(JSON.stringify(s.released)).toBe(snap);
  });
  it("honours hold and force", () => {
    const s = emptyState();
    s.overrides["ep1.open"] = { hold: true };
    tick(content, s, at("2026-12-05T12:00"));
    expect(s.released["ep1.open"]).toBeUndefined();
    s.overrides["ep2.open"] = { force: true };
    tick(content, s, at("2026-12-05T12:00"));
    expect(s.released["ep2.open"]).toBeTruthy();
  });
});

describe("puzzles", () => {
  it("RP-7 accepts the dock tally and nothing else", () => {
    expect(check(content, "ep1.restore", { d1: "5", d2: "4", d3: "0", d4: "6" }, 1).ok).toBe(true);
    const wrong = check(content, "ep1.restore", { d1: "5", d2: "4", d3: "5", d4: "6" }, 1);
    expect(wrong.ok).toBe(false);
    expect(wrong.text).toMatch(/Dock 3/);
    expect(check(content, "ep1.restore", { d1: "7", d2: "4", d3: "0", d4: "6" }, 1).text).toMatch(/Dock 1/);
  });
  it("RP-7 answer follows from the receiving records", () => {
    const s = emptyState();
    tick(content, s, at("2026-12-04T12:00"));
    const w = makeWorld(content, s, at("2026-12-04T12:00"));
    const tally = [1, 2, 3, 4].map((d) => shipments(w).filter((x) => x.stage.dock === d && x.stage.status === "RECEIVED").reduce((a, x) => a + x.s.pallets, 0));
    expect(tally.join("")).toBe("5406");
  });
  it("RP-12 accepts SLEIGH in any reasonable typing", () => {
    for (const key of ["SLEIGH", "sleigh", " s-l-e-i-g-h "]) expect(check(content, "ep2.relink", { key }, 1).ok).toBe(true);
    expect(check(content, "ep2.relink", { key: "HGIELS" }, 1).text).toMatch(/order/);
  });
  it("RP-12 answer follows from the receiving records", () => {
    const pos = ["PO-40112", "PO-40127", "PO-40139", "PO-40151", "PO-40164", "PO-40178"];
    expect(pos.map((po) => content.shipments.find((s) => s.po === po)!.via[0]).join("")).toBe("SLEIGH");
  });
  it("releases hints by attempts and by parent", () => {
    const s = emptyState();
    expect(hintLevel(content, s, "ep1.restore")).toBe(0);
    s.attempts["ep1.restore"] = 3;
    expect(hintLevel(content, s, "ep1.restore")).toBe(1);
    s.hints["ep1.restore"] = 3;
    expect(hintLevel(content, s, "ep1.restore")).toBe(3);
  });
});

describe("disclosure", () => {
  it("shows nothing from later stages in recovery mode", () => {
    const s = emptyState();
    tick(content, s, at("2026-12-04T12:00"));
    const w = makeWorld(content, s, at("2026-12-04T12:00"));
    expect(w.profile).toBe(false);
    expect(w.messages().every((m) => !m.when)).toBe(true);
    expect(w.open("procurement")).toBe(false);
    expect(w.see(w.content.docs).some((d) => d.id === "rp-12")).toBe(false);
    expect(shipments(w).length).toBe(8);
  });
  it("keeps the ledger consistent: 4,000 walrus once the late truck lands", () => {
    const s = emptyState();
    s.solved["ep1.restore"] = at("2026-12-04T18:00").toISOString();
    tick(content, s, at("2026-12-04T18:00"));
    let w = makeWorld(content, s, at("2026-12-04T18:00"));
    expect(stock(w).find((r) => r.sku === "TY-A-1041")!.units).toBe(3400);
    tick(content, s, at("2026-12-05T08:00"));
    w = makeWorld(content, s, at("2026-12-05T08:00"));
    expect(stock(w).find((r) => r.sku === "TY-A-1041")!.units).toBe(4000);
  });
});
