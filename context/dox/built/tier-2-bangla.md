# Tier 2: Bangla calendar tools

Part of [built/index.md](index.md). Tool rules: [tier-2-tools.md](tier-2-tools.md). The calendrical tools: [tier-2-calendrical.md](tier-2-calendrical.md).

Three tools for the Bangla calendar of Bangladesh: Bangla Rule Split (one ISO day under all three rules, over its ISO year), Printed Bangla Date Check (which rules give a date pair printed on a paper) and Bangla Anniversary Dates (a Bangla month and day over eight years, and one to four years on). The calendar-systems guide links all three, and they link each other.

## Rules

- **No tool picks a rule.** No rule control, default, preset or argument. Every read asks all the rules and shows all of them, in the order of `RULES`. No text calls a rule right, wrong, official, current or recommended.
- **The library answers; the site draws.** No month length, leap test, year offset or date arithmetic on the site. The printed call is the call made.
- **Three kinds of missing answer.** Typed text the library refuses is NO SIGNAL, in amber. A Bangla day a rule does not have reads "no date", muted and dotted, and is a correct answer. A day no rule has says "No rule has this Bangla date.", never that the three rules agree (`isoLine`).
- **Years outside a rule's use are computed.** A plate's caption names the rule only. Page text says when each rule came into use, from `RULE_YEARS`.
- **Words.** "Bangla"; "Bengali calendar" is written only of West Bengal's, which is astronomical, can differ and is computed by no tool. No page, preset or chat text names a gazette, a law, a body or a person. `lib/bangla-words.test.ts` reads the files.
- **Month names are Dox data** (`data/bangla-calendar.ts`). A slot reads `M09 Poush`; a printed call holds `"M09"`.
- **Typed values pass as typed.** Nothing is trimmed, padded or repaired.
- **Not in the registry, the Converter or the Bench.** Every call takes a required `rule`, which the registry adapters have no place for.

## Shared blocks

| Block | Home | What it holds |
| --- | --- | --- |
| Loader | `lib/bangla-lib.ts` | `loadBanglaLib` |
| Reader | `lib/bangla-reader.ts` | `RULES`, `readDay`, `buildDay`, `banglaDateText`, `ruleLine`, `isoLine` |
| Facts | `data/bangla-calendar.ts` | `RULE_LABELS`, `RULE_YEARS`, `MONTHS`; no value import from the library |
| Plates | `widgets/families/bangla/rule-plates.ts` | `banglaPlates` and `isoPlates`: `variantPlates` bound to the three rules |
| Control layout | `widgets/families/calendrical/tool-controls.module.css` | The grid of short fields two of the tools lay their controls on |
| Date fields | `widgets/families/calendrical/calendar-date-fields.ts` | Year slot, month select and typed day, with their read and paint |
| Printed-date check | `lib/printed-date-check{,-view,-template,-mount}.ts` | The whole tool for a calendar given as a `VariantCalendar`; the Nanakshahi one stands on it too |
| Anniversary dates | `lib/anniversary-dates{,-view,-template,-mount}.ts` | The same for a month and day over eight years, with the chart passed in |
| Variant plates | `widgets/families/calendrical/variant-plates.ts` | One plate per named variant and a line, for any calendar; the Japanese plates stand on it too |
| Variant reader | `lib/variant-reader.ts` | Asks every rule and builds the printed call, with `add` and `diff` bound for the anniversaries |
| Year and date lanes | `widgets/families/calendrical/year-date-lanes.ts` | The anniversaries' lane and table per rule over eight years |
| Overflow choices | `lib/overflow-choices.ts` | What a day missing in the target year gives, and its two choices |

A second calendar with named variants adds a data file, a reader and one binding of each core it uses. No shared file names a calendar.

## The tools

**Rule Split** starts from an ISO date and uses `convertDateToBanglaCalendar`. A year is read once and kept, and a stretch starts where the answers change, so nothing works out a boundary.

**Printed Check** starts from a Bangla date, with or without the ISO date printed beside it. A rule gives the pair when the ISO date it builds is the same text as the typed one. Nothing says a paper is wrong.

**Anniversary Dates** starts from a Bangla month, day and first year. It alone calls `addDateInBanglaCalendar` and `diffDateAsDurationInBanglaCalendar`, each rule from its own first-year date, and a rule with no start date makes neither call. Its neighbours compare calendars; this one compares the rules of one.
