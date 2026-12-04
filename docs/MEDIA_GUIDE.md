# Media guide

Generated pictures and clips carry most of the wonder, so they have to look like the same real place every time.

## Pipeline

```
media/manifest.yaml  --gen-->  media/work/  --review/approve-->  media/approved/  --publish-->  private bucket  --/media/<id>-->  family
```

| Step | Command |
|---|---|
| See what exists | `npm run media -- list` |
| Read the exact prompt | `npm run media -- prompt <id>` |
| Generate a still (OpenAI image API) | `npm run media -- gen <id>` or `gen --pending` |
| Generate a clip (Wan 2.2 image-to-video on controlpanel) | `npm run media -- video <id>` |
| Review in a browser | `npm run review`, then open http://127.0.0.1:8715 |
| Approve / reject / redo | `npm run media -- approve <id>`, `reject <id>`, `regen <id>` |
| Upload approved files | `npm run media -- publish` |

`media/work/` and `media/approved/` are gitignored. The manifest is committed. An asset is served only if it is `approved`, has a `file`, and its `when` event has been released; the bucket is private and the app streams from it, so nothing is reachable by guessing a URL. Unapproved files never leave your Mac.

The OpenAI key comes from the shared env file: `~/Github-local/_shared/bin/envpull personal OPENAI_API_KEY >> .env.local`. The image model defaults to `gpt-image-2`; override with `OPENAI_IMAGE_MODEL`.

## The GPU lease

Video runs on controlpanel's GPU, which is shared. **All ComfyUI traffic goes through the lease proxy** (`local-coding/scripts/gpu-lease-proxy.mjs`, port 8189 over Meshnet). The proxy asks `local-fantasy-gym` to start ComfyUI, takes the gym's external GPU lease when a prompt is queued, heartbeats it, and releases it when idle.

- `tools/media.ts` refuses a URL on port 8188 (ComfyUI itself).
- If another app holds the lease (the gym, `movie-maker`, local coding), the proxy answers 503 and the tool **waits and retries**; it never forces or revokes.
- The workflow is the gym's `buildWanImg2VidWorkflow` in turbo mode (four-step LoRAs): 832x480, 81 frames at 16 fps, about five seconds.
- Meshnet must be up on the Mac. Override the address with `COMFY_PROXY_URL`.

## Visual reference library

`media/style.yaml` is the library. A prompt is assembled as **look + place + your sentence + person (if `subject:` is set) + uniform (if `people: true`) + base**. Change a description there and every later asset follows.

| Key | Fixes |
|---|---|
| `base` | Photoreal, unposed, no text, nothing festive |
| `looks.cctv` | Fixed high wide-angle security camera, dull colour, soft |
| `looks.phone` | A worker's phone snapshot |
| `looks.catalog` | Item on the grey steel inspection table |
| `looks.badge` | Staff badge photo: head and shoulders, off-white wall, flat flash |
| `places.exterior` | The building: grey-blue steel, navy roof stripe, exactly four dock doors numbered 1 to 4, glazed porch on the left, fence, tundra |
| `places.docks` | Interior of the four docks; door 3 shut and tagged |
| `places.aisle` | Blue and orange racking, yellow lane lines, hanging letter signs |
| `places.breakroom` | Beige, drip coffee machine, vending machine, thermostat |
| `people.uniform` | Navy insulated jacket with hi-vis band, grey trousers, lanyard badge |
| `people.<name>` | One recurring person (`voss`, `purdy`, `raman`, `brennagh`, `abernathy`, `okoro`, `larkspur`). An asset with `subject: <name>` gets this block added to its prompt. |

### Keeping it the same place

1. **Anchor stills.** Each camera has one approved still that defines its view (`site-ext-01` is CAM-01). Every later picture from that camera lists it under `refs:` and says "exactly the same camera position and framing as the reference image". `site-ext-02` was made this way.
2. **Clips start from stills.** A clip's `from:` is an approved still, so the first frame is already on-model. Put only the movement in `motion:`.
3. **Characters.** Generate one approved ID photo per recurring person first, then reference it for any scene they appear in. Descriptions belong in `media/style.yaml` under `people`.
4. **Stills shown inside a procedure get neutral ids.** The browser sees the asset id in the picture's address, so the five RP-15 stills are `nvr-ch1` to `nvr-ch5`, not `cam04-...`. They are also the anchor views: `nvr-ch1` CAM-04, `nvr-ch2` CAM-01 (made from `site-ext-01`), `nvr-ch3` CAM-05, `nvr-ch4` CAM-03, `nvr-ch5` CAM-02.
5. **Count things.** Dock doors (four), aisle letters, badge colour. Reject anything that miscounts.

### Security footage rules

- Fixed camera, one continuous shot, 5 to 15 seconds, no sound, no cuts.
- Mostly boring. For every clip with something in it, have two or three with nothing.
- The camera id, clock, REC lamp, desaturation and scan lines are added by the page (`CamView`). Do not ask the model for text or timestamps.
- Extraordinary things happen at the edge of frame, at night, partly hidden, until episode 4.

### Elves, reindeer and the rest

Elves are small adults in the same navy uniform, sized XXS, never cartoonish, no pointed hats; ears can be half hidden by a hard hat or hood until episode 4. Reindeer are real animals, steaming in the cold, slightly too calm. The figure in red in the last clip is seen from behind, briefly.

## Manifest entry

```yaml
- id: cam04-short-figure
  kind: video
  status: pending
  episode: ep3
  when: ep3.d1                 # the app will not serve it before this
  assoc: "camera CAM-04, 02:14 motion event"
  from: cam04-idle             # still it starts on
  motion: A very short worker in a navy jacket walks briskly across the far end of the aisle, left to right, and is gone.
```
