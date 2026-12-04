// Local media review. Loopback only, no login, never deployed.
//   npm run review   ->  http://127.0.0.1:8715
// Approve / reject / mark for regeneration, set the release event and the
// association, read the exact prompt that produced each asset.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { approve, buildPrompt, manifest, patch, workFile } from "./media";
import { loadContent } from "../src/lib/content";

const PORT = Number(process.env.REVIEW_PORT ?? 8715);
const ROOT = process.cwd();
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const fileOf = (a: { id: string; file?: string }) => workFile(a.id) ?? (a.file ? path.join(ROOT, "media/approved", a.file) : undefined);

function page(): string {
  const events = loadContent(ROOT, true).events.map((e) => e.id);
  const cards = manifest().map((a) => {
    const f = fileOf(a);
    const view = !f ? `<div class="none">not generated<br><code>npm run media -- ${a.kind === "video" ? "video" : "gen"} ${esc(a.id)}</code></div>`
      : /\.(mp4|webm)$/.test(f) ? `<video src="/file/${esc(a.id)}?${fs.statSync(f).mtimeMs}" controls muted loop></video>`
      : `<a href="/file/${esc(a.id)}" target="_blank"><img src="/file/${esc(a.id)}?${fs.statSync(f).mtimeMs}"></a>`;
    return `<section class="${esc(a.status)}"><div class="v">${view}</div><div class="m">
      <h2>${esc(a.id)} <span>${esc(a.status)}</span></h2>
      <p>${esc(a.kind)} &middot; episode ${esc(a.episode ?? "-")} &middot; ${esc(a.assoc ?? "no association")}</p>
      <details><summary>Prompt${a.refs?.length ? ` (references: ${esc(a.refs.join(", "))})` : ""}${a.from ? ` (from still: ${esc(a.from)})` : ""}</summary><pre>${esc(buildPrompt(a))}</pre></details>
      <form method="post" action="/act">
        <input type="hidden" name="id" value="${esc(a.id)}">
        <label>Release when <select name="when"><option value="">always</option>${events.map((e) => `<option${a.when === e ? " selected" : ""}>${esc(e)}</option>`).join("")}</select></label>
        <label>Association <input name="assoc" value="${esc(a.assoc ?? "")}" size="34"></label>
        <button name="do" value="save">Save</button>
        <button name="do" value="approve"${f ? "" : " disabled"}>Approve</button>
        <button name="do" value="reject">Reject</button>
        <button name="do" value="regen">Regenerate</button>
      </form></div></section>`;
  }).join("");
  return `<!doctype html><meta charset="utf-8"><title>NDS media review</title><style>
    body{font:14px system-ui;margin:20px;background:#f4f4f2;color:#222} h1{font-size:18px}
    section{display:flex;gap:16px;background:#fff;border:1px solid #bbb;border-left:6px solid #999;margin:0 0 14px;padding:12px}
    section.approved{border-left-color:#2a7a2f} section.rejected{border-left-color:#a22} section.regenerate{border-left-color:#c80}
    .v{width:420px;flex:none} .v img,.v video{width:100%;display:block} .none{background:#eee;padding:40px 10px;text-align:center;color:#666}
    h2{margin:0;font-size:15px} h2 span{font-size:11px;text-transform:uppercase;color:#666;margin-left:8px}
    pre{white-space:pre-wrap;background:#f6f6f6;padding:8px;font-size:12px} form{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px}
    @media(max-width:800px){section{display:block}.v{width:auto}}</style>
    <h1>NDS media review</h1><p>Approved assets are copied to <code>media/approved/</code>. Run <code>npm run media -- publish</code> to upload them. To see an asset in the site, run <code>npm run dev</code> and open <a href="http://127.0.0.1:8714/">127.0.0.1:8714</a>.</p>${cards}`;
}

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? "/", "http://x");
    if (req.method === "GET" && url.pathname === "/") { res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); return res.end(page()); }
    if (req.method === "GET" && url.pathname.startsWith("/file/")) {
      const a = manifest().find((x) => x.id === decodeURIComponent(url.pathname.slice(6)));
      const f = a && fileOf(a);
      if (!f) { res.writeHead(404); return res.end(); }
      const type = ({ ".png": "image/png", ".jpg": "image/jpeg", ".mp4": "video/mp4", ".webm": "video/webm" } as Record<string, string>)[path.extname(f)] ?? "application/octet-stream";
      res.writeHead(200, { "Content-Type": type }); return fs.createReadStream(f).pipe(res);
    }
    if (req.method === "POST" && url.pathname === "/act") {
      // Loopback tool, but still refuse cross-site form posts.
      const origin = req.headers.origin;
      if (origin && new URL(origin).host !== req.headers.host) { res.writeHead(403); return res.end(); }
      let body = ""; for await (const c of req) body += c;
      const p = new URLSearchParams(body); const id = p.get("id") ?? "";
      if (!manifest().some((a) => a.id === id)) throw new Error("unknown asset");
      const clean = (s: string) => s.replace(/[\r\n]/g, " ").trim();
      patch(id, { when: clean(p.get("when") ?? "") || null, assoc: p.get("assoc") ? JSON.stringify(clean(p.get("assoc")!)) : null });
      const act = p.get("do");
      if (act === "approve") approve(id);
      if (act === "reject") patch(id, { status: "rejected" });
      if (act === "regen") patch(id, { status: "regenerate" });
      res.writeHead(303, { Location: "/" }); return res.end();
    }
    res.writeHead(404); res.end();
  } catch (e) { res.writeHead(500, { "Content-Type": "text/plain" }); res.end((e as Error).message); }
}).listen(PORT, "127.0.0.1", () => console.log(`media review on http://127.0.0.1:${PORT}`));
