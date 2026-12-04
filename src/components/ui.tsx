import type { ModuleDef } from "@/lib/types";
import type { World } from "@/lib/world";

export function Status({ v }: { v: string }) {
  const s = v.toUpperCase();
  const cls = /^(OK|RECEIVED|CLOSED|RUNNING|ONLINE|VERIFIED|RESTORED|SHELVED|COMPLETE)/.test(s) ? "ok"
    : /^(FAIL|FAULT|CRIT|REJECT|OFFLINE|MISSING)/.test(s) ? "crit"
    : /^(—|NO REPORT|RESTRICTED|WAITING|N\/A)/.test(s) ? "off" : "warn";
  return <span className={`st ${cls}`}>{s}</span>;
}

export function Panel({ title, children, flush }: { title: string; children: React.ReactNode; flush?: boolean }) {
  return (
    <section className="panel">
      <h2>{title}</h2>
      {flush ? children : <div className="body">{children}</div>}
    </section>
  );
}

/** The fictional refusal. Worded by content/modules.yaml. */
export function Denied({ w, m }: { w: World; m: ModuleDef }) {
  const d = w.stage(m.denials) ?? { title: "Access denied", text: "This function is not available.", ref: `${m.code}-0403` };
  return (
    <>
      <h1>{m.label}</h1>
      <div className="err">
        <h2>{d.title}</h2>
        <div className="body">
          <p>{d.text}</p>
          <dl>
            <dt>Reference</dt><dd>{d.ref ?? `${m.code}-0403`}</dd>
            <dt>Terminal</dt><dd>{w.content.facility.terminal}</dd>
            <dt>Time</dt><dd>{w.fmt(w.now)} {w.content.facility.tzLabel}</dd>
          </dl>
        </div>
      </div>
    </>
  );
}

export function Photo({ w, id, className = "photo" }: { w: World; id?: string; className?: string }) {
  const a = id ? w.media(id) : null;
  if (!a) return null;
  return <div className={className}><img src={`/media/${a.id}`} alt={a.alt ?? ""} /></div>;
}
