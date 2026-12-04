// Media pipeline. Stills from the OpenAI image API; clips from Wan 2.2 image-to-video
// on controlpanel, reached ONLY through the GPU lease proxy (local-coding
// gpu-lease-proxy, :8189), which takes and releases the gym's GPU lease for us.
// Never point this at ComfyUI :8188 directly. See docs/MEDIA_GUIDE.md.
//
//   npm run media -- list
//   npm run media -- gen <id> | --pending        still image
//   npm run media -- video <id>                   clip from the asset named in `from`
//   npm run media -- approve <id> | reject <id> | regen <id>
//   npm run media -- publish                      upload approved files to the bucket
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { load } from "js-yaml";
import type { MediaAsset } from "../src/lib/types";

const ROOT = process.cwd();
const MANIFEST = path.join(ROOT, "media/manifest.yaml");
const WORK = path.join(ROOT, "media/work");
const APPROVED = path.join(ROOT, "media/approved");
for (const f of [".env.local", ".env"]) { try { process.loadEnvFile(path.join(ROOT, f)); } catch { /* optional */ } }

type Style = { base: string; looks: Record<string, string>; places: Record<string, string>; people: Record<string, string> };
// `subject` names a recurring person described once under `people` in media/style.yaml.
const style = load(fs.readFileSync(path.join(ROOT, "media/style.yaml"), "utf8")) as Style;
export const manifest = () => load(fs.readFileSync(MANIFEST, "utf8")) as (MediaAsset & { people?: boolean })[];
const find = (id: string) => { const a = manifest().find((x) => x.id === id); if (!a) throw new Error(`No asset ${id}`); return a; };

export function buildPrompt(a: MediaAsset & { people?: boolean }): string {
  return [style.looks[a.look ?? ""], style.places[a.place ?? ""], a.prompt, style.people[a.subject ?? ""], a.people ? style.people.uniform : "", style.base]
    .filter(Boolean).join("\n\n");
}

/** Rewrite scalar keys of one manifest entry in place, keeping comments and order. */
export function patch(id: string, set: Record<string, string | null>) {
  const lines = fs.readFileSync(MANIFEST, "utf8").split("\n");
  const start = lines.findIndex((l) => l.trim() === `- id: ${id}`);
  if (start < 0) throw new Error(`No asset ${id}`);
  let end = lines.findIndex((l, i) => i > start && l.startsWith("- id:"));
  if (end < 0) end = lines.length;
  while (end > start + 1 && !lines[end - 1].trim()) end--;
  for (const [k, v] of Object.entries(set)) {
    const at = lines.findIndex((l, i) => i > start && i < end && l.startsWith(`  ${k}:`));
    if (v === null) { if (at >= 0) { lines.splice(at, 1); end--; } }
    else if (at >= 0) lines[at] = `  ${k}: ${v}`;
    else { lines.splice(end, 0, `  ${k}: ${v}`); end++; }
  }
  fs.writeFileSync(MANIFEST, lines.join("\n"));
}

export const workFile = (id: string) => ["png", "jpg", "mp4", "webm"].map((e) => path.join(WORK, `${id}.${e}`)).find((f) => fs.existsSync(f));

async function gen(id: string) {
  const a = find(id);
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error("OPENAI_API_KEY missing. Pull it: ~/Github-local/_shared/bin/envpull personal OPENAI_API_KEY >> .env.local");
  const model = process.env.OPENAI_IMAGE_MODEL ?? "gpt-image-2";
  const prompt = buildPrompt(a);
  const size = a.size ?? "1536x1024";
  const quality = process.env.OPENAI_IMAGE_QUALITY ?? "medium";
  let res: Response;
  if (a.refs?.length) {
    const form = new FormData();
    form.set("model", model); form.set("prompt", prompt); form.set("size", size); form.set("quality", quality);
    for (const r of a.refs) {
      const f = workFile(r) ?? (find(r).file ? path.join(APPROVED, find(r).file!) : undefined);
      if (!f) throw new Error(`Reference ${r} has no file yet. Generate it first.`);
      form.append("image[]", new Blob([fs.readFileSync(f)], { type: f.endsWith(".png") ? "image/png" : "image/jpeg" }), path.basename(f));
    }
    res = await fetch("https://api.openai.com/v1/images/edits", { method: "POST", headers: { Authorization: `Bearer ${key}` }, body: form });
  } else {
    res = await fetch("https://api.openai.com/v1/images/generations", {
      method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model, prompt, size, quality, n: 1 }),
    });
  }
  const j = (await res.json()) as { data?: { b64_json: string }[]; error?: { message: string } };
  if (!res.ok || !j.data?.[0]) throw new Error(`OpenAI: ${j.error?.message ?? res.status}`);
  fs.mkdirSync(WORK, { recursive: true });
  const out = path.join(WORK, `${id}.png`);
  fs.writeFileSync(out, Buffer.from(j.data[0].b64_json, "base64"));
  fs.writeFileSync(path.join(WORK, `${id}.json`), JSON.stringify({ id, model, size, quality, prompt, refs: a.refs ?? [], at: new Date().toISOString() }, null, 1));
  if (a.status !== "pending") patch(id, { status: "pending" });
  console.log(`generated ${out}`);
}

// ---- video: Wan 2.2 i2v, same graph as local-fantasy-gym buildWanImg2VidWorkflow (turbo) ----
function wanWorkflow(imageName: string, prompt: string, frames: number, width: number, height: number, seed: number) {
  const neg = "camera movement, pan, zoom, cut, scene change, static, frozen, distorted limbs, extra limbs, blurry, low quality, watermark, text, subtitles, jerky motion, bad anatomy";
  return {
    "1": { class_type: "UNETLoader", inputs: { unet_name: "wan2.2_i2v_high_noise_14B_fp8_scaled.safetensors", weight_dtype: "default" } },
    "2": { class_type: "UNETLoader", inputs: { unet_name: "wan2.2_i2v_low_noise_14B_fp8_scaled.safetensors", weight_dtype: "default" } },
    "3": { class_type: "CLIPLoader", inputs: { clip_name: "umt5_xxl_fp8_e4m3fn_scaled.safetensors", type: "wan", device: "default" } },
    "4": { class_type: "VAELoader", inputs: { vae_name: "wan_2.1_vae.safetensors" } },
    "5": { class_type: "LoadImage", inputs: { image: imageName } },
    "6": { class_type: "CLIPTextEncode", inputs: { clip: ["3", 0], text: prompt } },
    "7": { class_type: "CLIPTextEncode", inputs: { clip: ["3", 0], text: neg } },
    "8": { class_type: "WanImageToVideo", inputs: { positive: ["6", 0], negative: ["7", 0], vae: ["4", 0], start_image: ["5", 0], width, height, length: frames, batch_size: 1 } },
    "20": { class_type: "LoraLoaderModelOnly", inputs: { model: ["1", 0], lora_name: "wan2.2_i2v_lightx2v_4steps_lora_v1_high_noise.safetensors", strength_model: 1.0 } },
    "21": { class_type: "LoraLoaderModelOnly", inputs: { model: ["2", 0], lora_name: "wan2.2_i2v_lightx2v_4steps_lora_v1_low_noise.safetensors", strength_model: 1.0 } },
    "9": { class_type: "ModelSamplingSD3", inputs: { model: ["20", 0], shift: 5 } },
    "10": { class_type: "ModelSamplingSD3", inputs: { model: ["21", 0], shift: 5 } },
    "11": { class_type: "KSamplerAdvanced", inputs: { model: ["9", 0], positive: ["8", 0], negative: ["8", 1], latent_image: ["8", 2], add_noise: "enable", noise_seed: seed, steps: 4, cfg: 1.5, sampler_name: "euler", scheduler: "simple", start_at_step: 0, end_at_step: 2, return_with_leftover_noise: "enable" } },
    "12": { class_type: "KSamplerAdvanced", inputs: { model: ["10", 0], positive: ["8", 0], negative: ["8", 1], latent_image: ["11", 0], add_noise: "disable", noise_seed: 0, steps: 4, cfg: 1.5, sampler_name: "euler", scheduler: "simple", start_at_step: 2, end_at_step: 4, return_with_leftover_noise: "disable" } },
    "13": { class_type: "VAEDecode", inputs: { samples: ["12", 0], vae: ["4", 0] } },
    "14": { class_type: "CreateVideo", inputs: { images: ["13", 0], fps: 16 } },
    "15": { class_type: "SaveVideo", inputs: { video: ["14", 0], filename_prefix: "nds_cam", format: "auto", codec: "auto" } },
  };
}

async function video(id: string) {
  const a = find(id);
  const base = (process.env.COMFY_PROXY_URL ?? "http://jke314-himalayas.nord:8189").replace(/\/$/, "");
  if (/:8188\b/.test(base)) throw new Error("COMFY_PROXY_URL must be the lease proxy (:8189), not ComfyUI itself.");
  if (!a.from) throw new Error(`${id}: set 'from' to the still this clip starts on.`);
  const src = workFile(a.from) ?? (find(a.from).file ? path.join(APPROVED, find(a.from).file!) : undefined);
  if (!src) throw new Error(`Source still ${a.from} has no file.`);
  // The proxy answers 503 while another app holds the GPU. We wait our turn; we never force.
  const call = async (p: string, init?: RequestInit) => {
    for (let i = 0; ; i++) {
      const r = await fetch(base + p, init).catch((e) => { throw new Error(`Lease proxy unreachable (${(e as Error).message}). Is Meshnet up?`); });
      // 502/504: the proxy is up but ComfyUI behind it is still starting. Same answer: wait.
      if (![503, 409, 502, 504].includes(r.status)) return r;
      const why = await r.text();
      if (i >= 90) throw new Error(`GPU still busy after 45 minutes: ${why}`);
      if (i % 4 === 0) console.log(`GPU busy, waiting: ${why.slice(0, 160)}`);
      await new Promise((ok) => setTimeout(ok, 30_000));
    }
  };
  const form = new FormData();
  form.set("image", new Blob([fs.readFileSync(src)]), `nds_${path.basename(src)}`);
  form.set("overwrite", "true");
  const up = (await (await call("/upload/image", { method: "POST", body: form })).json()) as { name: string };
  const prompt = `Fixed security camera footage, the camera does not move. ${a.motion ?? a.prompt ?? ""}`;
  const frames = Number(process.env.NDS_VIDEO_FRAMES ?? 81);
  const q = (await (await call("/prompt", { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: wanWorkflow(up.name, prompt, frames, 832, 480, Math.floor(Math.random() * 2 ** 32)), client_id: "nds-media" }) })).json()) as { prompt_id?: string; error?: unknown };
  if (!q.prompt_id) throw new Error(`ComfyUI refused the workflow: ${JSON.stringify(q.error ?? q).slice(0, 400)}`);
  console.log(`queued ${q.prompt_id}; rendering (several minutes)`);
  for (let i = 0; i < 240; i++) {
    await new Promise((ok) => setTimeout(ok, 15_000));
    const h = (await (await call(`/history/${q.prompt_id}`)).json()) as Record<string, { outputs?: Record<string, Record<string, { filename: string; subfolder: string; type: string }[]>>; status?: { status_str: string } }>;
    const job = h[q.prompt_id];
    if (!job) continue;
    if (job.status?.status_str === "error") throw new Error("ComfyUI reported an error for this job.");
    const files = Object.values(job.outputs ?? {}).flatMap((o) => Object.values(o).flat()).filter((f) => /\.(mp4|webm)$/.test(f?.filename ?? ""));
    if (!files.length) continue;
    const f = files[0];
    const bin = await call(`/view?filename=${encodeURIComponent(f.filename)}&subfolder=${encodeURIComponent(f.subfolder)}&type=${f.type}`);
    fs.mkdirSync(WORK, { recursive: true });
    const out = path.join(WORK, `${id}${path.extname(f.filename)}`);
    fs.writeFileSync(out, Buffer.from(await bin.arrayBuffer()));
    fs.writeFileSync(path.join(WORK, `${id}.json`), JSON.stringify({ id, model: "wan2.2-i2v-14B turbo", from: a.from, prompt, frames, at: new Date().toISOString() }, null, 1));
    console.log(`rendered ${out}`);
    return;
  }
  throw new Error("Timed out waiting for the render.");
}

export function approve(id: string) {
  const a = find(id);
  const src = workFile(id);
  if (!src) throw new Error(`Nothing generated for ${id}.`);
  fs.mkdirSync(APPROVED, { recursive: true });
  let staged = src;
  if (src.endsWith(".png")) {
    staged = path.join(WORK, `${id}.jpg`);
    execFileSync("sips", ["-s", "format", "jpeg", "-s", "formatOptions", "82", src, "--out", staged], { stdio: "ignore" });
  }
  // Unguessable file name: the bucket is private anyway, this is belt and braces.
  const hash = createHash("sha256").update(fs.readFileSync(staged)).digest("hex").slice(0, 12);
  const file = `${id}-${hash}${path.extname(staged)}`;
  if (a.file && a.file !== file) fs.rmSync(path.join(APPROVED, a.file), { force: true });
  fs.copyFileSync(staged, path.join(APPROVED, file));
  patch(id, { status: "approved", file });
  console.log(`approved ${id} -> media/approved/${file}`);
}

function publish() {
  const bucket = process.env.NDS_MEDIA_BUCKET ?? "permitting-ai-helper-nds-media";
  const files = manifest().filter((a) => a.status === "approved" && a.file).map((a) => path.join(APPROVED, a.file!)).filter((f) => fs.existsSync(f));
  if (!files.length) return console.log("Nothing approved to publish.");
  execFileSync("gcloud", ["storage", "cp", "--no-clobber", ...files, `gs://${bucket}/`], { stdio: "inherit" });
  console.log(`published ${files.length} file(s) to gs://${bucket}`);
}

async function main() {
  const [cmd, arg] = process.argv.slice(2);
  switch (cmd) {
    case "list": for (const a of manifest()) console.log(`${a.status.padEnd(10)} ${a.kind.padEnd(5)} ${a.id.padEnd(22)} ${a.when ?? "always"}  ${a.assoc ?? ""}`); break;
    case "prompt": console.log(buildPrompt(find(arg))); break;
    case "gen": {
      const ids = arg === "--pending" ? manifest().filter((a) => a.kind === "image" && a.status !== "approved" && !workFile(a.id)).map((a) => a.id) : [arg];
      for (const id of ids) await gen(id).catch((e) => console.error(`${id}: ${(e as Error).message}`));
      break;
    }
    case "video": await video(arg); break;
    case "approve": approve(arg); break;
    case "reject": patch(arg, { status: "rejected" }); console.log(`rejected ${arg}`); break;
    case "regen": patch(arg, { status: "regenerate" }); for (const e of ["png", "jpg", "mp4"]) fs.rmSync(path.join(WORK, `${arg}.${e}`), { force: true }); console.log(`${arg} marked for regeneration`); break;
    case "publish": publish(); break;
    default: console.log("media list | prompt <id> | gen <id>|--pending | video <id> | approve <id> | reject <id> | regen <id> | publish");
  }
}
if (process.argv[1]?.endsWith("media.ts")) main().catch((e) => { console.error(`media: ${(e as Error).message}`); process.exit(1); });
