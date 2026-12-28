# Tier 2: Islamic crescent tools

Part of [built/index.md](index.md). Tool rules: [tier-2-tools.md](tier-2-tools.md). The calendrical registry tools: [tier-2-calendrical.md](tier-2-calendrical.md).

Four tools for `calendrical/islamic-crescent`: Crescent Month Starts, Announced Month Start, Ramadan Across Years and Crescent Threshold Map.

## Rules

- **Not in the registry.** `criterion` is a required argument, so there is no `CALENDRICAL_CALENDARS` row and the generic calendrical tools do not read the calendar.
- **Every criterion is an example or the reader's.** There is no default. `data/crescent-examples.ts` holds the examples; a label gives values and place, and `EXAMPLE_NOTE` says the places and frames were chosen for the site. No tool, preset, chat doc or page text names an authority. The chat explains a named published rule only from pages it retrieves.
- **A computed date is a prediction.** Each tool prints `PREDICTION_NOTE`.
- **Two names, one home.** Months read `M01` to `M12`; `monthLabel` alone adds "Ramadan" to `M09` and "Shawwal" to `M10`. No name goes inside a printed call.
- **Umm al-Qura stops at 1600 AH.** `islamic-umalqura` has its own months for 1300 to 1600 and is `islamic-civil` outside them, so its lane ends at `UMALQURA_LAST_YEAR`.
- **The site computes no visibility.** No tool shows the Moon's altitude, elongation or age. A month starts on the next day when the criterion is met on the evening of the 29th, and otherwise after 30 days.
- **Reasons come from probes.** `refusedField` (`lib/crescent-calls.ts`) gives back the example's value one field at a time. An altitude or elongation that leaves no date reads "no date", because the library does not say whether it refused the value. Only latitude, longitude, zone and frame can read NO SIGNAL.

## Tools

- **A refused month start.** The library gives no reason, so `lib/crescent-announced-start.ts` asks again with the month before moved too, and states a reason only when that move lets the date in.
- **Month rows.** `monthRows` (`widgets/families/calendrical/month-rows.ts`) draws one lane for each month, days counted from the row's earliest start: a day cannot be seen on a year's axis.
- **The map's edges.** An edge is where the date changes with the two values, not a measurement of the Moon (`EDGE_NOTE`).
- **Tracing.** `lib/crescent-map-trace.ts` relies on one fact: a higher threshold never gives an earlier date, so each edge is a staircase that only falls. It probes near the edges only, in whole steps of 0.1°, with `edgeSteps`. The facts test holds the probe count under a ceiling, so a change that reads the whole map fails. A scan takes its turns from `createSlicer` and stops on abort.

## Shared set

| Piece | Home |
| --- | --- |
| Library loader, calls, state, mount | `lib/crescent-{lib,calls,state,tool-mount}.ts`; fields in `lib/crescent-fields.ts` |
| Year bounds, preset, year and month fields, "no date" and its width, calls length | `lib/crescent-tool-view.ts`; wired by `wireMonthFields` in `lib/crescent-tool-mount.ts` |
| A count with its word | `plural`, `lib/plural.ts` |
| Criterion fields, start table | `widgets/families/crescent/` |
| Month rows | `widgets/families/calendrical/month-rows.ts` |
| `numberOf`, `printedCall`, `edge`, `edgeSteps` | `lib/call-probes.ts`; see [tier-2-platform.md](tier-2-platform.md#component-kit) |

No piece in `widgets/families/crescent/` imports the examples: the tool passes them in. A fifth tool uses `loadCrescentLib`, the criterion fields and `CRESCENT_EXAMPLES` unchanged.
