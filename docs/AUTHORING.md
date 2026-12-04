# Authoring

How to change or extend the story without touching the engine. Everything the family sees comes from `content/` and `media/manifest.yaml`. After any edit run:

```bash
npm run validate
```

```bash
npm test
```

## The one idea: events gate everything

`content/events/*.yaml` is the timeline. An **event** is a named moment ("the walrus truck arrives"). Every other record can carry `when: <event id>` (appear once that event is released) and `until: <event id>` (disappear once that one is). Nothing with an unreleased `when` ever leaves the server.

```yaml
- id: ep1.d2
  note: Coffee machine versus "the big unit in Zone R".   # for you, never shown
  at: "2026-12-06T07:00"      # earliest calendar time, America/New_York (optional)
  after: [ep1.d1]             # events that must already be released (optional)
  puzzles: [ep1.restore]      # puzzles that must be solved (optional)
  delay: next 07:00           # or "4h", "30m", "2d"; counted from the latest of after/puzzles
  approval: true              # waits for `nds approve ep1.d2` (optional)
  set: { siteImage: site-ext-02 }   # flags the screens read (optional)
```

An event releases when **all** of its conditions hold. Its recorded release time is the moment the last condition became true, so records dated relative to it stay in order even if nobody opened the site for a day.

## Where things live

| File | Holds |
|---|---|
| `content/facility.yaml` | Names, version strings, station timezone |
| `content/modules.yaml` | Navigation entries, the event that opens each, and the staged refusal texts |
| `content/events/*.yaml` | The timeline |
| `content/puzzles/*.yaml` | Procedures and their answers (server only) |
| `content/docs/*.yaml` | Procedure and reference documents under System Status |
| `content/messages/*.yaml` | Notices, mail, tickets, handover notes, alerts |
| `content/products.yaml` | The ledger's items: base stock, units per pallet, season requirement |
| `content/shipments/*.yaml` | Receiving records, with staged status |
| `content/tables/*.yaml` | Tables for any module (procurement, personnel, engineering, outbound) |
| `content/cameras.yaml` | Cameras and their archive of feeds |
| `content/dashboard.yaml` | Staged values for weather, staffing, link state |
| `content/jobs.yaml` | Scheduled jobs on System Status |
| `media/manifest.yaml`, `media/style.yaml` | Media assets and the visual reference library |

Files inside a folder are concatenated in name order, so add `ep3.yaml` next to `ep2.yaml`.

## Recipes

### Add a notice or message

```yaml
# content/messages/ep2.yaml
- id: m-dale-forklift          # unique
  kind: notice                 # notice | mail | ticket | handover | alert
  board: Receiving             # General, Receiving, Maintenance, Systems, Handover, or a new one
  when: ep2.d1                 # gate
  rel: "-45m"                  # time shown = release time of `when` plus this offset
  from: D. Purdy, Receiving
  subject: Forklift 2
  body: |
    Forklift 2 is beeping again.
```

Use `ts: "2026-12-02T13:40"` (station time) for a fixed timestamp. Tickets take `status: OPEN|CLOSED`. Alerts take `level: warn|crit`, show on the dashboard and can be acknowledged. `media: <asset id>` attaches a photo.

**Without a deploy:** `npm run nds -- notice --from "D. Purdy, Receiving" --subject "Forklift 2" --body "Beeping again." --board Receiving` writes the notice into the live world state. Use this to react to the children the same evening.

### Add a follow-up development

Add an event that chains from the last one, then gate records on it.

```yaml
- id: ep2.d4
  note: Sam finds candy cane wrappers in the Dock 4 side door.
  after: [ep2.d3]
  delay: next 07:00
```

To follow a character or camera the children like, add one event and two or three messages. Nothing else is needed.

### Change a module's refusal

Edit `denials` in `content/modules.yaml`. The last entry whose gate holds is shown, so a later stage can turn "access denied" into a pointer at a new procedure.

### Add a puzzle

1. Add the definition to `content/puzzles/epN.yaml` (see `docs/PUZZLES.md` for the kinds).
2. Add a document in `content/docs/` with `puzzle: <id>` so it shows under Procedures.
3. Add an event with `puzzles: [<id>]` for what solving it releases.
4. Point a module's `open:` at that event.
5. Add a test in `tests/` that derives the answer from the clue records.

`npm run validate` refuses a puzzle with no hints, no document, nothing released, or an authored answer that fails its own check.

### Change inventory

Never type an on-hand number. Stock is `base` plus the lines of every RECEIVED shipment currently visible. To make stock arrive, add a shipment; to make it arrive later, give the shipment or its RECEIVED stage a `when`. The dashboard, inventory, demand and receiving screens all follow.

### Add a table to a module

```yaml
# content/tables/ep3.yaml
- id: per-staff
  module: personnel
  title: Staff on site
  columns: [{ key: name, label: Name }, { key: dept, label: Department }, { key: status, label: Status }]
  rows:
    - { name: D. Purdy, dept: Receiving, status: ON SHIFT }
    - { name: P. Larkspur, dept: Special Technical Services, status: ON SHIFT, when: ep3.d2 }
```

A column keyed `status` renders as a coloured status tag. A column keyed `photo` takes a media asset id and shows it as a small picture that opens full size; until that asset is approved and released the cell reads "Not on file".

### Add a camera and footage

```yaml
# content/cameras.yaml
- id: CAM-04
  when: ep3.mapped
  label: Warehouse aisle C
  location: Aisle C north
  feeds:
    - { label: Live, live: true, media: cam04-idle }
    - { when: ep3.d1, label: "Motion event", rel: "-5h", media: cam04-short-figure, note: "Motion event 02:14." }
```

The page draws the camera id, clock, REC lamp and scan lines over the picture; never generate overlay text into the media.

List feeds oldest first. The screen opens on the last visible feed, so put `Live` after the old archive and before any later motion event: a new event is then what the family sees first. To place a new camera on the site plan, add its position to `MOUNT` in `src/components/FloorPlan.tsx`.

## Rehearsing

```bash
npm run dev
```

```bash
npm run nds -- clock "2026-12-09T08:00:00-05:00"
```

```bash
npm run nds -- solve ep1.restore
```

```bash
npm run nds -- reset
```

The clock override and `reset` work only outside production. `npm run nds -- upcoming` shows what is due and what blocks it.

## Personal family content

Never put names or anything personal in this repository. Personal touches go in as live notices (`npm run nds -- notice ...` against production), which are stored only in the private Firestore document.
