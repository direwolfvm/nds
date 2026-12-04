import fs from "node:fs";
import path from "node:path";
import { emptyState, type State } from "./types";

// World state is one document: the family shares a single story.
// Production: Firestore (named database). Local: a JSON file in .data/.

export interface Store {
  read(): Promise<State>;
  /** Read-modify-write. `fn` may mutate and must return true if it changed anything. */
  mutate(fn: (s: State) => boolean | void): Promise<State>;
  reset(): Promise<void>;
}

const upgrade = (raw: Partial<State> | undefined): State => ({ ...emptyState(), ...(raw ?? {}) });

class FileStore implements Store {
  constructor(private file: string) {}
  async read() {
    try { return upgrade(JSON.parse(fs.readFileSync(this.file, "utf8"))); } catch { return emptyState(); }
  }
  async mutate(fn: (s: State) => boolean | void) {
    const s = await this.read();
    if (fn(s) !== false) {
      fs.mkdirSync(path.dirname(this.file), { recursive: true });
      const tmp = `${this.file}.${process.pid}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(s, null, 1));
      fs.renameSync(tmp, this.file);
    }
    return s;
  }
  async reset() { fs.rmSync(this.file, { force: true }); }
}

class FirestoreStore implements Store {
  private db: import("@google-cloud/firestore").Firestore | null = null;
  private async doc() {
    if (!this.db) {
      const { Firestore } = await import("@google-cloud/firestore");
      this.db = new Firestore({ databaseId: process.env.NDS_FIRESTORE_DB, ignoreUndefinedProperties: true });
    }
    return this.db.collection("world").doc("main");
  }
  async read() { return upgrade((await (await this.doc()).get()).data() as State | undefined); }
  async mutate(fn: (s: State) => boolean | void) {
    const ref = await this.doc();
    return this.db!.runTransaction(async (tx) => {
      const s = upgrade((await tx.get(ref)).data() as State | undefined);
      if (fn(s) !== false) tx.set(ref, s);
      return s;
    });
  }
  async reset() {
    if (isProduction()) throw new Error("Refusing to reset production state.");
    await (await this.doc()).delete();
  }
}

export const isProduction = () => process.env.NDS_ENV === "production";

let store: Store | null = null;
export function getStore(): Store {
  if (store) return store;
  store = process.env.NDS_FIRESTORE_DB
    ? new FirestoreStore()
    : new FileStore(path.join(process.cwd(), ".data", "world.json"));
  return store;
}

/** Current time. Outside production it can be overridden to rehearse the whole month. */
export function clock(state?: State): Date {
  if (!isProduction()) {
    const o = state?.devNow ?? process.env.NDS_NOW;
    if (o) return new Date(o);
  }
  return new Date();
}
