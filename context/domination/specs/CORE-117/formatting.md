# Slice 4 — Formatted text that agrees with the fields; delete D33

Index: [index.md](index.md). Engine: [engine.md](engine.md). Rows: `src/test/lunisolarRows.ts`.

## What "the same answer everywhere" means for Intl text

The host's `Intl.DateTimeFormat` places `chinese` and `dangi` dates with ICU4C, on every engine,
including those with native Temporal, whose fields come from ICU4X. GMT cannot change which date
the host places. It can choose which instant it asks the host to print. So:

- **The fields printed are GMT's.** `year`/`relatedYear`/`yearName`, `month` (with its leap
  marker) and `day` always name the date `lunisolarFieldsOf` gives.
- **The words are the host's.** Every name and pattern comes from the host's own CLDR data. GMT
  stores no month names, year names or patterns ([runtime-workarounds step 4](../../../coding-standards/runtime-workarounds.md)).
  Two hosts with different CLDR versions may spell a month differently. Both name the same month.
- **The weekday, time of day and zone name come from the real instant.**
- **Inside the exception.** Twin formatting is part of the `chinese`/`dangi` exception in
  runtime-workarounds step 4: it uses host names only, read by formatting matching host dates,
  and never CLDR data of GMT's own. The `lunisolarText.ts` header cites that step.

## The host's reading: `hostLunisolarFields(iso, calendar)`

This goes in the new `internal/lunisolarText.ts`. Build one raw host reader per calendar,
`new Intl.DateTimeFormat("en-u-ca-<calendar>-nu-latn", { timeZone: "UTC", year: "numeric", month:
"numeric", day: "numeric" })`, held in the module, then `formatToParts` at the ISO date's noon UTC.
Not `cachedFormatter`: its repairs could change the parts being read, and `formatterCache.ts`
imports this module, so the reverse import would be a cycle.

- `relatedYear` (or `year`) is the year.
- `month` is `N` or `Nbis`, which gives `M0N` or `M0NL`. The marker is CLDR `en`'s numeric leap
  `monthPatterns` (`{0}bis`), the read `temporal-polyfill` makes.
- `day` is the day.

It returns `null` when the parts do not parse. Memoize by ISO date.

## The wrapper: `repairLunisolarDates(formatter, options, sibling)`

It goes in `construct` (`internal/formatterCache.ts`), outermost, around
`repairIslamicEpochEra(repairCopticEra(repairYearPrinting(…)))`. It only applies when
`resolvedOptions().calendar` is `chinese` or `dangi` and the formatter prints a date field
(today's `printsDateField` test, moved into this module). `sibling()` is
`cachedFormatter("DateTimeFormat", built, { ...builtOptions, timeZone: "UTC" })`. It is built
through the same `construct`, so D28 and D29 repair it too.

It wraps `format`, `formatToParts`, `formatRange` and `formatRangeToParts`. Each call:

1. **Local date.** Read the real instant's local ISO date in the formatter's resolved `timeZone`
   (`Temporal.Instant` → `toZonedDateTimeISO`, which reads no calendar). Then F =
   `lunisolarFieldsOf(local, calendar)`.
2. **Fast path.** If `hostLunisolarFields(local)` equals F's `year`, `monthCode` and `day` for
   every date in the call, return the host's own text unchanged. This is the common case.
3. **Whole twin.** Find T, an ISO date whose host reading equals F. Start by searching ±60 days
   around `local`, then go to the same `monthCode` in years nearest `F.year`. Memoize by
   `calendar|year|monthCode|day`. Format with `sibling()` at T plus the real wall time, as UTC.
   Then replace each `weekday` part and each `timeZoneName` part with the real formatter's part of
   the same type. For a range, take the replacement by `source` (`startRange` from the start
   date, `endRange` from the end date, `shared` from the start date).
4. **Ranges with whole twins at both ends.** Call `sibling().formatRangeToParts(T1, T2)` and
   replace parts as in step 3. The host chooses its range pattern from the twins, and the twins
   differ exactly where GMT's fields differ. So the pattern is the one ECMA-402
   `PartitionDateTimeRangePattern` picks for GMT's dates.
5. **No whole twin.** This happens when the host's year lacks that leap month, or the host's month
   is shorter. Build the text from three twins:
   - **Year twin:** a host date with year `F.year`. Its formatting is the base text.
   - **Month twin:** a host date with `F.monthCode` in any year. Memoize per calendar and code.
   - **Day twin:** a host date with day `F.day`.

   Take each `month` part's text from the month twin, and each `day` part's text from the day
   twin. Replace `weekday` and `timeZoneName` as in step 3. A range with such an end is two
   single texts joined by the locale's `[[Default]]` fallback, using the existing D29
   `rangeFromSingles` / `joinFallback`.
6. **No month twin.** If the host never produces that month code, throw `RangeError`. The public
   function returns its sentinel. The test below proves this never happens for any code that
   occurs from 1900 to 2102.

The leap marker sits inside the `month` part in every locale. UTS #35 Part 4, Month Patterns,
applies the leap pattern to the month field. ICU reports the whole field as `month`. Probe:
`ja` gives `閏二月`, `vi` gives `2 Nhuận`, `ko` gives `윤2월`, `en` gives `Second Monthbis`.
Step 5 relies on this, and the CLDR sweep test below pins it.

## Delete D33, in full

As written in `temporalCompat/README.md`, Removal steps 33:

- `internal/lunisolarRefusal.ts`;
- `isLunisolarTextCompatNeeded` in `capabilities.ts`;
- the D33 repros in `repros.ts`;
- `refuseDates` and its `!dates` cache-key suffix in `formatterCache.ts`, plus every caller that
  passes `false`;
- `test/lunisolarGuarded.ts`;
- `test/lunisolarRefused.test.ts`, once slice 2 has moved its sentinel rows;
- the D33 entry in `scripts/lib/workarounds.mjs`;
- the D33 rows in the README and in the canary snapshot (`pnpm compat:snapshot`).

Move `printsDateField.ts` into `lunisolarText.ts` if nothing else imports it.

Then update the chinese and dangi notes that mention D33 or "not supported" in
`yearPrinting.ts`, `weekYearRange.ts`, `weekYearGuard.ts`, `rangeDetector.ts` and the README rows
for D23, D24, D28 and D29. D28, D29, D23 and D24 still apply to the host's text, so keep them.

**JSDoc** for the 15 format functions: replace the bullet "A `chinese` or `dangi` date follows
the observatory … sentinel" with: "A `chinese` or `dangi` date prints GMT's fields (Intl
era/monthCode §1.1 Table 1), in the runtime's own words: each date part's text is the runtime's
name for that field." Put the clause in `## Design notes`.

## Tests: `internal/lunisolarText.test.ts`, plus each format function's own file

- **Host reader.** Every row in `lunisolarRows.ts` gives the "Host ICU4C reads" column on Node.
  In the native-suite browser legs, the test asserts that the reader parses, not the values.
- **Fields agree.** For each differing row and the control row, in `chinese` and `dangi`,
  `formatDateToParts(row, "en-u-ca-<cal>-nu-latn", { year: "numeric", month: "numeric", day: "numeric" })`
  reads back as F through the same parse as the host reader.
- **The 17-locale matrix** (`MustTestLocales` from `test/localeMatrix.ts`), each with the
  `-u-ca-chinese` and `-u-ca-dangi` extensions. The option sets are `dateStyle` `full`/`long`/`short`,
  `{ month: "long", day: "numeric" }`, `{ year: "numeric" }`, and date with time and
  `timeZoneName: "short"` in `Asia/Shanghai` and `Asia/Seoul`. For each differing row, the output
  equals the sibling's text for a whole twin that the test finds independently, with `weekday`
  and `timeZoneName` swapped in. It is never equal to the host's text for the real date.
  Literal expected strings are given for `en`, `zh`, `ko` and `ja` on the Node ICU, for 1917-03-23
  `chinese` and 2017-02-26 `dangi`.
- **Ranges.** A range whose ends straddle a disagreeing New Year:
  - the host's range text for the twin pair, when both twins exist;
  - the fallback join, when one does not;
  - a range within one day, which shares the date.
- **Step 5 forced.** 1917-03-23 `chinese` (the host's 1917 has no `M02L`) takes the three-twin
  path and prints the leap month's name.
- **Month twins exist.** Every month code that `lunisolarFieldsOf` produces from 1900 to 2102, in
  each calendar, has a host month twin on Node. The native-suite legs run the same test.
- **Leap marker in the month part.** Across every locale in the CLDR sweep's `cldr-dates-full`
  list, with `dateStyle: "long"`, a host leap month's marker appears only in a `month` part.
  This is a test, not a new gate.
- **Time-only and weekday-only formats** of a differing date: the host's text, untouched.
- **Bench** (`bench/formatDate.bench.ts`): `chinese` agreeing (fast path), and differing cold
  and warm. Warm costs at most one memoized lookup more than the fast path.

## Done when

Every format function prints GMT's fields for every row on Node and in each native-suite leg.
Nothing named D33 is left (`grep -rn "D33" packages scripts context` finds only history in
`CHANGELOG.md`). `pnpm compat` and `pnpm compat:snapshot --check` pass.
