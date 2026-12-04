// Shapes of authored content (content/*.yaml) and of persisted world state.

export interface Gate { when?: string; until?: string }

export interface Facility {
  company: string; short: string;
  facility: { id: string; name: string; region: string };
  system: { name: string; long: string; version: string; build: string; vendor: string };
  timezone: string; tzLabel: string; terminal: string;
  snapshot: string; // facility-local time of the recovery snapshot
}

export interface NarrativeEvent {
  id: string;
  note?: string;            // for the author only
  at?: string;              // earliest release, America/New_York wall time
  after?: string[];         // events that must already be released
  puzzles?: string[];       // puzzles that must be solved
  delay?: string;           // "18h" | "next 07:00", relative to latest of after/puzzles
  approval?: boolean;       // waits for parent approval
  set?: Record<string, string | number | boolean>;
}

export interface ModuleDef {
  id: string; code: string; label: string; group: string;
  open?: string;            // event id; absent = always open; "never" = stays shut
  hidden?: string;          // not listed in nav until this event
  denials: (Gate & { title: string; text: string; ref?: string })[];
}

export interface Hint { auto?: number; from: string; text: string }

export interface Puzzle {
  id: string; code: string; title: string; module: string;
  available?: string;       // event id
  kind: "code" | "select" | "sequence" | "match";
  intro: string[];
  steps?: string[];
  // code
  fields?: { id: string; label: string }[];
  answers?: string[];       // accepted, compared after normalization
  // select
  options?: { id: string; label: string }[];
  answer?: string | string[] | Record<string, string>;
  // sequence
  symbols?: { id: string; label: string; glyph?: string }[];
  length?: number;
  // match
  items?: { id: string; label: string; media?: string; slots?: { id: string; label: string }[] }[];   // media: a still shown beside the item; slots: this item's own choices instead of the shared list
  slots?: { id: string; label: string }[];
  submit?: string;
  feedback?: { match: string; text: string }[];
  wrong: string[];
  success: string;
  hints: Hint[];
}

export interface Product {
  sku: string; name: string; cat: string; zone: string;
  base: number; perPallet: number; need: number; media?: string; note?: string;
}

export interface ShipmentStage extends Gate { status: string; dock?: number | null; ts?: string; rel?: string; note?: string }
export interface Shipment extends Gate {
  id: string; carrier: string; mode: "TRUCK" | "AIR"; po: string; via: string;
  pallets: number; lines: { sku: string; qty: number }[];
  stages: ShipmentStage[];
}

export interface Message extends Gate {
  id: string;
  kind: "notice" | "mail" | "ticket" | "handover" | "alert";
  board?: string;
  from: string; to?: string; subject: string; body: string;
  ts?: string;              // facility-local absolute
  rel?: string;             // offset from the gating event's release ("+2h")
  status?: string;          // tickets
  pin?: boolean;
  level?: "info" | "warn" | "crit";
  media?: string;
}

export interface Doc extends Gate { id: string; code: string; title: string; rev: string; body: string[]; puzzle?: string }

export interface DashStage extends Gate { values: Record<string, string | number> }

export interface Job extends Gate { id: string; name: string; schedule: string; status: string; last: string; detail?: string }

export interface TableView extends Gate {
  id: string; module: string; title: string; note?: string;
  columns: { key: string; label: string; align?: "r" }[];
  rows: (Gate & Record<string, string | number | undefined>)[];
}

export interface Camera extends Gate {
  id: string; label: string; location: string;
  feeds: (Gate & { media?: string; label: string; ts?: string; rel?: string; live?: boolean; note?: string })[];
}

export interface MediaAsset extends Gate {
  id: string; kind: "image" | "video"; file?: string;
  status: "pending" | "approved" | "rejected" | "regenerate";
  prompt?: string; refs?: string[]; subject?: string; alt?: string;
  episode?: string; assoc?: string; look?: string; place?: string; size?: string; model?: string; notes?: string; from?: string; motion?: string;
}

export interface Content {
  facility: Facility;
  events: NarrativeEvent[];
  modules: ModuleDef[];
  puzzles: Puzzle[];
  products: Product[];
  shipments: Shipment[];
  messages: Message[];
  docs: Doc[];
  dashboard: DashStage[];
  jobs: Job[];
  tables: TableView[];
  cameras: Camera[];
  media: MediaAsset[];
}

export interface Override { at?: string; hold?: boolean; approved?: boolean; force?: boolean }

export interface State {
  v: 1;
  released: Record<string, string>;
  solved: Record<string, string>;
  attempts: Record<string, number>;
  hints: Record<string, number>;
  overrides: Record<string, Override>;
  flags: Record<string, string | number | boolean>;
  acks: Record<string, string>;
  dynamic: Message[];
  log: { t: string; kind: string; detail: string }[];
  devNow?: string;
}

export function emptyState(): State {
  return { v: 1, released: {}, solved: {}, attempts: {}, hints: {}, overrides: {}, flags: {}, acks: {}, dynamic: [], log: [] };
}
