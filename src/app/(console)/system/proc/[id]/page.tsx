import Link from "next/link";
import { notFound } from "next/navigation";
import { getWorld } from "@/lib/world";
import { Panel } from "@/components/ui";
import { ProcForm } from "@/components/ProcForm";

export default async function Proc({ params }: { params: Promise<{ id: string }> }) {
  const w = await getWorld();
  const { id } = await params;
  const doc = w.see(w.content.docs).find((d) => d.id === id);
  if (!doc) notFound();
  const pz = doc.puzzle ? w.content.puzzles.find((p) => p.id === doc.puzzle) : undefined;
  const live = pz && w.has(pz.available);
  const done = pz ? w.state.solved[pz.id] : undefined;
  const hints = pz ? pz.hints.slice(0, w.hintLevel(pz.id)) : [];
  // Rebuilt field by field so nothing else authored on an item or slot can ride along.
  // A still is offered only if it is approved and released; `still` says one was meant.
  const items = pz?.items?.map((it) => ({ id: it.id, label: it.label, still: !!it.media, img: it.media && w.media(it.media) ? `/media/${it.media}` : undefined, slots: it.slots?.map((s) => ({ id: s.id, label: s.label })) }));
  const slots = pz?.slots?.map((s) => ({ id: s.id, label: s.label }));
  return (
    <div className="proc">
      <h1>{doc.code} {doc.title}</h1>
      <p><Link href="/system">System Status</Link> &middot; <span className="dim">{doc.rev}</span></p>
      <Panel title="Procedure">
        {doc.body.map((b, i) => <p key={i} style={{ margin: "0 0 6px" }}>{b}</p>)}
        {live && pz && (
          <>
            {pz.intro.map((b, i) => <p key={i} style={{ margin: "0 0 6px" }}>{b}</p>)}
            {pz.steps && <ol>{pz.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>}
          </>
        )}
      </Panel>
      {live && pz && (
        <Panel title={done ? "Completed" : "Enter verification"}>
          {done ? (
            <div className="result good">{pz.success}<br /><span className="mono" style={{ fontWeight: "normal" }}>{w.fmt(new Date(done))} {w.content.facility.tzLabel} &middot; {w.content.facility.terminal}</span></div>
          ) : (
            // Only the shape of the form goes to the browser; answers stay on the server.
            <ProcForm id={pz.id} kind={pz.kind} submit={pz.submit ?? "Submit"}
              fields={pz.fields} options={pz.options} symbols={pz.symbols}
              length={Array.isArray(pz.answer) ? pz.answer.length : pz.length} items={items} slots={slots} />
          )}
          {!done && hints.map((h, i) => <div key={i} className="note"><i>{h.from}</i>{h.text}</div>)}
        </Panel>
      )}
    </div>
  );
}
