---
story: CORE-136
issue: 674
status: approved
dox: context/dox/specs/core-136/index.md
---

# CORE-136: calendar audit before 1.27.0

## Scope

Fix every open finding of the [pre-audit](../../research/CORE-136.md) in `packages/gmt` (source, JSDoc, tests, changesets, Intent skills), then audit again until nothing is found.
The site is planned in the [Dox spec](../../../dox/specs/core-136/index.md). Breaking changes are allowed: no shim, no deprecation. Nothing is deferred. No new calendar and no new function: one new
type (`EasterComputus`) and two rule kinds. [Runtime workarounds](../../../coding-standards/runtime-workarounds.md) stay frozen.

## Slices, in build order

| # | Slice | Delivers | After | Same files as (never in parallel) |
| --- | --- | --- | --- | --- |
| 1 | [Month codes](./01-month-codes.md) | One leap code; Baháʼí `M19`, `M20` | none | 2, 3, 9 |
| 2 | [Hindu reckoning](./02-hindu-reckoning.md) | Correct sums in `vikram-purnimanta` | 1 | 1, 3, 9 |
| 3 | [Result fields](./03-result-fields.md) | The same nine fields on every result with a year | 1, 2 | 1, 2, 9 |
| 4 | [Easter and fixed rules](./04-easter-and-fixed-rules.md) | `computus` named by the caller; days from the month's end | none | 5, 8 |
| 5 | [Computed holiday rules](./05-computed-holiday-rules.md) | Holiday rules for all computed calendars | 4 | 4, 8, 9 |
| 6 | [Calendar names](./06-calendar-names.md) | Month and era names in the named calendar | none | 7 |
| 7 | [Pattern parsers](./07-pattern-parsers.md) | A year is never read in the wrong calendar | 6 | 6, 8 |
| 8 | [Docs, Temporal calendars](./08-docs-temporal.md) | Ranges, complete lists, neutral examples | 5, 7 | 4, 5, 7, 9 |
| 9 | [Docs, computed calendars](./09-docs-computed.md) | Sources, versions, wording | 1, 2, 3, 5, 8 | 1, 2, 3, 5, 8 |
| 10 | [Audit loop](./10-audit-loop.md) | A clean independent audit, then close-out | 1 to 9 and the Dox slices | all |

Three tracks can run side by side: 1-2-3, 4-5 and 6-7. `skills/gmt-arithmetic/references/computed-calendars.md` is touched by 1 to 5 and 9: outside its own
track, a slice notes its skill lines and slice 9 writes them. Per slice: own tests, `oxfmt --check`, lint and typecheck only. No build before slice 10.

## Signatures

```ts
addDateInHinduLunisolarCalendar(value, units, reckoning, options?): string          // subtract the same
diffDateAsDurationInHinduLunisolarCalendar(date1, date2, unit, reckoning): string
type EasterComputus = "gregory" | "julian";
easterSunday(year: number, computus: EasterComputus): string                        // both required
// HolidayRule kinds
{ kind: "easterRelative"; offsetDays: number; computus: EasterComputus }
{ kind: "fixed"; month: number; day: number; observed? }                            // day -31 to -1 or 1 to 31
{ kind: "calendarFixed"; calendar; monthCode; day: number; observed? }              // day may be negative
{ kind: "computedFixed"; convertDate: (value: string) => { year: number } | null; buildDate: (year: number) => string; observed? }
{ kind: "computedCycle"; nextDate: (onOrAfter: string) => string; observed? }
// removed: "julianFixed", "revisedJulianFixed"
getLocaleMonthNames(locale, style?): string[]   // unchanged signature; `-u-ca-` is now read
getLocaleEraNames(locale, style?): string[]     // the same
parse{Date,DateTime,YearMonth,MonthDay}WithPattern   // unchanged signatures; behaviour in slice 7
```

Invalid input: `""` for strings, `null` for `buildBusinessCalendar` and convert functions, `[]` for lists, `false` for `isValid…`.

## Files (`packages/gmt/`)

| File | Slice |
| --- | --- |
| `src/internal/computedCalendar/{monthCode,kalacakra,tithiMonths,hinduLunisolar,nepalSambat,bahai}.ts` | 1, 2, 3 |
| `src/calendrical/**`, `src/types/*-calendar-date.ts` | 1, 2, 3, 9 |
| `src/internal/{easter,holidayRules}.ts`, `src/calendar/rules/*`, `src/calendar/validate/isValidHolidayRule.ts`, `src/types/holiday-rule.ts` | 4, 5, 8 |
| `src/internal/{localeNames,localeMonthNames}.ts`, new `calendarNames.ts`, `src/plain/locale/getLocale{Month,Era}Names.ts` | 6 |
| `src/internal/patternToken.ts`, new `patternCalendar.ts`, `src/plain/parse/parse*WithPattern.ts` | 7 |
| `src/plain/format/formatDate*.ts`, `src/plain/convert/convertDateToCalendar.ts`, `src/types/calendar-system.ts`, `package.json` | 8 |
| `src/test/localeMatrix.ts`, `skills/**`, `/.changeset/*` | each slice, 9 last |

## Authority

Each slice has the detailed table; these are the rules that decide results.

| Rule | Source |
| --- | --- |
| `MnnL` follows `Mnn`; no `L` on a month of every year; core fields | [Intl Era and Month Code §4.1.14](https://tc39.es/proposal-intl-era-monthcode/#sup-temporal-calendar-date-records) |
| A leap month the year lacks becomes the following month | the same, [§4.1.6](https://tc39.es/proposal-intl-era-monthcode/#ConstrainMonthCode); applied to four more calendars as a GMT rule |
| Baháʼí `M19`, `M20` | owner's decision under §4.1.14 |
| Months and halves of `vikram-purnimanta` | Calendar Reform Committee 1955, *Rashtriya Panchang*; counting year is a GMT rule (slice 2) |
| Negative day; missing day skipped | [RFC 5545 §3.3.10](https://www.rfc-editor.org/rfc/rfc5545#section-3.3.10), [RFC 7529 §4.1](https://www.rfc-editor.org/rfc/rfc7529#section-4.1) |
| `gregory` | [UTS #35, calendar identifiers](https://unicode.org/reports/tr35/#UnicodeCalendarIdentifier) |
| Rules made of functions; an unseen date is a refusal | GMT rule: no standard covers it, and a missing holiday must not read as an open day |
| `-u-ca-` names the calendar | [ECMA-402 CreateDateTimeFormat](https://tc39.es/ecma402/#sec-createdatetimeformat) |
| Unnamed, default not Gregorian: `""` | owner's decision; the default is host data ([proposal §2.1](https://tc39.es/proposal-intl-era-monthcode/#sec-internal-slots)) |
| No default version or authority | [design rules](../../../coding-standards/design-rules.md) |

## Finding to slice

| Finding | Slice | Finding | Slice | Finding | Slice |
| --- | --- | --- | --- | --- | --- |
| A1, A2 | 1 | B-F3 | 5 | C-F4 to C-F8 | 9 |
| A3 | 9 | B-F4 | 4 | C-F10 to C-F14 | 9 |
| A4 | 9, text only | B-F5, B-F11 | 7 | C-F15 | 8 |
| A5 | 2 | B-F6, B-F9, B-F10 | 8 | C-F16, C-F18 | 9 |
| A6 | 3 | B-F8 | 6 | C-F17, C-F19 | Dox 4 |
| A7 | 5 | C-F1, C-F3 | 9 | T1 to T17 | Dox |
| A9 to A11 | 9 | C-F2, C-F9 | 4 | | |
| B-F1, B-F2 | 4 | | | | |

No change needed:

- **A4**, the dates: 93 of 96 printed month starts agree, and the 1947 edition of *Rashtriya Panchang* has GMT's date. Only the text changes.
- **A8, B-F7**, names: a Temporal calendar is an id passed to one function, a computed calendar is its own import, and each variant name is its field's term (settled, research "Decisions").
- **Cycles without a year** (Pawukon, weton, Tzolkʼin, Haabʼ, Long Count): by design; the docs say so (slice 3).
- **C-F17** (talk slide), **C-F19** (chat starters): site text only; `packages/gmt` has neither.
- **Upstream:** nothing to file; 129,405 dates in 15 calendars matched native Temporal.

## What the Dox spec needs

| Its need | Slice | Its need | Slice |
| --- | --- | --- | --- |
| 1 signatures | 2, 4, 5 | 4 references and ranges in JSDoc | 8, 9 |
| 2 codes and core fields | 1, 3 | 5 `description` | 8 |
| 3 parsers and JSDoc | 7 | 6 skill page | 9 |

What these changes mean for the site's links, callers and printed calls is in [Dox slice 3](../../../dox/specs/core-136/s3-follow-library.md).
