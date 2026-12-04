import { notFound } from "next/navigation";
import { getWorld, type World } from "@/lib/world";
import { byCategory, num, stock } from "@/lib/ledger";
import { Denied, Panel, Status } from "@/components/ui";
import { CamView } from "@/components/CamView";
import { FloorPlan } from "@/components/FloorPlan";

// Every module without a bespoke screen: staged tables from content/tables,
// plus the two computed views (demand, cameras).

export default async function Module({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ cam?: string; feed?: string }> }) {
  const w = await getWorld();
  const { id } = await params;
  const m = w.content.modules.find((x) => x.id === id);
  if (!m || !w.has(m.hidden)) notFound();
  if (!w.open(id)) return <Denied w={w} m={m} />;
  const tables = w.see(w.content.tables).filter((t) => t.module === id);
  return (
    <>
      <h1>{m.label}</h1>
      {id === "demand" && <Demand w={w} />}
      {id === "security" && <Cameras w={w} sel={await searchParams} />}
      {tables.map((t) => (
        <Panel key={t.id} title={t.title} flush>
          {t.note && <div className="body dim">{t.note}</div>}
          <div className="scroll"><table>
            <thead><tr>{t.columns.map((c) => <th key={c.key} className={c.align === "r" ? "n" : ""}>{c.label}</th>)}</tr></thead>
            <tbody>
              {w.see(t.rows).map((r, i) => (
                <tr key={i}>{t.columns.map((c) => {
                  const v = r[c.key];
                  // A column keyed `photo` holds a media id; it shows only once that asset is released.
                  if (c.key === "photo") {
                    const a = v ? w.media(String(v)) : null;
                    return <td key={c.key}>{a ? <a className="badge" href={`/media/${a.id}`} target="_blank" rel="noreferrer"><img src={`/media/${a.id}`} alt={a.alt ?? ""} /></a> : <span className="dim">Not on file</span>}</td>;
                  }
                  return <td key={c.key} className={c.align === "r" ? "n" : ""}>{c.key === "status" && v ? <Status v={String(v)} /> : typeof v === "number" ? num(v) : v ?? ""}</td>;
                })}</tr>
              ))}
            </tbody>
          </table></div>
        </Panel>
      ))}
      {!tables.length && id !== "demand" && id !== "security" && <p className="dim">No records.</p>}
    </>
  );
}

function Demand({ w }: { w: World }) {
  const cats = byCategory(stock(w)).filter((c) => c.need > 0);
  const need = cats.reduce((a, c) => a + c.need, 0);
  const have = cats.reduce((a, c) => a + c.units, 0);
  const listed = !!w.flags.listStatus;
  return (
    <Panel title="Season requirement by category" flush>
      <div className="body dim">Source system: LTR-INTAKE. Requirement is fixed by the source and may not be edited at this facility.</div>
      <div className="scroll"><table>
        <thead><tr><th>Category</th><th className="n">Required</th><th className="n">On hand</th><th className="n">Outstanding</th><th>Source</th>{listed && <th>List status</th>}</tr></thead>
        <tbody>
          {cats.map((c) => (
            <tr key={c.cat}><td>{c.cat}</td><td className="n">{num(c.need)}</td><td className="n">{num(c.units)}</td><td className="n">{num(Math.max(0, c.need - c.units))}</td><td className="c">LTR-INTAKE</td>{listed && <td><Status v="VERIFIED" /></td>}</tr>
          ))}
          <tr className="total"><td>This facility (1 of 31)</td><td className="n">{num(need)}</td><td className="n">{num(have)}</td><td className="n">{num(Math.max(0, need - have))}</td><td></td>{listed && <td></td>}</tr>
        </tbody>
      </table></div>
    </Panel>
  );
}

function Cameras({ w, sel }: { w: World; sel: { cam?: string; feed?: string } }) {
  const cams = w.see(w.content.cameras);
  if (!cams.length) return <p className="dim">No camera channels assigned.</p>;
  const cam = cams.find((c) => c.id === sel.cam) ?? cams[0];
  const feeds = w.see(cam.feeds).map((f, i) => ({ ...f, i, at: f.live ? w.now : w.time(f) })).reverse();
  const feed = feeds.find((f) => String(f.i) === sel.feed) ?? feeds[0];
  const asset = feed?.media ? w.media(feed.media) : null;
  return (
    <div className="secgrid">
      <div>
        <Panel title={`${cam.id} ${cam.label}`} flush>
          {feed && asset
            ? <CamView key={asset.id} cam={cam.id} label={cam.location} src={`/media/${asset.id}`} video={asset.kind === "video"} live={!!feed.live} start={feed.at.getTime()} tz={w.tz} />
            : <div className="body dim">No signal.</div>}
          {feed?.note && <div className="body dim">{feed.note}</div>}
        </Panel>
        <Panel title="Site plan" flush>
          <FloorPlan cams={cams.map((c) => ({ id: c.id, label: c.label }))} sel={cam.id} />
        </Panel>
      </div>
      <div>
        <Panel title="Channels" flush>
          <table><tbody>{cams.map((c) => <tr key={c.id}><td className="c"><a href={`/m/security?cam=${c.id}`}>{c.id}</a></td><td>{c.label}</td></tr>)}</tbody></table>
        </Panel>
        <Panel title="Archive" flush>
          <table><tbody>{feeds.map((f) => (
            <tr key={f.i}><td className="c"><a href={`/m/security?cam=${cam.id}&feed=${f.i}`}>{f.live ? "LIVE" : w.fmt(f.at)}</a></td><td>{f.label}</td></tr>
          ))}</tbody></table>
        </Panel>
      </div>
    </div>
  );
}
