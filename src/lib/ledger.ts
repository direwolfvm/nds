import type { World } from "./world";
import type { Shipment, ShipmentStage } from "./types";

// The inventory ledger: on-hand is derived, never typed in, so every screen agrees.

export interface ShipmentView { s: Shipment; stage: ShipmentStage; at: Date }

export function shipments(w: World): ShipmentView[] {
  return w.see(w.content.shipments)
    .map((s) => {
      const st = w.stage(s.stages)!;
      const gate = st.when ? st : { ...st, when: s.when };
      return { s, stage: st, at: w.time(gate) };
    })
    .sort((a, b) => b.at.getTime() - a.at.getTime());
}

export interface StockRow { sku: string; name: string; cat: string; zone: string; units: number; pallets: number; need: number; media?: string }

export function stock(w: World): StockRow[] {
  const got = new Map<string, number>();
  for (const { s, stage } of shipments(w)) {
    if (stage.status !== "RECEIVED") continue;
    for (const l of s.lines) got.set(l.sku, (got.get(l.sku) ?? 0) + l.qty);
  }
  return w.content.products.map((p) => {
    // After the final dispatch the building is empty: every count is zero.
    const units = w.flags.empty ? 0 : p.base + (got.get(p.sku) ?? 0);
    return { sku: p.sku, name: p.name, cat: p.cat, zone: p.zone, units, pallets: Math.ceil(units / p.perPallet), need: p.need, media: p.media };
  });
}

export function byCategory(rows: StockRow[]) {
  const m = new Map<string, { cat: string; skus: number; units: number; pallets: number; need: number }>();
  for (const r of rows) {
    const c = m.get(r.cat) ?? { cat: r.cat, skus: 0, units: 0, pallets: 0, need: 0 };
    c.skus++; c.units += r.units; c.pallets += r.pallets; c.need += r.need;
    m.set(r.cat, c);
  }
  return [...m.values()];
}

export const isToy = (r: { sku: string }) => r.sku.startsWith("TY-");
export const num = (n: number) => n.toLocaleString("en-US");
/** Share as a percentage; an empty building is 0.0%, not NaN. */
export const pct = (part: number, whole: number) => (whole ? (100 * part) / whole : 0).toFixed(1);
