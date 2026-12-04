# Story bible

**Spoilers. Parent and agents only.** This is the canon. If content disagrees with this file, fix one of them.

## Premise

Santa's workshop cannot make every modern, commercially sold toy. A network of 31 human-run facilities quietly buys them instead. Our story follows one: **Northern Distribution Services (NDS), Facility 14, Tarn Ridge Transfer Station**, somewhere on the northern tundra. Its location is never stated.

The family finds the facility's internal console, FACOPS, on an old remote terminal (RT-07) that should have been switched off in 2022. Over December they discover what the place is for, and on the 24th they help the last shipment leave.

The site never says "game", never shows chapters, and never names Santa before episode 6. Even then he is named once, as "S. Claus" on the account record and in the sign-off of the 25 Dec message, and seen once, from behind, in a red coat. Staff say **the consignee**, **the customer**, or **account 001**.

## Tone rules

- Employees treat the extraordinary as workplace nuisance. The shrinking machine trips the coffee machine. The reindeer damage the yard.
- Humour comes from people being tired and literal, never from jokes aimed at the reader.
- Not every oddity is explained. Leave these open for good: how the forecast is exact to the unit, what "reviewed twice" means, where the other 30 facilities are, who owns Halvard Systems.
- Nothing frightening. No villain. The stakes are "the shipment might be late".
- No real brands, no real companies, no real children's data.

## The facility

| | |
|---|---|
| Company | Northern Distribution Services (NDS) |
| Facility | FAC-14 Tarn Ridge Transfer Station, Northern Region 3 |
| Console | FACOPS 4.2.7 build 1183, by Halvard Systems |
| Station time | "FLT", two hours behind New York (`America/Denver` in config; not `America/Edmonton`, which browsers and the server disagree about for December 2026) |
| Terminal | RT-07, class RT, clearance C0, operator "REMOTE OPERATOR (GUEST)" |
| Weather | -20 to -35 C all season. This matters (see VCRS). |

### Layout (also the camera plan)

```
                 N
   [Pad 9: collection zone, open air, no road]            CAM-09
   +-----------------------------------------------+
   | Zone R  | Zone S outbound staging             |      CAM-07 (R), CAM-08 (S)
   | (VCRS)  |                                     |
   |---------+-------------------------------------|      Apron (air freight) to the NE, CAM-06
   | Aisles A B C D E F G H  (pallet racking)      |      CAM-04 (aisle C, looking north)
   |                                               |==1   Truck docks 1-4 on the EAST wall
   | Break room | Admin |                          |==2   CAM-03 (docks, interior), CAM-05 (break room)
   +--[entrance]-----------------------------------+==3   (Dock 3 door frozen shut, MT-2291)
       CAM-02            yard, fence, gate  CAM-01  ==4   Dock 4 has a side door. Things come in by it.
```

Zones: A plush, B building, C vehicles, D games, E arts and science, F dolls and figures, G outdoor, H facility supplies. **Zone R** is restricted processing. **Zone S** is outbound staging. **Pad 9** is the collection zone.

Exterior: one long, low, windowless building in pale grey-blue corrugated steel with a navy stripe at the roofline, four numbered dock doors under sodium lamps, a small glazed entrance porch, chain link fence, flat treeless snow to the horizon.

## People

Humans know little. Each knows a different slice, and nobody compares notes.

| Name | Role | Voice | Knows |
|---|---|---|---|
| **Helen Voss** | Site Director | Terse, numbered lists, final | Everything. Will not say. |
| **Dale Purdy** | Receiving Supervisor, days | Nineteen years in warehouses, complains with precision | Nothing. Suspects the customer is strange. |
| **Priya Raman** | Inventory Control Lead | Exact, dry, has stopped asking | That the forecast is never wrong. |
| **Walt Brennagh** | Maintenance Technician | Laconic, fixes things out of spite | That Zone R's "big unit" does something to the power. |
| **June Abernathy** | Procurement Coordinator | Chatty, practical, mildly aggrieved | The six shell companies. Not why. |
| **Tomas Rivera** | Systems (remote contractor) | Apologetic, always travelling | More than he admits. First to address the family directly. |
| **Sam Okoro** | Night Security | Careful log-keeper, logs it "as a fox" | Sees the most. Believes the least. |

Elves appear from episode 3. They are **Special Technical Services (STS)**, seconded staff whose employer of record is "N.P. Secondment". Badge numbers begin `STS-`. They are small (records give heights around 100 cm), work nights, keep the break room at 9 C, eat nothing from the vending machine except candy canes, and are impeccably polite in writing.

| Name | Role | Notes |
|---|---|---|
| **Tova Quickthorn** | Seasonal Liaison Lead | Speaks for the consignee. Signs the final message. |
| **Nils Underhill** | VCRS Calibration Supervisor | Formal, footnotes everything. |
| **Pip Larkspur** | VCRS Technician | Young, enthusiastic, the one caught on camera first. |

Badges on record: Quickthorn STS-0401 (99 cm), Underhill STS-0402 (101 cm), Larkspur STS-0417 (104 cm). Pip signs notices "P. Larkspur (Pip), for the night team". NDS's own headcount is 44 across three shifts (day 24, swing 16, night 4); Personnel and the dashboard must agree.

O. Bramblewick (STS) signs for night deliveries at the Dock 4 side door, with a drawing. Zone R counts: 480 hold cases before the 15 Dec fault, 494 after the queue was cleared on the 16th, 525 by `ep4.d3`.

From 20 Dec the STS headcount grows from 11 to about 60.

## The consignee and the demand

- All stock is "reserved for consignee account 001". Sales to date: 0.
- Demand comes from source system **LTR-INTAKE**. LTR is "letters". Lines are individual requests.
- From episode 2, Demand Planning shows **LIST STATUS**: VERIFIED or UNDER REVIEW ("reviewed twice"). Purchasing is blocked for lines under review.
- Purchasing is split across six buyer entities so no manufacturer notices the scale. Their initials, in purchase-order order, spell the procurement entity key: **S**able Harbor Imports, **L**archfield Trading, **E**venfall Wholesale, **I**ronwood Gift & Novelty, **G**reenmantle Supply, **H**alcyon Retail Partners.
- Destination code for outbound is **90N** (episode 5).

## VCRS: the Volumetric Cargo Reduction System

Staff call it "the big unit". Designation **VCRS-2**, in Zone R. To the humans it is just equipment they are not allowed to touch.

Rules (keep these consistent):

1. **Ratio.** Linear 12:1. A foot becomes an inch; a full pallet becomes about the size of a lunchbox. Weight falls with volume.
2. **Cargo.** Non-living goods only. No liquids over one litre, no loose batteries, nothing warm. No food (there is a framed incident report about a sandwich).
3. **Containers.** Cargo goes in on a standard pallet inside an **R-crate** (reduction-rated, colour-banded by zone). It comes out as a **hold case**: a ribbed aluminium case with a coloured band and a symbol.
4. **Cold.** Reduced cargo is stable only below -10 C. Above that it begins to return to size within hours. This is why the facility is on the tundra, why Zone S is unheated, and why transport is open-air.
5. **Time.** Even cold, a hold case is rated for 72 hours. Hence the rush before the 24th.
6. **Restoration.** Done by the consignee at destination only. "Do not attempt restoration on site." Nobody at FAC-14 has seen it done.
7. **Calibration.** VCRS-2 runs a five-stage calibration sequence, each stage a symbol. If the sequence is lost the unit will not cycle (episode 4).
8. **Side effects.** Lights dip, radios play static for a minute, and the break room coffee machine resets to 12:00.

## Transport

Hold cases go from Zone S to Pad 9 and leave by "lift team": reindeer in harness with an open sled, arriving from 20 Dec. Records call them **lift units** and schedule them like aircraft, with collection windows. Dale's complaints about "the large animals" and yard damage start in episode 5. Team positions are numbered 1 to 9; position 1 has a "beacon" that matters in episode 6. The team is one alone at the front and four pairs. Number 3 will not pull with a rattle behind her; number 5 eats the salt pile; number 7 looks in trucks; number 9 is fastest.

The sled is **carrier CR-1**: bare wood, runners, four load positions (1 front to 4 back, limits 200, 400, 200 and 100 g). Plush always rides in position 4 because the consignee leans on it. **O. Bramblewick** (STS) is the Lift Team Handler. Lifts are LIFT-01 (trial, 20 Dec) to LIFT-04 and LIFT-FINAL on the 24th, all to 90N. Text never calls the animals anything but "the lift team" or "large animals" before episode 6; Dale "is not typing it into a work system".

## What the family did

Keep this list current; episode 6 pays it back.

1. Restored the terminal by counting pallets at each dock (RP-7).
2. Reopened procurement by rebuilding the entity key (RP-12).
3. Re-mapped the cameras after the recorder lost its channel map (RP-15).
4. Re-calibrated VCRS-2 after the calibration card went missing (RP-21: Snowflake, Moon, Star, Tree, Diamond).
5. Corrected the trial lift's manifest so it could leave Pad 9 (RP-30: footballs, bricks, board game, plush at the back).
6. Authorised the final dispatch from RT-07 when every other terminal had lost its link in the ice fog (RP-1).

Staff refer to them as "whoever is on Terminal 7". The final acknowledgment, from T. Quickthorn on behalf of the consignee, thanks "the operators at RT-07" by first name (private personalization; see `docs/OPERATIONS.md`).
