import { getWorld } from "@/lib/world";
import { shipments } from "@/lib/ledger";
import { Panel, Status } from "@/components/ui";
import { parts } from "@/lib/time";

export const metadata = { title: "Receiving" };

export default async function Receiving({ searchParams }: { searchParams: Promise<{ dock?: string; q?: string }> }) {
  const w = await getWorld();
  const { dock, q } = await searchParams;
  const all = shipments(w);
  const needle = (q ?? "").trim().toUpperCase().slice(0, 40);
  const list = all.filter((x) =>
    (!dock || String(x.stage.dock ?? "A") === dock) &&
    (!needle || `${x.s.id} ${x.s.po} ${x.s.via} ${x.s.carrier}`.toUpperCase().includes(needle)));
  const dayKey = (d: Date) => w.fmt(d, { time: false });
  const days = [...new Set(list.map((x) => dayKey(x.at)))];
  const p = parts(w.time({ ts: w.content.facility.snapshot }), w.tz);
  return (
    <>
      <h1>Receiving</h1>
      {!w.profile && <p className="dim">Recovery mode: showing the snapshot date only ({p.day} DEC {p.year}). Live records resume when the operator profile is restored.</p>}
      <form className="bar" method="get">
        <label>Dock <select name="dock" defaultValue={dock ?? ""}>
          <option value="">All</option><option value="1">Dock 1</option><option value="2">Dock 2</option><option value="3">Dock 3</option><option value="4">Dock 4</option><option value="A">Apron (air)</option>
        </select></label>
        <label>Find <input type="search" name="q" defaultValue={q ?? ""} placeholder="PO, carrier, company" /></label>
        <button>Apply</button>
      </form>
      {days.length === 0 && <p>No records match.</p>}
      {days.map((d) => {
        const rows = list.filter((x) => dayKey(x.at) === d).reverse();
        return (
          <Panel key={d} title={`Inbound shipments ${d}`} flush>
            <div className="scroll"><table>
              <thead><tr><th>Receipt</th><th>Time</th><th>Carrier</th><th>Purchase order</th><th>Billed via</th><th>Dock</th><th className="n">Pallets</th><th>Contents</th><th>Status</th></tr></thead>
              <tbody>
                {rows.map(({ s, stage, at }) => (
                  <tr key={s.id}>
                    <td className="c">{s.id}</td>
                    <td className="c">{w.fmt(at, { date: false })}</td>
                    <td>{s.carrier}<span className="sub">{s.mode}</span></td>
                    <td className="c">{s.po}</td>
                    <td>{s.via}</td>
                    <td>{stage.dock ? `Dock ${stage.dock}` : "Apron"}</td>
                    <td className="n">{s.pallets}</td>
                    <td>{s.lines.map((l) => {
                      const pr = w.content.products.find((x) => x.sku === l.sku);
                      return <span key={l.sku}>{l.qty.toLocaleString("en-US")} &times; {pr?.name ?? l.sku}</span>;
                    })}{stage.note && <span className="sub">{stage.note}</span>}</td>
                    <td><Status v={stage.status} /></td>
                  </tr>
                ))}
                <tr className="total"><td colSpan={6}>Pallets received, {d}</td><td className="n">{rows.filter((x) => x.stage.status === "RECEIVED").reduce((a, x) => a + x.s.pallets, 0)}</td><td colSpan={2}></td></tr>
              </tbody>
            </table></div>
          </Panel>
        );
      })}
    </>
  );
}
