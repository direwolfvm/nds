import Link from "next/link";
import { getWorld } from "@/lib/world";
import { byCategory, isToy, num, pct, shipments, stock } from "@/lib/ledger";
import { Panel, Photo, Status } from "@/components/ui";
import { MessageList } from "@/components/Messages";
import { parts } from "@/lib/time";

export const metadata = { title: "Operations Dashboard" };

export default async function Dashboard() {
  const w = await getWorld();
  const rows = stock(w);
  const cats = byCategory(rows);
  const units = rows.reduce((a, r) => a + r.units, 0);
  const toyUnits = rows.filter(isToy).reduce((a, r) => a + r.units, 0);
  const pallets = rows.reduce((a, r) => a + r.pallets, 0);
  const ships = shipments(w);
  const day = (d: Date) => { const p = parts(d, w.tz); return `${p.year}${p.month}${p.day}`; };
  const ref = w.profile ? w.now : w.time({ ts: w.content.facility.snapshot });
  const today = ships.filter((x) => day(x.at) === day(ref));
  const transit = ships.filter((x) => x.stage.status !== "RECEIVED");
  const msgs = w.messages();
  const alerts = msgs.filter((m) => m.kind === "alert");
  const tickets = msgs.filter((m) => m.kind === "ticket" && m.status === "OPEN");
  const openTickets = new Set(tickets.map((t) => t.subject.replace(/^Re: /, "").slice(0, 7))).size;
  const d = w.stage(w.content.dashboard)?.values ?? {};
  return (
    <>
      <h1>Operations Dashboard <span className="dim" style={{ fontWeight: "normal" }}>{w.content.facility.facility.id} {w.content.facility.facility.name}</span></h1>
      <div className="tiles">
        <div className="tile"><b>{num(units)}</b><span>Units on hand</span></div>
        <div className="tile"><b>{num(pallets)}</b><span>Pallet positions</span></div>
        <div className="tile"><b>{rows.filter((r) => r.units > 0).length}</b><span>Active SKUs</span></div>
        <div className="tile"><b>{today.length}</b><span>Inbound {w.profile ? "today" : "(snapshot day)"}</span></div>
        <div className={`tile ${transit.length ? "warn" : ""}`}><b>{transit.length}</b><span>In transit / late</span></div>
        <div className={`tile ${openTickets ? "warn" : ""}`}><b>{openTickets}</b><span>Open maintenance</span></div>
        <div className="tile"><b>{d.staff ?? "—"}</b><span>Staff on site</span></div>
        <div className={`tile ${alerts.length ? "crit" : ""}`}><b>{alerts.length}</b><span>Active alerts</span></div>
      </div>
      <div className="grid">
        <div>
          <Panel title="Alerts" flush><MessageList w={w} list={alerts} ack /></Panel>
          <Panel title="Stock by category" flush>
            <div className="scroll"><table>
              <thead><tr><th>Category</th><th className="n">SKUs</th><th className="n">Units</th><th className="n">Share</th></tr></thead>
              <tbody>
                {cats.map((c) => (
                  <tr key={c.cat}><td>{c.cat}</td><td className="n">{c.skus}</td><td className="n">{num(c.units)}</td><td className="n">{pct(c.units, units)}%</td></tr>
                ))}
                <tr className="total"><td>Toys and games, all categories</td><td className="n">{rows.filter(isToy).length}</td><td className="n">{num(toyUnits)}</td><td className="n">{pct(toyUnits, units)}%</td></tr>
              </tbody>
            </table></div>
            <div className="body"><Link href="/inventory">Inventory</Link></div>
          </Panel>
        </div>
        <div>
          <Panel title="Site conditions">
            <Photo w={w} id={String(w.flags.siteImage ?? "site-ext-01")} />
            <table className="kv" style={{ marginTop: 8 }}><tbody>
              <tr><th>Outside temperature</th><td>{d.temp} &deg;C</td></tr>
              <tr><th>Wind</th><td>{d.wind} km/h</td></tr>
              <tr><th>Sky</th><td>{d.sky}</td></tr>
              <tr><th>Shift</th><td>{d.shift}</td></tr>
            </tbody></table>
          </Panel>
          <Panel title="Docks" flush>
            <table><tbody>
              {[1, 2, 3, 4].map((n) => {
                const fault = n === 3 && d.dock3 === "FAULT";
                const last = ships.find((x) => x.stage.dock === n && x.stage.status === "RECEIVED");
                return (
                  <tr key={n}><td>Dock {n}</td><td><Status v={fault ? "FAULT" : "OK"} /></td>
                    <td className="dim">{fault ? "Door closed, tagged out (MT-2291)" : last ? `Last: ${last.s.carrier}, ${w.fmt(last.at)}` : "—"}</td></tr>
                );
              })}
              <tr><td>Apron (air)</td><td><Status v="OK" /></td><td className="dim">Unscheduled arrivals possible</td></tr>
            </tbody></table>
            <div className="body"><Link href="/receiving">Receiving</Link></div>
          </Panel>
          <Panel title="Latest notices" flush>
            <MessageList w={w} list={msgs.filter((m) => m.kind !== "alert").slice(0, 3)} />
            <div className="body"><Link href="/comms">Notices &amp; Messages</Link></div>
          </Panel>
        </div>
      </div>
    </>
  );
}
