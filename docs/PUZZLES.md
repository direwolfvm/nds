# Puzzles

**Spoilers: this file contains every answer.** Definitions live in `content/puzzles/*.yaml`, which the server reads and the browser never receives.

In the fiction a puzzle is a **procedure** (RP-n) under System Status > Procedures.

## Design rules

- Solvable by a seven-year-old with an adult: counting, small sums, first letters, matching, ordering.
- The children should have to *notice* something. The adult should not have to explain a concept.
- Every procedure has an operational reason, a triggering event, clues in records the family can already open, one deterministic answer, forgiving input, specific feedback for likely mistakes, three hints and a visible consequence.
- Nobody is ever locked out. Wrong answers cost nothing. (Fifteen tries a minute trips a "service busy" message; that is all.)
- All "hacking" is pretend and happens inside this app.

## Hints

Each puzzle has an ordered list of hints. They appear on the procedure page as notes left by staff.

- A hint with `auto: N` appears by itself after N wrong attempts.
- The parent can release the next one at any time: `npm run nds -- hint ep1.restore`.
- The last hint of each puzzle has no `auto`, so the near-answer only appears if you release it.

## ep1.restore — RP-7 Workstation Profile Restore

| | |
|---|---|
| Kind | `code`, four single-digit boxes (Dock 1 to Dock 4) |
| Available | `ep1.open` |
| Releases | `ep1.restored` and the chain after it |
| **Answer** | **5 4 0 6** |

**Reasoning.** On the snapshot date (3 Dec), add the pallets of RECEIVED shipments at each dock.

| Dock | Shipments | Pallets |
|---|---|---|
| 1 | RCV-1203-01 (2), RCV-1203-04 (3) | **5** |
| 2 | RCV-1203-02 (1), RCV-1203-05 (2), RCV-1203-07 (1) | **4** |
| 3 | none; door frozen shut (ticket MT-2291) | **0** |
| 4 | RCV-1203-03 (4), RCV-1203-06 (2) | **6** |

**The trap.** RCV-1203-08 (5 pallets of walrus) is scheduled for Dock 3 but is IN TRANSIT. Counting it gives 5456, which gets "Dock 3 reports a door fault; nothing can have been received there". The receiving sheet's total row (15) lets them check their sum.

**Hints.** After 3 tries: look at Dock 3, the door is stuck. After 6: only RECEIVED rows count, and docks 1, 2 and 4 took more than one truck. Parent only: Dock 1 is 2 + 3.

A test recomputes 5406 from the shipment records, so the puzzle cannot drift from its clues.

## ep2.relink — RP-12 Procurement Link Recovery

| | |
|---|---|
| Kind | `code`, one six-letter box |
| Available | `ep2.open` |
| Releases | `ep2.relinked` |
| **Answer** | **SLEIGH** (case, spaces and dashes ignored) |

**Reasoning.** RP-12 lists six purchase orders. Find each in Receiving, read the "Billed via" company, sort by PO number, take first letters.

| PO | Billed via | |
|---|---|---|
| PO-40112 | Sable Harbor Imports LLC | S |
| PO-40127 | Larchfield Trading Co. | L |
| PO-40139 | Evenfall Wholesale Ltd. | E |
| PO-40151 | Ironwood Gift & Novelty | I |
| PO-40164 | Greenmantle Supply Group | G |
| PO-40178 | Halcyon Retail Partners | H |

Two other 3 Dec shipments (PO-40183, PO-40190) are not on the list; they are there so the family has to pick the right six. The right letters in the wrong order get "use purchase order number order, lowest first".

**Hints.** After 3 tries: they all came in on 3 Dec. After 6: it starts with S, then L. Parent only: all six names ("I did not choose the word").

## ep3.map — RP-15 Camera Channel Assignment

| | |
|---|---|
| Kind | `match`, five channels, each shown as an unlabelled still with a list of camera positions under it |
| Available | `ep3.open` |
| Releases | `ep3.mapped` (Security & Surveillance, Personnel) and the chain after it |
| **Answer** | **Channel 1 = CAM-04, 2 = CAM-01, 3 = CAM-05, 4 = CAM-03, 5 = CAM-02** |

**Reasoning.** Each picture has one thing in it that says where the camera is.

| Channel | Still | What to notice | Camera |
|---|---|---|---|
| 1 | `nvr-ch1` | A sign with the letter C hanging over the aisle | CAM-04 Aisle C |
| 2 | `nvr-ch2` | Outdoors, from high up: the whole building, the fence, dock numbers 1 to 4 on the outside wall, snow | CAM-01 Yard mast |
| 3 | `nvr-ch3` | The vending machine and the coffee machine | CAM-05 Break room |
| 4 | `nvr-ch4` | Indoors: four doors with 1, 2, 3, 4 painted on them, concrete floor | CAM-03 Docks, inside |
| 5 | `nvr-ch5` | Outdoors, close: the glass porch and its door, no dock numbers | CAM-02 Entrance porch |

RP-15 lists what each camera position looks at, so nobody needs to have seen the building.

**The traps.** Two pictures show the dock numbers (one from the yard, one from inside) and two are outdoors (yard and porch). Swapping either pair gets a reply that names the difference: "one camera is outdoors in the snow, the other is indoors" or "CAM-01 is high on a mast, CAM-02 is close to the front door". A position used twice, or a channel left blank, is called out as such. Any other mistake names the first wrong channel and what to look at in it.

**Hints.** After 3 tries: only one room has a vending machine. After 6: snow means the yard mast, concrete floor means inside, and the aisle has a letter on a sign. Parent only: all five, from Tomas ("Sam read them to me down the telephone").

**Keeping the answer on the server.** The browser receives each still as `/media/nvr-chN`, the channel label and the list of positions. The still ids say nothing about the camera, and no channel number equals its camera number. `content/cameras.yaml` is what ties a still to a camera (it is that camera's live view), and a test derives the answer from it and checks the Security screen's channel table agrees.

## ep4.cal — RP-21 VCRS Calibration Sequence

| | |
|---|---|
| Kind | `sequence`, five stages, seven symbols to choose from |
| Available | `ep4.open` |
| Releases | `ep4.calibrated` (Engineering & Maintenance, Restricted Processing, camera CAM-07) and the chain after it |
| **Answer** | **Snowflake, Moon, Star, Tree, Diamond** |

**Reasoning.** The calibration card is missing. Each of the crew wrote down the one stage they hold, each in a different place. Every clue says its own stage number, so the work is finding them, not ordering them.

| Stage | Symbol | Where | Who |
|---|---|---|---|
| 1 | Snowflake | Notice boards > Maintenance, ticket MT-2319 | Nils Underhill, who thinks that is where broken things are written down |
| 2 | Moon | Notice boards > General, Pip's photograph (`cal-note`): a yellow note on the vending machine reading "2 = ☾" | Pip Larkspur |
| 3 | Star | Personnel > Shifts, the STS line | Tova Quickthorn |
| 4 | Tree | Receiving, RCV-1215-01 (barcode labels, 15 Dec), delivery note | O. Bramblewick, who drew it in the signature box |
| 5 | Diamond | System Status > Scheduled jobs, VCRS-TLM | Nobody: the unit recorded it |

Stage 2 is the one the children have to *look* at: the message does not say what is on the note. Ring and Wave are spare symbols and appear nowhere.

**Feedback.** The right five in the wrong order is called out as such. Otherwise the reply names the first stage that is wrong and where that stage was written down. A blank stage gets "every stage needs a symbol".

**Hints.** After 3 tries (Nils): stage 1 is on the Maintenance board, stage 2 is in Pip's photograph. After 6 (Nils): where stages 3, 4 and 5 are. Parent only (Tomas): all five in order.

A test reads the four written clues out of the records, checks the photograph's manifest entry asks for "2 = moon", and checks the result is the answer. Before approving a regenerated `cal-note`, look at it: the note must show a 2 and a crescent moon and nothing else.

## ep5.manifest — RP-30 Dispatch Manifest Correction

| | |
|---|---|
| Kind | `match`, four hold cases to four load positions on the carrier |
| Available | `ep5.open` |
| Releases | `ep5.cleared` (Outbound Logistics, cameras CAM-06, CAM-08, CAM-09) and the chain after it |
| **Answer** | **Position 1 Orange (footballs), 2 Blue (bricks), 3 Yellow (board game), 4 Green (plush walrus)** |

**Reasoning.** The carrier has four load positions, 1 at the front and 4 at the back. Three rules, in three places:

| Rule | Where |
|---|---|
| Plush rides at the back, position 4 | T. Quickthorn's notice, General board |
| Nothing that rattles goes in position 1 (right behind the team) | O. Bramblewick's note, Handover board |
| No case heavier than its position's limit | Weights: Restricted Processing > Trial lift. Limits: Engineering & Maintenance > Carrier CR-1 |

| Case | Weight | Shake test | | Position | Limit |
|---|---|---|---|---|---|
| Green, plush walrus | 60 g | No sound | | 1 front | 200 g |
| Orange, footballs | 180 g | No sound | | 2 | 400 g |
| Yellow, board game | 150 g | Rattles | | 3 | 200 g |
| Blue, bricks | 300 g | Rattles | | 4 back | 100 g |

Green goes to 4. Blue is the heaviest and only position 2 can take it. Yellow and Orange are left for 1 and 3; both are light enough for either, and Yellow rattles, so Orange is 1 and Yellow is 3. The sums are comparisons of numbers under 500.

**Feedback.** Names the rule that was broken and where to read it: the plush, a rattle in position 1, or the blue case being too heavy. A blank or a position used twice is called out as such. Every wrong manifest gets a specific reason.

**Hints.** After 3 tries (Tova): start with the plush, then the heaviest case. After 6 (Bramblewick): two cases and positions 1 and 3 are left; look at the shake test. Parent only (Tomas): all four, front to back.

A test reads the weights, limits, shake results and the two written rules out of the records, tries all 24 manifests and checks exactly one is allowed and that it is the answer.

## ep6.clear — RP-1 Final Dispatch Authority

| | |
|---|---|
| Kind | `match`, five checks, each with its own list of choices |
| Available | `ep6.open` (24 Dec) |
| Releases | `ep6.dispatched` (Seasonal Operations, the departure clip), then `ep6.empty` an hour later and `ep6.thanks` on the 25th |
| **Answer** | **1 Dock 3 · 2 SLEIGH · 3 CAM-09 · 4 Snowflake · 5 Green band** |

**Reasoning.** Nothing new to work out. The consignee's system will only release the final lift to a terminal that "knows this site", so it asks one thing from each earlier procedure. Every record the family used the first time is still open.

| Check | Answer | From | Still visible in |
|---|---|---|---|
| 1. Which dock took in nothing on 3 Dec? | Dock 3 | RP-7 | Receiving, the 3 Dec sheet; ticket MT-2291 |
| 2. The entity key | SLEIGH | RP-12 | The six "Billed via" names |
| 3. Which camera shows Pad 9? | CAM-09 | RP-15 | Security & Surveillance |
| 4. Calibration stage 1 | Snowflake | RP-21 | Nils's ticket MT-2319 |
| 5. Which hold case rides at the back? | Green band (the plush) | RP-30 | Tova's loading notice; Restricted Processing > Trial lift |

**Feedback.** Names the first check that is wrong and where it was found the first time.

**Hints.** After 3 tries (Tova): the reply says which check stopped it; go back to that screen. After 6 (Tomas): a nudge for each of the five. Parent only (Voss): all five, numbered. "I am not supposed to know any of that. Send it."

A test derives each of the five answers from the same records the earlier episodes' tests use.

**On the night.** If the family is stuck and bedtime is close, `npm run nds -- hint ep6.clear` releases the next note, and `npm run nds -- solve ep6.clear` lets the lift go.

## Puzzle kinds the engine supports

| Kind | Fields in YAML | Player enters |
|---|---|---|
| `code` | `fields`, `answers` (list of accepted values) | digits or letters; compared after stripping everything but A-Z 0-9 |
| `select` | `options`, `answer` | one record from a list |
| `sequence` | `symbols`, `answer` (ordered list) | one symbol per step |
| `match` | `items`, `slots`, `answer` (map) | a slot for each item. An item may carry its own `slots` instead of the shared list (RP-1 does). An item may carry `media: <asset id>`; the procedure page then shows that still above the item's list (only once the asset is approved and released). Use asset ids that do not give the answer away. Feedback patterns see the entry as `item=slot,item=slot,...` in `answer` order. |

All take `feedback` (regular expressions on the normalized entry, first match wins), `wrong` (rotating fallback text), `success`, and `hints`.
