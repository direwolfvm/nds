# Episode plan

**Spoilers.** Times are America/New_York. Dates are the plan, not a promise: every event can be moved or held (see `docs/OPERATIONS.md`).

Status: **episodes 1, 2 and 3 are written and tested. All of episode 3's media is approved; none of it has been published to the bucket yet (`npm run media -- publish`). Episodes 4 to 6 are designed here and still need content, media and puzzles written.** The engine already supports the puzzle kinds they use.

Each episode follows the same cycle: something changes, it creates a problem, the family investigates, solves a procedure, gets a reward, then more arrives over the next days and a new question is left hanging.

## How follow-ups are timed

Follow-up events chain from the puzzle solve with `delay: next 07:00`. Solve on the 4th and they land on the 5th, 6th and 7th. Solve late and the whole chain moves with it, in order. An episode opens on its calendar date **and** only after the previous episode's first follow-up, so nothing is skipped.

## Episode 1: Initial discovery (4 Dec) — built

| Event | When | What appears |
|---|---|---|
| `ep1.open` | 4 Dec | Recovery mode. Dashboard, category totals (99.9% toys), the 3 Dec receiving sheet, two maintenance tickets, System Status, procedure RP-7. Everything else refuses. |
| `ep1.restored` | RP-7 solved | Operator profile loads. Inventory detail and search with product photos, live receiving, all notice boards. |
| `ep1.evening` | +4 h | Tomas: "Who is on RT-07?" Dale's handover: five pallets of walrus are coming. |
| `ep1.d1` | next 07:00 | The walrus truck lands (ledger goes to exactly 4,000). Dale: "Who is buying these?" Priya: the forecast is never wrong. Dock 4 side door found unlatched. New exterior photo. |
| `ep1.d2` | next 07:00 | Coffee machine resets when "the big unit in Zone R" starts. Small footprints at Dock 4, going in, none coming out. Second plane this week. |
| `ep1.d3` | next 07:00 | PROC-SYNC fails night 6. June orders by telephone. Voss: the XXS safety boots order is not an error. |

Hanging question: who is the customer, and what is in Zone R?

## Episode 2: Procurement and demand (8 Dec) — built

| Event | When | What appears |
|---|---|---|
| `ep2.open` | 8 Dec 07:00 | Alert: six purchase orders recovered with no buyer entity. Tomas invites the family to try RP-12. |
| `ep2.relinked` | RP-12 solved (SLEIGH) | Procurement (buyer entities, purchase orders) and Demand Planning open. June thanks "whoever is on Terminal 7". |
| `ep2.d1` | next 07:00 | June asks why everything is split six ways; Voss: the customer prefers not to be noticed. LTR means letters. Intake by region: millions of lines. Orders awaiting placement. |
| `ep2.d2` | next 07:00 | LIST STATUS column appears: VERIFIED, and "reviewed twice". Candy canes vanish from the vending machine. |
| `ep2.d3` | next 07:00 | Badge reader logs eleven STS entries at night. The recorder has forgotten which camera is which. |

Hanging question: who are STS, and what would the cameras show?

## Episode 3: Personnel and surveillance (12 Dec) — built

| Event | When | What appears |
|---|---|---|
| `ep3.open` | 12 Dec 07:00, after `ep2.d1` | Alert: recorder NVR-2 lost its channel map in the 01:52 power dip. Walt's ticket (the big unit again; Sam's desk terminal is dead). Sam cannot check the eleven night entries. Tomas asks Terminal 7 to do RP-15. Security and Personnel refusals now point at RP-15. |
| `ep3.mapped` | RP-15 solved | Security & Surveillance: CAM-01 to CAM-05 with a site plan, a channel table (6 to 9 held by STS) and an archive of ordinary footage. Personnel: staff records with photos and heights, departments, shifts, reporting lines; 44 staff, no STS. Sam thanks "whoever is on Terminal 7" and has seen nothing. |
| `ep3.d1` | next 07:00 | CAM-04 motion event 02:14: a very short figure crosses the far end of aisle C. Sam measures it against the racking beam and declines to log a fox. Priya's unrequested recount signed "with kind regards". Dale's pallet jack, parked properly for once. |
| `ep3.d2` | next 07:00 | Personnel gains Special Technical Services: 11 staff, employer N.P. Secondment, T. Quickthorn reporting to "the consignee". Pip Larkspur, STS-0417, 104 cm, badge photo mostly wall. Staff on site goes 44 to 55. Voss's four-point notice. June works out who the XXS boots were for. |
| `ep3.d3` | next 07:00 | CAM-05 motion event 03:02: three small staff at the break room table, 9 C; Dale walks in and out. Pip apologises in writing and turns it up to 10. Walt closes the thermostat ticket. Sam: what do they do in Zone R all night? |

Media: five channel stills (`nvr-ch1` to `nvr-ch5`, approved), two day-shift archive stills, six staff badge photos and Pip's, the break room start frame, and three clips (`cam01-night-quiet`, `cam04-short-figure`, `cam05-breakroom-visit`). The site plan is drawn by `src/components/FloorPlan.tsx`.

Hanging question: what do they do in Zone R all night?

## Episode 4: Restricted processing (16 Dec) — to write

- **Trigger.** Priya's count: 480 pallets moved to Zone R, and Zone R reports 0.4 cubic metres. Maintenance alert: `VCRS-2 CAL SEQ LOST`. Nils Underhill posts, politely, that the calibration card is "not presently where it is kept".
- **Puzzle `ep4.cal` (kind `sequence`), procedure RP-21 VCRS Calibration.** Five stages, five symbols. Each stage's symbol is on a different record: the equipment plate photo (stage 1), a maintenance ticket, the sensor log's colour column, a hold-case label, a sticky note on CAM-07. Put them in stage order.
- **Unlock.** Engineering & Maintenance and Restricted Processing (equipment records, VCRS operating rules, sensor readings).
- **Payoff.** CAM-07 clip: a pallet goes into VCRS-2 and comes out the size of a lunchbox. Pip carries it off under one arm.
- **Follow-ups.** d1: the VCRS rule sheet (cold, 72 hours, no food, the sandwich incident). d2: Walt is finally allowed in, to fix the coffee machine circuit; his ticket is one line long. d3: STS headcount request, 11 to 60, "for collection".
- **Hanging question.** Where does it all go, and how?

## Episode 5: Collection preparations (20 Dec) — to write

- **Trigger.** Seasonal notice: collection window confirmed. Dispatch job fails: `MANIFEST MISMATCH`, four hold cases assigned to the wrong lift units.
- **Puzzle `ep5.manifest` (kind `match`), procedure RP-30 Dispatch Manifest Correction.** Four hold cases (colour band and symbol) to four lift units. Rules from three records: weight limits per unit, a "plush rides at the back" note from Tova, and one unit that is "not to carry anything that rattles".
- **Unlock.** Outbound Logistics (manifests, hold cases, destination code 90N, collection windows) and cameras CAM-06, CAM-08, CAM-09.
- **Follow-ups.** d1: Dale's complaint about large animals on the yard and what they have done to the fence. d2: CAM-09 clip, reindeer on Pad 9 at dusk, breath steaming. d3: the lift team roster, nine positions, position 1 "beacon: serviceable".
- **Hanging question.** Will it all be gone by the 24th?

## Episode 6: Final dispatch (24 Dec) — to write

- **Trigger.** 24 Dec, morning. Ice fog. `FINAL DISPATCH HELD`. The last manifest will not clear, most staff have gone home, and Tova writes to Terminal 7 directly because nobody else is logged in.
- **Puzzle `ep6.clear`, procedure RP-1 Final Dispatch Authority.** Five checks, each one a thing the family already learned: the dock tally method (ep1), the entity key (ep2), which camera shows Pad 9 (ep3), the first calibration symbol (ep4), which hold case rides at the back (ep5). Built as a short series of `code` and `select` procedures, or one `match`.
- **Unlock.** Seasonal Operations: the final dispatch record, status DEPARTED.
- **Payoff.** CAM-09 clip: the loaded sled and team leave Pad 9 into the fog. One figure in red, seen from behind, briefly.
- **Follow-ups.** +1 h: every dashboard number reads 0. Voss: "The building will be empty tomorrow. Well done, all." 25 Dec 07:00: a message to Terminal RT-07 from T. Quickthorn "on behalf of the consignee", thanking the operators by name. Then the site quietly returns to "terminal not registered" sometime in January, if you want it to.

## Backlog of small details to drop in anywhere

Delayed trucks, wrong PO quantities, label printer ribbon, yard light 6, overtime rota, candy cane consumption, XXS hard hats, thermostat wars, "animals on the yard are to be left alone, including the large ones" (already in SOP-21).
