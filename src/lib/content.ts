import fs from "node:fs";
import path from "node:path";
import { load as yamlLoad } from "js-yaml";
import type { Content } from "./types";

// Authored content lives in content/*.yaml and is read on the server only.
// Nothing in here is ever sent to the browser unfiltered.

let cached: Content | null = null;

function read<T>(root: string, rel: string, fallback?: T): T {
  const file = path.join(root, rel);
  if (!fs.existsSync(file)) {
    if (fallback !== undefined) return fallback;
    throw new Error(`Missing content file ${rel}`);
  }
  return (yamlLoad(fs.readFileSync(file, "utf8")) as T) ?? (fallback as T);
}

/** Reads every *.yaml in content/<dir>/ and concatenates the lists. */
function readDir<T>(root: string, dir: string): T[] {
  const full = path.join(root, "content", dir);
  if (!fs.existsSync(full)) return [];
  return fs.readdirSync(full).filter((f) => f.endsWith(".yaml")).sort()
    .flatMap((f) => (yamlLoad(fs.readFileSync(path.join(full, f), "utf8")) as T[]) ?? []);
}

export function loadContent(root = process.cwd(), fresh = false): Content {
  if (cached && !fresh && process.env.NODE_ENV === "production") return cached;
  const c: Content = {
    facility: read(root, "content/facility.yaml"),
    events: readDir(root, "events"),
    modules: read(root, "content/modules.yaml"),
    puzzles: readDir(root, "puzzles"),
    products: read(root, "content/products.yaml"),
    shipments: readDir(root, "shipments"),
    messages: readDir(root, "messages"),
    docs: readDir(root, "docs"),
    dashboard: read(root, "content/dashboard.yaml"),
    jobs: read(root, "content/jobs.yaml", []),
    tables: readDir(root, "tables"),
    cameras: read(root, "content/cameras.yaml", []),
    media: read(root, "media/manifest.yaml", []),
  };
  cached = c;
  return c;
}
