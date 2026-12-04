import Link from "next/link";
import { getWorld } from "@/lib/world";
import { Panel, Status } from "@/components/ui";

export const metadata = { title: "System Status" };

export default async function System() {
  const w = await getWorld();
  const f = w.content.facility;
  const d = w.stage(w.content.dashboard)?.values ?? {};
  const docs = w.see(w.content.docs);
  return (
    <>
      <h1>System Status</h1>
      <div className="grid">
        <Panel title="This terminal" flush>
          <table className="kv"><tbody>
            <tr><th>Terminal</th><td className="c">{f.terminal}</td></tr>
            <tr><th>Class</th><td>RT (remote). Marked for decommissioning 2022.</td></tr>
            <tr><th>Mode</th><td>{w.profile ? <Status v="ONLINE" /> : <Status v="RECOVERY" />}</td></tr>
            <tr><th>Operator profile</th><td>{w.profile ? "REMOTE OPERATOR (GUEST)" : "Not loaded. See procedure RP-7."}</td></tr>
            <tr><th>Clearance</th><td className="c">C0</td></tr>
            <tr><th>Snapshot</th><td className="c">{w.fmt(w.time({ ts: f.snapshot }))} {f.tzLabel}</td></tr>
            <tr><th>HQ link</th><td><Status v={String(d.link ?? "—")} /></td></tr>
            <tr><th>Software</th><td>{f.system.name} {f.system.version} build {f.system.build}</td></tr>
          </tbody></table>
        </Panel>
        <Panel title="Procedures" flush>
          <table>
            <thead><tr><th>No.</th><th>Title</th><th>Revision</th><th>State</th></tr></thead>
            <tbody>
              {docs.map((x) => {
                const pz = x.puzzle ? w.content.puzzles.find((p) => p.id === x.puzzle) : undefined;
                const live = pz && w.has(pz.available);
                return (
                  <tr key={x.id}>
                    <td className="c">{x.code}</td>
                    <td><Link href={`/system/proc/${x.id}`}>{x.title}</Link></td>
                    <td className="dim">{x.rev}</td>
                    <td>{live ? (w.solved(pz!.id) ? <Status v="COMPLETE" /> : <Status v="REQUIRED" />) : <span className="dim">Reference</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Panel>
      </div>
      <Panel title="Scheduled jobs" flush>
        <div className="scroll"><table>
          <thead><tr><th>Job</th><th>Description</th><th>Schedule</th><th>Last run</th><th>Status</th><th>Detail</th></tr></thead>
          <tbody>
            {w.see(w.content.jobs).map((j, i) => (
              <tr key={i}><td className="c">{j.id}</td><td>{j.name}</td><td>{j.schedule}</td><td className="c">{j.last}</td><td><Status v={j.status} /></td><td className="dim">{j.detail}</td></tr>
            ))}
          </tbody>
        </table></div>
      </Panel>
    </>
  );
}
