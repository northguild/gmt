# Slice 5 — `bo-CN` in the locale matrix

Issue #617 asks for it. It is independent of the calendars: `bo-CN` prints Gregorian dates in
Tibetan. No library code should change. If a locale test shows a defect in the library, fix it here.

## Changes

1. `packages/gmt/src/test/localeMatrix.ts`: `boCN: "bo-CN"` in `MustTestLocales`;
   `Asia/Shanghai` in `MustTestLocaleTimezones`; rows in `localeZonedDateTimeInputByLocale` and
   `localeZonedRangeInputByLocale` (`+08:00`), same instants as the others.
2. A `bo-CN` row or block in every suite that names each locale. List them with
   `grep -rln "MustTestLocales.myMM" packages/gmt/src` (about 60 files); the Burmese commit
   `01e68738` shows the edit in each.
3. `context/testing-standards/references/locale-tests.md`: add `bo-CN` to the list, to the count
   ("Each of these eight" becomes nine) and one line on what it covers: Tibetan script, with
   month names that carry the genitive `པའི་` inside a date. Confirm that line from measured output.
4. `apps/dox/src/lib/locale-families.ts`: `"bo-CN": { family: "Tibetan", name: "Tibetan" }`.
   `apps/dox/scripts/render-charts.ts`: a `Tibetan` entry in `localeFamilyStyle`.
   `apps/dox/src/styles/gmt-charts.css`: `--gmt-family-tibetan`, in every place that defines
   `--gmt-family-burmese`, with a colour not already used and enough contrast in both themes.
5. Regenerate `apps/dox/src/data/gmt-stats.json` with `scripts/stats.mjs`; do not edit by hand.
6. `scripts/lib/native-suite-tags.mjs`: extend `chromium-reduced-locale-data` only if Chromium's
   `Intl.DateTimeFormat.supportedLocalesOf(["bo-CN"])` is `[]`. Then add `bo-CN` to the first group
   and `bo` to the language group, the name to `reason`, and the measured evidence to the comment.

## Expected values

Measure them; never write them from memory. The runner checks every engine:

1. Node (the version `package.json` pins in `devEngines`) gives the golden value.
2. Compare Chromium, Firefox and WebKit through the native suite.
3. Two real CLDR versions that differ: `oneOfIcu`, with both confirmed.
4. An engine without the locale: the tag in step 6, not a second golden value.

Measured in planning on Node 26.12.1, `dateStyle: "full"`, `timeStyle: "short"`,
2024-02-03 14:30 in Shanghai: `2024 ཟླ་བ་གཉིས་པའི་ཚེས་3, གཟའ་སྤེན་པ་ 14:30`. First weekday 1, weekend 6 and 7.
Browsers were not measured.

## Watch for

- Tibetan text ends words with `་` (U+0F0B). Copy output byte for byte; do not trim it.
- Parsing by month name: months 10, 11 and 12 share the start `ཟླ་བ་བཅུ་` (long, Node 26.12.1). Check that
  each parses back to itself. A failure is a library defect to fix.
- Short month names use Tibetan digits (`ཟླ་༡༠`), while narrow names and dates use ASCII digits.
- Day-period words for the `getLocaleMeridiems` and 12-hour rows come from measurement.

## Done when

`locale-families.test.ts` passes, and no suite that lists `my-MM` lacks `bo-CN`:

```sh
grep -rl "MustTestLocales.myMM" packages/gmt/src | xargs grep -L "MustTestLocales.boCN"
```

prints nothing.
