# Slice 4: name the Easter reckoning, count days from the month's end

Findings B-F1, B-F2, B-F4, and the library part of C-F2 and C-F9. Paths are under `packages/gmt/src/`. **Before** 5 (same files);
may run beside 1 to 3 and 6. Test first.

## Signatures (breaking, no shim)

```ts
export type EasterComputus = "gregory" | "julian";
export function easterSunday(year: number, computus: EasterComputus): string; // "" on invalid input
// HolidayRule
| { kind: "easterRelative"; offsetDays: number; computus: EasterComputus }
| { kind: "fixed"; month: number; day: number; observed?: ObservancePolicy }                        // day may be negative
| { kind: "calendarFixed"; calendar: CalendarSystem; monthCode: string; day: number; observed?: ObservancePolicy } // same
```

| Rule | Source |
| --- | --- |
| The caller names the computus; no default | Two are in use, and neither can be GMT's choice: [design rules § International authority first](../../../coding-standards/design-rules.md). Same shape as `criterion` and `variant`, which are positional and required |
| `"gregory"` for Gregorian everywhere | The calendar type of [UTS #35](https://unicode.org/reports/tr35/#UnicodeCalendarIdentifier), already GMT's id |
| `day: -1` is the month's last day, `-2` the one before | [RFC 5545 §3.3.10](https://www.rfc-editor.org/rfc/rfc5545#section-3.3.10), `BYMONTHDAY` (`-31` to `-1`) |
| A day the month lacks is skipped, not moved | RFC 5545 §3.3.10, "invalid date … MUST be ignored"; [RFC 7529 §4.1](https://www.rfc-editor.org/rfc/rfc7529#section-4.1), `SKIP=OMIT` |
| `0` is invalid | RFC 5545 §3.3.10 grammar, `monthdaynum` starts at 1 |

## B-F1, B-F2

- `calendar/rules/easterSunday.ts`: `computus` positional and required. Missing, `undefined`, `"gregorian"`, `"GREGORY"`, an object:
  `""`. JSDoc: remove `@defaultValue`; first bullet: "Churches use one of two reckonings, so name one: `"gregory"` or
  `"julian"`. The result is an ISO date either way." No church is named as the owner of either.
- `internal/easter.ts` (`easterEpochDay`), `internal/holidayRules.ts` `parseEasterRelative`, `types/holiday-rule.ts`: the new values;
  a rule without `computus` is invalid (`[]`, `null`, `false`).
- Callers and docs: `calendar/rules/{holidayDates,buildBusinessCalendar}.ts`, `calendar/validate/isValidHolidayRule.ts`, their tests,
  `internal/{easter,holidayRules}.test.ts`, `bench/holidayRules.bench.ts`, `test/computedCalendar/julianRows.ts`,
  `skills/gmt-arithmetic/SKILL.md`, both READMEs if a sample uses it, the changeset. Find every one:
  `grep -rn "easterSunday\|easterRelative\|computus" packages/gmt .changeset README.md`.

| Call | Result |
| --- | --- |
| `easterSunday(2024, "gregory")`, `(2024, "julian")` | `2024-03-31`, `2024-05-05` |
| `easterSunday(2025, …)` either | `2025-04-20` |
| `easterSunday(2024)` as never | `""` |

## B-F4: negative days

- `parseFixed`: `day` is a non-zero integer with `|day| ≤` the month's longest length (29 for February).
- `parseCalendarFixed`: the same against `longestDayOfMonthCode(calendar, monthCode)`.
- Resolve at the year: `day < 0` gives `daysInMonth + 1 + day`; below 1 is a date the year lacks, skipped. For `calendarFixed`,
  `daysInMonth` is that year's month, so read it from the calendar, never from the longest length.
- `isValidHolidayRule` follows, since it calls the same parser.
- Docs of `day` in both kinds: "or counted from the end: `-1` is the last day. RFC 5545 §3.3.10 counts `BYMONTHDAY` the same way."
  Add an `@example` for the day before Chinese New Year.

| Rule | ISO year | Dates |
| --- | --- | --- |
| `fixed` 2 / `-1` | 2024, 2025 | `2024-02-29`, `2025-02-28` |
| `fixed` 2 / `-29` | 2024, 2025 | `2024-02-01`, none |
| `chinese` `M12` `-1` | 2024, 2025, 2026 | `2024-02-09` (30 days), `2025-01-28` (29), `2026-02-16` (29) |
| `chinese` `M12` `30` | 2025 | none |
| `persian` `M12` `-1` | 2025 | `2025-03-20` |
| `hebrew` `M02` `-1` | any | equals the day before `M03` day 1, tested over 20 years |
| `fixed` with day `0`, `-30` in February, `1.5` | | invalid |

The Chinese dates are the days before the published New Years `2024-02-10`, `2025-01-29`, `2026-02-17` in
the Hong Kong Observatory's [conversion tables](https://www.hko.gov.hk/en/gts/time/conversion.htm), which the lunisolar tests already use.

An observance policy works on the resolved date, as before.

## C-F9 (library part)

`types/holiday-rule.ts`, the `calendarFixed` line "1 Shawwal in `islamic-umalqura`": say "the civil calendar of Saudi Arabia". Add one
sentence: "Where the month starts on a sighting, list the announced dates with the `"dates"` kind." The same in the skill page if it
has that example.

## Cost

No new loop. `daysInMonth` is one read per year and rule. The existing bench rows cover it; do not add one.

## Gates for this slice

Its own tests, type tests that `easterSunday(2024)` and a rule without `computus` do not compile, lint and typecheck. The Dox callers
break on the types until its slice 3 lands; do not patch them here.
