"use server";

import { revalidatePath } from "next/cache";
import { loadContent } from "./content";
import { check, isReleased, tick } from "./engine";
import { clock, getStore } from "./store";
import { limited } from "./access";

export interface ProcResult { ok: boolean; text: string; n: number }

/** A fictional procedure submission. Checked on the server; never locks anyone out. */
export async function submitProcedure(_prev: ProcResult | null, form: FormData): Promise<ProcResult> {
  const id = String(form.get("_proc") ?? "");
  const content = loadContent();
  const p = content.puzzles.find((x) => x.id === id);
  const store = getStore();
  const before = await store.read();
  if (!p || !isReleased(before, p.available)) return { ok: false, text: "Procedure not available.", n: Date.now() };
  if (before.solved[id]) return { ok: true, text: p.success, n: Date.now() };
  if (limited(`proc:${id}`, 15, 60_000)) {
    return { ok: false, text: "Verification service busy. Wait one minute and try again.", n: Date.now() };
  }
  const input: Record<string, string> = {};
  for (const [k, v] of form.entries()) if (typeof v === "string" && !k.startsWith("_") && !k.startsWith("$")) input[k] = v.slice(0, 64);
  const verdict = check(content, id, input, (before.attempts[id] ?? 0) + 1);
  await store.mutate((s) => {
    const now = clock(s);
    if (verdict.ok) {
      s.solved[id] ??= now.toISOString();
      s.log.push({ t: now.toISOString(), kind: "solved", detail: id });
      tick(content, s, now);
    } else if (verdict.text !== "No value entered.") {
      s.attempts[id] = (s.attempts[id] ?? 0) + 1;
      s.log.push({ t: now.toISOString(), kind: "attempt", detail: `${id}: ${Object.values(input).join(" ")}`.slice(0, 120) });
    }
  });
  if (verdict.ok) revalidatePath("/", "layout");
  return { ...verdict, n: Date.now() };
}

export async function acknowledge(form: FormData): Promise<void> {
  const id = String(form.get("id") ?? "").slice(0, 80);
  const content = loadContent();
  if (!content.messages.some((m) => m.id === id)) return;
  await getStore().mutate((s) => { if (s.acks[id]) return false; s.acks[id] = clock(s).toISOString(); });
  revalidatePath("/", "layout");
}
