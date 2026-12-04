import { acknowledge } from "@/lib/actions";
import type { Message } from "@/lib/types";
import type { World } from "@/lib/world";
import { Photo, Status } from "./ui";

export function MessageList({ w, list, ack }: { w: World; list: (Message & { at: Date })[]; ack?: boolean }) {
  if (!list.length) return <div className="body dim">No records.</div>;
  return (
    <div>
      {list.map((m) => (
        <div key={m.id} className={`msg ${m.level ?? ""}`}>
          <div className="top">
            <b>{m.subject}</b>
            {m.status && <Status v={m.status} />}
            {m.pin && <span className="st off">PINNED</span>}
          </div>
          <div className="who">
            {m.from}{m.to ? ` to ${m.to}` : ""} &middot; <span className="mono">{w.fmt(m.at)}</span> &middot; {m.board ?? "General"}
          </div>
          <p>{m.body.trim()}</p>
          <Photo w={w} id={m.media} className="photo thumbwide" />
          {ack && m.kind === "alert" && (
            w.state.acks[m.id]
              ? <p className="dim mono">ACK {w.content.facility.terminal} {w.fmt(new Date(w.state.acks[m.id]))}</p>
              : <form action={acknowledge} style={{ marginTop: 6 }}><input type="hidden" name="id" value={m.id} /><button>Acknowledge</button></form>
          )}
        </div>
      ))}
    </div>
  );
}
