# Episode plan

**Spoilers.** Times are America/New_York. Dates are the plan, not a promise: every event can be moved or held (see `docs/OPERATIONS.md`).

Status: **all six episodes are written and tested.** Check `npm run media -- list` for anything not yet approved, and publish approved media to the bucket (`npm run media -- publish`) before each episode opens.

Each episode follows the same cycle: something changes, it creates a problem, the family investigates, solves a procedure, gets a reward, then more arrives over the next days and a new question is left hanging.

## How follow-ups are timed

Follow-up events chain from the puzzle solve with `delay: next 07:00`. Solve on the 4th and they land on the 5th, 6th and 7th. Episode 1 is the exception: its third follow-up lands ten hours after the second, on the same day, so a family that starts on the 5th has finished episode 1 before episode 2 opens on the 8th. Solve late and the whole chain moves with it, in order. An episode opens on its calendar date **and** only after the previous episode's first follow-up, so nothing is skipped.

## Episode 1: Initial discovery (4 Dec) — built

| Event | When | What appears |
|---|---|---|
| `ep1.open` | 4 Dec | Recovery mode. Dashboard, category totals (99.9% toys), the 3 Dec receiving sheet, two maintenance tickets, System Status, procedure RP-7. Everything else refuses. |
| `ep1.restored` | RP-7 solved | Operator profile loads. Inventory detail and search with product photos, live receiving, all notice boards. |
| `ep1.evening` | +4 h | Tomas: "Who is on RT-07?" Dale's handover: five pallets of walrus are coming. |
| `ep1.d1` | next 07:00 | The walrus truck lands (ledger goes to exactly 4,000). Dale: "Who is buying these?" Priya: the forecast is never wrong. Dock 4 side door found unlatched. New exterior photo. |
| `ep1.d2` | next 07:00 | Coffee machine resets when "the big unit in Zone R" starts. Small footprints at Dock 4, going in, none coming out. Second plane this week. |
| `ep1.d3` | +10 h, same day as `ep1.d2` | PROC-SYNC fails night 6. June orders by telephone. Voss: the XXS safety boots order is not an error. |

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

## Episode 4: Restricted processing (16 Dec) — built

| Event | When | What appears |
|---|---|---|
| `ep4.open` | 16 Dec 07:00, after `ep3.d1` | Priya: 480 pallets have gone into Zone R and STS say they take up 0.4 cubic metres. Alert `VCRS-2 CAL SEQ LOST`. Nils: the calibration card is "not presently where it is kept"; the crew have each written their stage down somewhere. Dale: 14 pallets queued at the Zone R door. Walt: the coffee machine has stopped resetting and he does not like it. Procedure RP-21. Engineering and Restricted Processing refusals now point at RP-21. |
| `ep4.calibrated` | RP-21 solved | Engineering & Maintenance (equipment register, sensor readings). Restricted Processing (unit VCRS-2, cycle log, hold case store with a photo). CAM-07 Zone R: live view and two archive clips of cycle 0481, a pallet going in and a lunchbox-sized hold case being carried off. Nils thanks "the operators of terminal 7". The coffee machine resets again. Inventory's Zone R filter explains hold cases instead of refusing. |
| `ep4.d1` | next 07:00 | Dale has watched the camera twice and goes to sit in his truck. Priya's count: 494 hold cases on four shelves. Pip posts the operating rules (cold, 72 hours, no food, restoration by the consignee only). |
| `ep4.d2` | next 07:00 | Voss will not be taking questions. Walt is let in, moves the coffee machine to its own circuit and closes MT-2288 in one line. Nils explains rule 4: the sandwich. |
| `ep4.d3` | next 07:00 | Tova Quickthorn's first notice: STS grows from 11 to 60 from 20 Dec, "for collection". June needs 49 more pairs of XXS boots. CAM-07 shift change. Sam: no outbound truck all season, and the north door opens onto a square of snow. |

Media: `cal-note` (the stage 2 clue), `cam07-idle` (the anchor for every Zone R picture), start frames `cam07-in` and `cam07-out`, clips `cam07-cycle-in` and `cam07-cycle-out`, `holdcase-01`, `cam07-crew`. The shrink is shown as two clips, in and out, because one image-to-video clip cannot change the size of an object convincingly.

Hanging question: where does it all go, and how?

## Episode 5: Collection preparations (20 Dec) — built

| Event | When | What appears |
|---|---|---|
| `ep5.open` | 20 Dec 07:00, after `ep4.d1` | Voss: the collection window is confirmed, 20 to 24 Dec, from Pad 9. Alert `DISPATCH HELD: MANIFEST MISMATCH`: the trial lift's four hold cases are in the wrong load positions (typed by a new arrival wearing mittens). Tova's rule, Bramblewick's rule, Walt's load test of the carrier ("I did not ask what pulls it"), Priya's weights. STS grows from 11 to 60; staff on site 104. The boots arrive. Procedure RP-30. Outbound's refusal now points at RP-30. |
| `ep5.cleared` | RP-30 solved | Outbound Logistics: the corrected manifest, collection windows LIFT-01 to LIFT-FINAL, destination 90N ("no road, no rail, not an air freight route; one night"). Cameras CAM-06 Apron, CAM-08 Zone S (clip: four cases carried out of the north door) and CAM-09 Pad 9 (still: two runner lines and hoof prints that stop in the middle of the pad). Sam writes "departed" in the log. |
| `ep5.d1` | next 07:00 | Dale: nine large animals on the yard, a fence panel down, the salt pile eaten, one looked in his truck. Voss: SOP-21, last line; the fence is mended on the 26th every year. Bramblewick apologises and asks who fed them what. |
| `ep5.d2` | next 07:00 | CAM-09 clip at dusk: the lift team in harness on Pad 9, breath steaming. Sam does not log a fox. Dale knows what those are and will not type it into a work system. June is asked to buy 200 kg of carrots, split six ways. |
| `ep5.d3` | next 07:00 | Lift team roster, nine positions, position 1 "Beacon: serviceable". CAM-09 still: one red light in the fog. Priya's sums say it will not all be gone by the 24th; Voss says it will. Voss: if the weather turns, every logged-in terminal will be needed, "that means you as well, Terminal 7". |

The design changed from the first plan in one way: the four hold cases go to four **load positions on one carrier**, not to four lift units. The nine lift units are the team that pulls it. Player-visible text never says what the animals are; the pictures do.

Media: `fence-damage`, `cam06-live`, `cam08-live` (anchor for Zone S), start frame `cam08-load` and clip `cam08-carry`, `cam09-live` (anchor for Pad 9), `cam09-tracks`, start frame `cam09-team` and clip `cam09-team-dusk`, `cam09-beacon`.

Hanging question: will it all be gone by the 24th?

## Episode 6: Final dispatch (24 Dec) — built

| Event | When | What appears |
|---|---|---|
| `ep6.open` | 24 Dec 07:00, after `ep5.cleared` | Ice fog. Alert `FINAL DISPATCH HELD: NO AUTHORITY`. Voss: every terminal in the building lost its link at 03:10; RT-07 is the only one logged in. Tova writes to Terminal 7 directly: five people each know one of the five things it will be asked, "you know all five". Priya was wrong about the sums. Dale: the racking is empty and one red light is waiting in the fog. Zone S camera shows bare shelves; Pad 9 camera shows the loaded carrier, the team and the red light. Procedure RP-1. Staff on site 64. |
| `ep6.dispatched` | RP-1 solved | Seasonal Operations: the final dispatch record (authorised by terminal RT-07, "carrier driven by the consignee, in person", DEPARTED) and the season summary. CAM-09 clip: the team and the loaded carrier move off into the fog with a figure in a red hooded coat on the seat, seen from behind. Tova: "He looked up at your camera before he left." Sam is not putting what he saw in the log. |
| `ep6.empty` | +1 hour | Every stock number on the dashboard and in Inventory reads 0; staff on site 1; clear night with northern lights. Voss: "Well done, all. That includes Terminal 7." Pip has refilled the vending machine and put the thermostat back on 20. Dale: "See you all in August." |
| `ep6.thanks` | 25 Dec 07:00, after `ep6.dispatched` | Mail to Terminal RT-07 from T. Quickthorn "for S. Claus, consignee, account 001": he knows who did each of the six things, he keeps a list, "you are on the good half". Seasonal Operations gains the consignee account record with the name on it. This is the first and only place the name appears. |

Episode 6 opens after `ep5.cleared`, not `ep5.d1`, so a family that finishes episode 5 late still gets the 24th. If they have not finished episode 5 by then, solve it for them (`npm run nds -- solve ep5.manifest`) or release `ep6.open` by hand.

**Personal touch.** The 25 Dec message in the repository is addressed to "the operators at RT-07". To thank the children by first name, add a live notice against production (see `docs/OPERATIONS.md`); names never go in the repository.

Media: `cam08-empty`, `cam09-hold` (live view while the lift is held), start frame `cam09-final` and clip `cam09-final-departure`, `cam09-after`, `site-ext-03`.

Afterwards: the site can quietly return to "terminal not registered" sometime in January, if you want it to.

## Backlog of small details to drop in anywhere

Delayed trucks, wrong PO quantities, label printer ribbon, yard light 6, overtime rota, candy cane consumption, XXS hard hats, thermostat wars, "animals on the yard are to be left alone, including the large ones" (already in SOP-21).
