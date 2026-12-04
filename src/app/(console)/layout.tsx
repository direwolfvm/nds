import Link from "next/link";
import { getWorld } from "@/lib/world";
import { Clock } from "@/components/Clock";
import { NavLink } from "@/components/NavLink";

export const dynamic = "force-dynamic";

export default async function Console({ children }: { children: React.ReactNode }) {
  const w = await getWorld();
  const f = w.content.facility;
  const dash = w.stage(w.content.dashboard)?.values ?? {};
  const groups = [...new Set(w.content.modules.map((m) => m.group))];
  return (
    <>
      <header className="hdr">
        <Link href="/" className="logo" style={{ color: "#fff", textDecoration: "none" }}>
          <b>{f.short}</b>
          <span><i>{f.company}</i>{f.system.name} {f.system.long}</span>
        </Link>
        <div className="meta">
          <div><b>Facility</b> {f.facility.id} {f.facility.name}</div>
          <div><b>Terminal</b> {f.terminal} &nbsp; <b>Operator</b> {w.profile ? "REMOTE OPERATOR (GUEST)" : "— not loaded —"}</div>
          <div><b>Station time</b> <Clock start={w.now.getTime()} tz={w.tz} /> {f.tzLabel}</div>
        </div>
      </header>
      {!w.profile && (
        <div className="banner">
          RECOVERY MODE. Started from backup snapshot {w.fmt(w.time({ ts: f.snapshot }))}. Operator profile not loaded.{" "}
          <Link href="/system">System Status</Link>
        </div>
      )}
      <div className="frame">
        <nav className="side">
          <div>
            <h3>Operations</h3>
            <NavLink href="/" code="OPS" label="Operations Dashboard" exact />
          </div>
          {groups.map((g) => (
            <div key={g}>
              {g !== "Operations" && <h3>{g}</h3>}
              {w.content.modules.filter((m) => m.group === g && w.has(m.hidden)).map((m) => (
                <NavLink key={m.id} code={m.code} label={m.label} shut={!w.open(m.id)}
                  href={["receiving", "inventory", "comms", "system"].includes(m.id) ? `/${m.id}` : `/m/${m.id}`} />
              ))}
            </div>
          ))}
        </nav>
        <main>{children}</main>
      </div>
      <footer className="ftr">
        <span>{f.system.name} {f.system.version} build {f.system.build}</span>
        <span>HQ link: {String(dash.link ?? "—")}</span>
        <span>Session {f.terminal}/C0</span>
        <span>&copy; 2009-2026 {f.system.vendor}. Internal use only.</span>
      </footer>
    </>
  );
}
