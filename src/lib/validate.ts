import type { Content, Gate } from "./types";
import { applyDelay, parseZoned, NY } from "./time";
import { check } from "./engine";

/** Static checks over authored content. Returns human-readable problems. */
export function validate(c: Content): string[] {
  const errs: string[] = [];
  const events = new Set(c.events.map((e) => e.id));
  const puzzles = new Set(c.puzzles.map((p) => p.id));
  const media = new Set(c.media.map((m) => m.id));
  const skus = new Set(c.products.map((p) => p.sku));
  const dup = (name: string, ids: string[]) => ids.forEach((id, i) => { if (ids.indexOf(id) !== i) errs.push(`${name}: duplicate id ${id}`); });
  dup("events", c.events.map((e) => e.id));
  dup("puzzles", c.puzzles.map((p) => p.id));
  dup("messages", c.messages.map((m) => m.id));
  dup("products", c.products.map((p) => p.sku));
  dup("shipments", c.shipments.map((s) => s.id));
  dup("media", c.media.map((m) => m.id));
  dup("docs", c.docs.map((d) => d.id));

  const gate = (where: string, g: Gate) => {
    if (g.when && !events.has(g.when)) errs.push(`${where}: unknown event in when: ${g.when}`);
    if (g.until && !events.has(g.until)) errs.push(`${where}: unknown event in until: ${g.until}`);
  };
  // Modules may point at events of episodes that are not written yet.
  const future = /^ep[3-6]\./;

  for (const e of c.events) {
    for (const a of e.after ?? []) if (!events.has(a)) errs.push(`event ${e.id}: unknown event in after: ${a}`);
    for (const p of e.puzzles ?? []) if (!puzzles.has(p)) errs.push(`event ${e.id}: unknown puzzle ${p}`);
    try { if (e.at) parseZoned(e.at, NY); if (e.delay) applyDelay(new Date(), e.delay); } catch (x) { errs.push(`event ${e.id}: ${(x as Error).message}`); }
    if (e.delay && !(e.after?.length || e.puzzles?.length)) errs.push(`event ${e.id}: delay needs after or puzzles to be relative to`);
    if (!e.at && !e.after?.length && !e.puzzles?.length && !e.approval) errs.push(`event ${e.id}: no release condition`);
  }
  // cycles
  const seen = new Map<string, number>();
  const visit = (id: string): boolean => {
    if (seen.get(id) === 1) return true;
    if (seen.get(id) === 2) return false;
    seen.set(id, 1);
    const e = c.events.find((x) => x.id === id);
    const bad = (e?.after ?? []).some(visit);
    seen.set(id, 2);
    return bad;
  };
  for (const e of c.events) if (visit(e.id)) errs.push(`event ${e.id}: dependency cycle`);

  for (const m of c.modules) {
    if (m.open && m.open !== "never" && !events.has(m.open) && !future.test(m.open)) errs.push(`module ${m.id}: unknown open event ${m.open}`);
    m.denials.forEach((d) => gate(`module ${m.id} denial`, d));
  }
  for (const p of c.puzzles) {
    if (p.available && !events.has(p.available)) errs.push(`puzzle ${p.id}: unknown event ${p.available}`);
    if (!c.events.some((e) => e.puzzles?.includes(p.id))) errs.push(`puzzle ${p.id}: solving it releases nothing`);
    if (!c.docs.some((d) => d.puzzle === p.id)) errs.push(`puzzle ${p.id}: no procedure document presents it`);
    if (!p.hints?.length) errs.push(`puzzle ${p.id}: no hints`);
    if (!p.wrong?.length) errs.push(`puzzle ${p.id}: no wrong-answer text`);
    for (const it of p.items ?? []) if (it.media && !media.has(it.media)) errs.push(`puzzle ${p.id}: unknown media ${it.media}`);
    for (const f of p.feedback ?? []) { try { new RegExp(f.match); } catch { errs.push(`puzzle ${p.id}: bad feedback pattern ${f.match}`); } }
    // The authored solution must pass its own check.
    const input: Record<string, string> = {};
    if (p.kind === "code") {
      if (!p.answers?.length) errs.push(`puzzle ${p.id}: no answers`);
      const a = p.answers?.[0] ?? "";
      const fs = p.fields ?? [];
      if (fs.length > 1) fs.forEach((f, i) => (input[f.id] = a[i] ?? "")); else input[fs[0]?.id ?? "code"] = a;
    } else if (p.kind === "select") input.choice = String(p.answer);
    else if (p.kind === "sequence") (p.answer as string[]).forEach((v, i) => (input[`s${i}`] = v));
    else if (p.kind === "match") Object.assign(input, p.answer);
    if (p.kind === "match") for (const it of p.items ?? []) {
      const want = (p.answer as Record<string, string>)[it.id];
      if (!(it.slots ?? p.slots ?? []).some((x) => x.id === want)) errs.push(`puzzle ${p.id}: answer for ${it.id} is not one of its choices`);
    }
    if (!check(c, p.id, input, 1).ok) errs.push(`puzzle ${p.id}: authored answer does not pass`);
  }
  for (const s of c.shipments) {
    gate(`shipment ${s.id}`, s);
    s.stages.forEach((st) => gate(`shipment ${s.id} stage`, st));
    if (!s.stages.length) errs.push(`shipment ${s.id}: no stages`);
    if (s.stages[0].when) errs.push(`shipment ${s.id}: first stage must be ungated`);
    for (const l of s.lines) if (!skus.has(l.sku)) errs.push(`shipment ${s.id}: unknown sku ${l.sku}`);
    const pal = s.lines.reduce((a, l) => a + Math.ceil(l.qty / (c.products.find((p) => p.sku === l.sku)?.perPallet ?? 1)), 0);
    if (pal !== s.pallets) errs.push(`shipment ${s.id}: ${s.pallets} pallets stated, lines make ${pal}`);
    for (const st of s.stages) if (!st.ts && !st.rel && !(st.when ?? s.when)) errs.push(`shipment ${s.id}: stage has no time`);
  }
  for (const m of c.messages) {
    gate(`message ${m.id}`, m);
    if (!m.ts && !m.when) errs.push(`message ${m.id}: needs ts or when`);
    if (m.media && !media.has(m.media)) errs.push(`message ${m.id}: unknown media ${m.media}`);
  }
  for (const d of c.docs) { gate(`doc ${d.id}`, d); if (d.puzzle && !puzzles.has(d.puzzle)) errs.push(`doc ${d.id}: unknown puzzle ${d.puzzle}`); }
  c.dashboard.forEach((d, i) => gate(`dashboard[${i}]`, d));
  c.jobs.forEach((j) => gate(`job ${j.id}`, j));
  for (const t of c.tables) {
    gate(`table ${t.id}`, t);
    if (!c.modules.some((m) => m.id === t.module)) errs.push(`table ${t.id}: unknown module ${t.module}`);
    t.rows.forEach((r) => gate(`table ${t.id} row`, r));
  }
  for (const cam of c.cameras) {
    gate(`camera ${cam.id}`, cam);
    for (const f of cam.feeds) { gate(`camera ${cam.id} feed`, f); if (f.media && !media.has(f.media)) errs.push(`camera ${cam.id}: unknown media ${f.media}`); }
  }
  for (const a of c.media) {
    gate(`media ${a.id}`, a);
    if (a.status === "approved" && !a.file) errs.push(`media ${a.id}: approved without a file`);
  }
  for (const p of c.products) if (p.media && !media.has(p.media)) errs.push(`product ${p.sku}: unknown media ${p.media}`);
  return errs;
}
