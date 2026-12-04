import Link from "next/link";
import { getWorld } from "@/lib/world";
import { byCategory, isToy, num, shipments, stock } from "@/lib/ledger";
import { Panel, Photo } from "@/components/ui";

export const metadata = { title: "Inventory" };

export default async function Inventory({ searchParams }: { searchParams: Promise<{ q?: string; zone?: string; sku?: string }> }) {
  const w = await getWorld();
  const { q, zone, sku } = await searchParams;
  const rows = stock(w);
  const units = rows.reduce((a, r) => a + r.units, 0);
  const toys = rows.filter(isToy).reduce((a, r) => a + r.units, 0);

  if (!w.profile) {
    return (
      <>
        <h1>Inventory</h1>
        <p className="dim">Recovery mode: summary only. Item detail requires an operator profile.</p>
        <Panel title="Stock summary at snapshot" flush>
          <table>
            <thead><tr><th>Category</th><th className="n">SKUs</th><th className="n">Units</th><th className="n">Pallets</th></tr></thead>
            <tbody>
              {byCategory(rows).map((c) => <tr key={c.cat}><td>{c.cat}</td><td className="n">{c.skus}</td><td className="n">{num(c.units)}</td><td className="n">{num(c.pallets)}</td></tr>)}
              <tr className="total"><td>All stock</td><td className="n">{rows.length}</td><td className="n">{num(units)}</td><td className="n">{num(rows.reduce((a, r) => a + r.pallets, 0))}</td></tr>
            </tbody>
          </table>
        </Panel>
        <p>Toys and games: {num(toys)} of {num(units)} units ({(100 * toys / units).toFixed(1)}%).</p>
      </>
    );
  }

  const item = sku ? rows.find((r) => r.sku === sku) : undefined;
  if (item) {
    const receipts = shipments(w).filter((x) => x.s.lines.some((l) => l.sku === item.sku));
    return (
      <>
        <h1>Inventory <span className="dim" style={{ fontWeight: "normal" }}>{item.sku}</span></h1>
        <p><Link href="/inventory">Back to list</Link></p>
        <Panel title={item.name}>
          <Photo w={w} id={item.media} className="photo thumb" />
          <table className="kv" style={{ maxWidth: 420 }}><tbody>
            <tr><th>SKU</th><td className="c">{item.sku}</td></tr>
            <tr><th>Category</th><td>{item.cat}</td></tr>
            <tr><th>Zone</th><td>Zone {item.zone}</td></tr>
            <tr><th>Units on hand</th><td className="c">{num(item.units)}</td></tr>
            <tr><th>Pallets</th><td className="c">{num(item.pallets)}</td></tr>
            <tr><th>Reserved for</th><td>Consignee account 001</td></tr>
            <tr><th>Sales to date</th><td className="c">0</td></tr>
          </tbody></table>
          <div style={{ clear: "both" }} />
        </Panel>
        <Panel title="Recent receipts" flush>
          <table>
            <thead><tr><th>Receipt</th><th>Date</th><th>Purchase order</th><th>Billed via</th><th className="n">Units</th><th>Status</th></tr></thead>
            <tbody>
              {receipts.length === 0 && <tr><td colSpan={6} className="dim">None since 01 DEC.</td></tr>}
              {receipts.map(({ s, stage, at }) => (
                <tr key={s.id}><td className="c">{s.id}</td><td className="c">{w.fmt(at)}</td><td className="c">{s.po}</td><td>{s.via}</td>
                  <td className="n">{num(s.lines.find((l) => l.sku === item.sku)!.qty)}</td><td>{stage.status}</td></tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </>
    );
  }

  const needle = (q ?? "").trim().toUpperCase().slice(0, 40);
  const zones = [...new Set(rows.map((r) => r.zone))];
  const list = rows.filter((r) => (!zone || r.zone === zone) && (!needle || `${r.sku} ${r.name} ${r.cat}`.toUpperCase().includes(needle)));
  return (
    <>
      <h1>Inventory</h1>
      <form className="bar" method="get">
        <label>Find <input type="search" name="q" defaultValue={q ?? ""} placeholder="Name or SKU" /></label>
        <label>Zone <select name="zone" defaultValue={zone ?? ""}><option value="">All</option>{zones.map((z) => <option key={z} value={z}>Zone {z}</option>)}<option value="R">Zone R</option></select></label>
        <button>Search</button>
      </form>
      {zone === "R" ? (
        w.flags.zoneR ? (
          <Panel title="Zone R">
            <p>Zone R stock is held as hold cases and is counted by Special Technical Services, not by Inventory Control. One hold case is one pallet. Room taken up: 0.4 cubic metres.</p>
            <p>See <Link href="/m/zoner">Restricted Processing</Link>.</p>
          </Panel>
        ) : (
          <div className="err"><h2>Access denied</h2><div className="body"><p>Zone R stock is not counted by Inventory Control. Owner: Special Technical Services.</p></div></div>
        )
      ) : (
        <Panel title={`Stock on hand (${list.length} of ${rows.length} SKUs)`} flush>
          <div className="scroll"><table>
            <thead><tr><th>SKU</th><th>Description</th><th>Category</th><th>Zone</th><th className="n">Units</th><th className="n">Pallets</th></tr></thead>
            <tbody>
              {list.map((r) => (
                <tr key={r.sku}><td className="c"><Link href={`/inventory?sku=${r.sku}`}>{r.sku}</Link></td><td>{r.name}</td><td>{r.cat}</td><td>{r.zone}</td><td className="n">{num(r.units)}</td><td className="n">{num(r.pallets)}</td></tr>
              ))}
              <tr className="total"><td colSpan={4}>Total shown</td><td className="n">{num(list.reduce((a, r) => a + r.units, 0))}</td><td className="n">{num(list.reduce((a, r) => a + r.pallets, 0))}</td></tr>
            </tbody>
          </table></div>
        </Panel>
      )}
      <p className="dim">Toys and games: {num(toys)} of {num(units)} units ({(100 * toys / units).toFixed(1)}%). All stock is reserved for consignee account 001.</p>
    </>
  );
}
