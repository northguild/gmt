# Testing Standards: Locale Tests

## Locale Matrix Coverage

Any function that accepts a `locale` argument must test every locale in `MustTestLocales` using named constants from `MustTestLocales`:

`en-US`, `en-GB`, `de-DE`, `fr-FR`, `es-ES`, `it-IT`, `pt-PT`, `sv-SE`, `is-IS`, `zh-CN`, `zh-TW`, `ja-JP`, `ko-KR`, `ar-SA`, `he-IL`, `ru-RU`, `tr-TR`, `fa-IR`, `th-TH`, `ar-EG`, `fi-FI`, `pt-BR`, `hy-AM`, `vi-VN`, `my-MM`, `lo-LA`, `km-KH`, `bo-CN`, `bo-IN`, `bn-BD`, `ms-MY`, `id-ID`, `hi-IN`, `ne-NP`, `gu-IN`, `pa-IN`, `jv-ID`

Each of these twenty covers a case the rest of the matrix misses:

- `fa-IR`: Persian calendar and `arabext` digits (۰–۹).
- `th-TH`: Buddhist calendar.
- `ar-EG`: Saturday week start with a Friday–Saturday weekend.
- `fi-FI`: `.` time separator.
- `pt-BR`: Brazilian Portuguese, beside `pt-PT`.
- `hy-AM`: Armenian script, a genitive month name inside a full date, and the `թ.` year marker.
- `vi-VN`: the time comes before the date in a full date-time.
- `my-MM`: Myanmar script and `mymr` digits (၀–၉).
- `lo-LA`: Lao script.
- `km-KH`: Khmer script, with day periods in Latin letters.
- `bo-CN`: Tibetan script, a genitive particle after the month name inside a date, and in V8 (Node, Chromium) no `Intl.ListFormat` data, so a list is joined in the host's default locale; WebKit's JavaScriptCore has the data and joins it as "1, 2, 3".
- `bo-IN`: the text of `bo-CN` with India's week (Sunday start, Sunday-only weekend) and a 12-hour clock.
- `bn-BD`: Bengali script and digits (০–৯), with AM and PM in Latin letters.
- `ms-MY`: a 12-hour clock with the day periods `PG` and `PTG`.
- `id-ID`: `.` between hours, minutes and seconds as `fi-FI` does, with a comma before `dan`, and a Sunday week start.
- `hi-IN`: Devanagari script, Latin digits, Sunday-only weekend.
- `ne-NP`: Devanagari digits (०–९), +05:45.
- `gu-IN`: Gujarati script, Latin digits, Sunday-only weekend, a space between date and time.
- `pa-IN`: Gurmukhi script with Latin digits, AM and PM in Latin letters, a Sunday-only weekend, and letters with a nukta (ਫ਼) that Unicode writes as two code points.
  `pa-Arab-PK` (Shahmukhi script) is not in the matrix because engines have only part of its data. In
  Node 26, Chromium 153 and WebKit 26.6 its dates and digits are there, but `tomorrow`, duration
  units and narrow weekdays come out in English. The three also differ: Node writes a list as
  `a, b, c` and Chromium as `a, b, and c`, and Chromium has no name for the region `PK`.
  A few tests name it beside `pa-IN` for what the engines do have: week data, month, weekday and era
  names, day periods and `dateStyle` dates.
- `jv-ID`: day periods that are words (Isuk, Wengi), a word (ing) between a long date and the time, and no Chromium locale data.

Reference constants by name (e.g. `MustTestLocales.enUS`) — do not iterate a generic array that hides locale names. Explicit rows make coverage visible and auditable.

## ICU/CLDR Wording Variance Across Node Versions

CLDR data embedded in Node's ICU build changes between major ICU versions, and the ICU version changes within a Node line too. A handful of locale/option combinations render different wording on ICU 77 (CLDR 47) vs. ICU 78 (CLDR 48) — e.g. pt-PT's day period ("da tarde" → "p.m."), Turkish/Korean long time zone names, Hebrew/Swedish relative-time phrasing. Every Node LTS ships complete locale data; the _wording_ CLDR chose for a given locale/option simply changed between versions. No Node in `engines` ships ICU 77 any more, so a new variant needs a browser or a future ICU behind it.

Use `oneOfIcu`/`expectOneOfIcu` (from `src/test/icuVariants.ts`) for any golden verified (against the runtimes that ship each ICU) to differ solely by CLDR wording:

```ts
import { expectOneOfIcu, oneOfIcu } from "../../test";

it("formats valid time for pt-PT with 12-hour day period as one of the known ICU variants", () => {
  expectOneOfIcu(
    formatZonedDateTime(value, MustTestLocales.ptPT, options),
    oneOfIcu("03/02/2024, 02:30:45 da tarde", "03/02/2024, 02:30:45 p.m."),
  );
});
```

Only add a variant that has been independently confirmed to come from a real ICU version — this mechanism is for masking known wording revisions, not for tolerating an unexplained mismatch.

## Day-Period Word Variance (ko-KR / ja-JP / zh-CN / zh-TW)

Some CI runners' ICU/CLDR data render the 12-hour day-period marker for Korean, Japanese, and Chinese locales as ASCII `"AM"`/`"PM"` instead of the native-script word (오전/오후, 午前/午後, 上午/下午), even when the same Node version renders the native word locally. This has been observed to vary by host/runner, not just by Node version — it is not reliably reproducible locally, so do not "fix" a failure like this by editing the golden string alone; it will likely still fail on whichever environment renders the other way.

**Do not** work around this by normalizing day-period words inside library source (e.g. `src/internal/normalizeDateTime.ts`) — that function's output feeds real `formatDateTime`/`formatTime`/etc. return values, so canonicalizing there would silently change production behavior for every caller (e.g. `formatTime(..., "ko-KR", ...)` would start returning `"PM"` instead of `"오후"`). This is a test-comparison concern only.

Instead, use `expectDateTimeEqual` (in place of `expect(...).toBe(...)`/`.toEqual(...)`) or `expectOneOfDateTimeIcu` (in place of `expectOneOfIcu`, when a golden also needs `oneOfIcu`'s wording-variant tolerance) from `src/test/icuVariants.ts` for any golden containing a ko-KR/ja-JP/zh-CN/zh-TW day-period word:

```ts
import { expectDateTimeEqual, MustTestLocales } from "../../test";

it.each`
  value         | options                  | expected
  ${"14:30:45"} | ${{ timeStyle: "full" }} | ${"오후 2:30:45"}
`(
  "formats valid time $value for ko-KR with options $options to $expected",
  ({ value, options, expected }) => {
    expectDateTimeEqual(
      formatTime(value, MustTestLocales.koKR, options),
      expected,
    );
  },
);
```

Both helpers canonicalize known day-period variants on both sides before comparing, so the assertion still fails on a genuinely different result — only the AM/PM-vs-native-script divergence is tolerated.
