"use client";
import { useActionState, useRef, useState } from "react";
import { submitProcedure, type ProcResult } from "@/lib/actions";

type Opt = { id: string; label: string; glyph?: string };
type Item = Opt & { still?: boolean; img?: string; slots?: Opt[] };

export function ProcForm(p: {
  id: string; kind: string; submit: string;
  fields?: { id: string; label: string }[]; options?: Opt[]; symbols?: Opt[]; length?: number; items?: Item[]; slots?: Opt[];
}) {
  const [res, action, pending] = useActionState<ProcResult | null, FormData>(submitProcedure, null);
  // Values are held here so a rejected attempt leaves the entry on screen.
  const [vals, setVals] = useState<Record<string, string>>({});
  const form = useRef<HTMLFormElement>(null);
  const set = (k: string, v: string) => setVals((o) => ({ ...o, [k]: v }));
  const fields = p.fields ?? [];
  const digits = fields.length > 1;
  const focus = (id: string) => (form.current?.elements.namedItem(id) as HTMLInputElement | null)?.focus();

  // One box per digit: typing or pasting several characters spills into the boxes that follow.
  const typeDigits = (i: number, raw: string) => {
    const chars = raw.replace(/\s/g, "").slice(0, fields.length - i).split("");
    setVals((o) => {
      const n = { ...o };
      if (!chars.length) n[fields[i].id] = "";
      chars.forEach((c, k) => (n[fields[i + k].id] = c));
      return n;
    });
    if (chars.length) focus(fields[Math.min(i + chars.length, fields.length - 1)].id);
  };

  const pick = (name: string, label: string, opts: Opt[] | undefined) => (
    <label key={name}>{label}
      <select name={name} value={vals[name] ?? ""} onChange={(e) => set(name, e.target.value)}>
        <option value="">Select</option>
        {opts?.map((o) => <option key={o.id} value={o.id}>{o.glyph ? `${o.glyph} ` : ""}{o.label}</option>)}
      </select>
    </label>
  );

  const stills = p.kind === "match" && !!p.items?.some((it) => it.still);

  return (
    <form action={action} autoComplete="off" ref={form}>
      <input type="hidden" name="_proc" value={p.id} />
      {stills && (
        <div className="stills">
          {p.items!.map((it) => (
            <div key={it.id} className="still">
              {it.img
                ? <a className="cam" href={it.img} target="_blank" rel="noreferrer" title="Open full size">
                    <img src={it.img} alt={`Picture from ${it.label}`} loading="lazy" />
                    <span className="osd t"><span>{it.label.toUpperCase()}</span><span>NO NAME</span></span>
                  </a>
                : <div className="cam none">NO PICTURE STORED</div>}
              {pick(it.id, it.label, it.slots ?? p.slots)}
            </div>
          ))}
        </div>
      )}
      <div className="fields">
        {p.kind === "code" && fields.map((f, i) => (
          <label key={f.id}>{f.label}
            <input name={f.id} type="text" className={digits ? "digit" : "word"} maxLength={digits ? undefined : 24}
              inputMode={digits ? "numeric" : "text"} autoCapitalize="characters" autoCorrect="off" spellCheck={false}
              value={vals[f.id] ?? ""}
              onFocus={(e) => e.currentTarget.select()}
              onKeyDown={digits ? (e) => { if (e.key === "Backspace" && !vals[f.id] && i > 0) focus(fields[i - 1].id); } : undefined}
              onChange={(e) => (digits ? typeDigits(i, e.target.value) : set(f.id, e.target.value))} />
          </label>
        ))}
        {p.kind === "select" && pick("choice", "Record", p.options)}
        {p.kind === "sequence" && Array.from({ length: p.length ?? 0 }, (_, i) => pick(`s${i}`, `Step ${i + 1}`, p.symbols))}
        {p.kind === "match" && !stills && p.items?.map((it) => pick(it.id, it.label, it.slots ?? p.slots))}
        <button disabled={pending}>{pending ? "Checking" : p.submit}</button>
      </div>
      {res && <div key={res.n} className={`result ${res.ok ? "good" : "bad"}`} role="status">{res.text}</div>}
    </form>
  );
}
