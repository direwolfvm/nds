import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { getWorld } from "@/lib/world";

export const dynamic = "force-dynamic";

const TYPES: Record<string, string> = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".mp4": "video/mp4", ".webm": "video/webm" };

// Media is served through the app so release conditions are enforced here.
// The bucket itself is private; unapproved files are never uploaded to it.
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const w = await getWorld();
  const a = w.media(id);
  if (!a?.file || a.file.includes("..")) return new Response(null, { status: 404 });
  const type = TYPES[path.extname(a.file).toLowerCase()] ?? "application/octet-stream";
  const headers: Record<string, string> = { "Content-Type": type, "Cache-Control": "private, max-age=3600", "Accept-Ranges": "bytes" };
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? "");

  const bucket = process.env.NDS_MEDIA_BUCKET;
  if (bucket) {
    const { Storage } = await import("@google-cloud/storage");
    const file = new Storage().bucket(bucket).file(a.file);
    const [meta] = await file.getMetadata().catch(() => [null]);
    if (!meta) return new Response(null, { status: 404 });
    const size = Number(meta.size);
    const [start, end] = span(range, size);
    if (range) Object.assign(headers, { "Content-Range": `bytes ${start}-${end}/${size}` });
    headers["Content-Length"] = String(end - start + 1);
    return new Response(Readable.toWeb(file.createReadStream({ start, end })) as ReadableStream, { status: range ? 206 : 200, headers });
  }

  const full = path.join(process.cwd(), "media", "approved", a.file);
  if (!fs.existsSync(full)) return new Response(null, { status: 404 });
  const size = fs.statSync(full).size;
  const [start, end] = span(range, size);
  if (range) Object.assign(headers, { "Content-Range": `bytes ${start}-${end}/${size}` });
  headers["Content-Length"] = String(end - start + 1);
  return new Response(Readable.toWeb(fs.createReadStream(full, { start, end })) as ReadableStream, { status: range ? 206 : 200, headers });
}

function span(range: RegExpExecArray | null, size: number): [number, number] {
  if (!range) return [0, size - 1];
  const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
  const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
  return [Math.min(start, size - 1), end];
}
