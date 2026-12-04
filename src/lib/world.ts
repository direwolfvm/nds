import { cache } from "react";
import { loadContent } from "./content";
import { clock, getStore } from "./store";
import { flags, hintLevel, isReleased, moduleOpen, recordTime, stage, tick, visible } from "./engine";
import { fmt } from "./time";
import type { Gate, Message, State } from "./types";

// One world per request: load state, release whatever is due, expose helpers
// that only ever return content the family is allowed to see right now.

export const getWorld = cache(async () => {
  const content = loadContent();
  const store = getStore();
  let state = await store.read();
  const now = clock(state);
  const probe: State = structuredClone(state);
  if (tick(content, probe, now).length) {
    state = await store.mutate((s) => tick(content, s, clock(s)).length > 0);
  }
  return makeWorld(content, state, now);
});

export function makeWorld(content: ReturnType<typeof loadContent>, state: State, now: Date) {
  const tz = content.facility.timezone;
  const f = flags(content, state);
  const see = <T extends Gate>(list: T[]) => list.filter((r) => visible(state, r));
  const messages = (): (Message & { at: Date })[] =>
    [...see(content.messages), ...state.dynamic.filter((m) => visible(state, m))]
      .map((m) => ({ ...m, at: recordTime(state, tz, m, now) }))
      .filter((m) => m.at.getTime() <= now.getTime() + 1000)
      .sort((a, b) => b.at.getTime() - a.at.getTime());
  return {
    content, state, now, tz, flags: f,
    has: (id?: string) => isReleased(state, id),
    see,
    stage: <T extends Gate>(list: T[]) => stage(state, list),
    open: (moduleId: string) => moduleOpen(content, state, moduleId),
    time: (r: Gate & { ts?: string; rel?: string }) => recordTime(state, tz, r, now),
    fmt: (d: Date, o?: Parameters<typeof fmt>[2]) => fmt(d, tz, o),
    messages,
    solved: (id: string) => !!state.solved[id],
    hintLevel: (id: string) => hintLevel(content, state, id),
    profile: !!f.profile,
    media: (id: string) => content.media.find((a) => a.id === id && a.status === "approved" && !!a.file && visible(state, a)) ?? null,
  };
}

export type World = ReturnType<typeof makeWorld>;
