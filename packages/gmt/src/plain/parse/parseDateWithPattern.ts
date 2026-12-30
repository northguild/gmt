// fallow-ignore-file code-duplication -- sibling of parseDateTimeWithPattern; each keeps its own guard, options check and try/catch, by design
import { Temporal } from "../../internal/temporal";
import {
  DATE_PATTERN_FIELDS,
  isOptionsArgument,
  parseValueWithPattern,
} from "../../internal";
import type { TwoDigitYearOptions } from "../../types/two-digit-year";

/**
 * Parse a date string against a caller-supplied token pattern (e.g.
 * `"dd/MM/yyyy"`, `"dd-MMM-yyyy"`) and return it as an ISO `PlainDate`
 * string.
 *
 * - **Decoding, not display.** This is for consuming a *known, fixed*
 *   producer format — a CSV column, a legacy API field, a partially-typed
 *   form value — not for generating locale-correct output. For display,
 *   use `formatDate`/`formatDateToParts`, which order fields per locale
 *   instead of hard-coding a field order (a token *formatter*, the
 *   inverse of this function, is deliberately out of scope for GMT).
 * - **The calendar is the locale's.** A `-u-ca-` keyword names the calendar the text is written
 *   in: `"20/03/2567"` in `th-TH-u-ca-buddhist` reads as `"2024-03-20"`. The result is always ISO
 *   8601. Without the keyword, a locale whose own calendar is Gregorian is read as Gregorian, and
 *   any other (`th-TH` Buddhist, `fa-IR` Persian) returns `""`, since the text could be in either.
 *   The engine decides what a locale's own calendar is: `ar-SA` is Islamic in Safari and Gregorian
 *   in Node, Chrome and Firefox, so name the calendar for a result that is the same in every engine.
 *   An omitted `locale` is `"en"`, Gregorian. An unsupported calendar id (`islamic`) returns `""`.
 * - In a calendar with dates of its own, `yyyy` reads 1 to 4 digits (`令和6年`, and the host's
 *   `元` for year 1), `M`, `MM`, `L` and `LL` read 1 to 13, and month and era names are that
 *   calendar's. With `GG` or `GGGG` the year is the era year; without it, the calendar's own year. A `yy`
 *   window counts in that calendar's years.
 * - With an era token, a `"rolling"` window starts no lower than year 1, and a `yy` year below 1 returns
 *   `""`. Neither Gregorian era has a year 0, so `0000 BC` returns `""`.
 * - `japanese` needs a `GG` or `GGGG` token, since the year its dates print is the era year.
 * - Some hosts print no era, so a date before a calendar's first year reads as a later one. Format
 *   with `era` and use a `GG` or `GGGG` token.
 * - A narrow era such as "EB" in `fr-u-ca-buddhist` is not read by `GG`; quote it in the pattern.
 * - Some hosts write a `chinese` or `dangi` year in a numeric date as its place in the 60-year
 *   cycle (`fr`, `th`). There a written year of 1 to 60 returns `""`.
 * - A month number is read only where the host writes that calendar's months as numbers. Hebrew
 *   months are never read by number: use `MMMM` or `MMM`.
 * - Where the host's long date has no year number (`de` and `pt` with `chinese` or `dangi`), no
 *   numeric year is read and the result is `""`.
 * - Composed (NFC) and decomposed (NFD) text are read the same, in `value` and in `pattern`.
 * - A locale name is read as the locale writes it, or in upper or lower case by the locale's own
 *   casing rules or Unicode's default rules (`"EKİM"` or `"ekim"` in `tr`). Letter case is then ignored.
 *   Names also read as the locale's own capitals write them, which in Greek drop the tonos (`ΜΑΪΟΣ`).
 * - `pattern` accepts only date-shaped tokens. A pattern containing a
 *   time-only token (`H h m s S a`) is malformed for this function and
 *   returns `""` — use `parseDateTimeWithPattern` for combined input.
 * - Digits are ASCII 0–9 or the locale's own digits, one system per string (`"۱۵ مارس ۲۰۲۴"` in
 *   `fa-IR-u-ca-gregory`); a mixed string, or another locale's digits, returns `""`.
 *   A digit system whose digits take two UTF-16 units (such as `adlm`) is read as ASCII only.
 *
 * ### Token table
 * | Token | Field | Width | Range | Notes |
 * |---|---|---|---|---|
 * | `yyyy` | year | 4 digits | 0000–9999 | |
 * | `yy` | year | 2 digits | 00–99 | Needs `options.yearWindow`; returns `""` without it |
 * | `MM` | month | 2 digits | 01–12 | |
 * | `M` | month | 1-2 digits | 1–12 | |
 * | `MMMM` | month name (long) | locale | — | Reads the format-context name ("марта"), the stand-alone name ("март") or the name written beside a year (`fa` "ژانویهٔ"); UTS #35 Part 4, Parsing Dates and Times |
 * | `MMM` | month name (short) | locale | — | Reads the same three forms, as `MMMM` ("März" and "Mär" in `de`) |
 * | `LL` | month | 2 digits | 01–12 | Stand-alone context; read as `MM` |
 * | `L` | month | 1-2 digits | 1–12 | Stand-alone context; read as `M` |
 * | `LLLL` | month name (long) | locale | — | Same names as `MMMM` |
 * | `LLL` | month name (short) | locale | — | Same names as `MMM` |
 * | `dd` | day | 2 digits | 01–31 | |
 * | `d` | day | 1-2 digits | 1–31 | |
 * | `EEEE` | weekday name (long) | locale | — | Reads the name a date writes (`fi` "tiistaina") and the stand-alone name ("tiistai"); consumed, NOT cross-validated against the date (see below) |
 * | `EEE` | weekday name (short) | locale | — | Same two forms, abbreviated (`de` "Di." and "Di") |
 * | `GGGG` | era name (long) | locale | — | BCE label ⇒ final year = 1 − parsed year |
 * | `GG` | era name (short) | locale | — | same resolution |
 *
 * - Literal text follows the Unicode UTS #35 date format pattern rules.
 *   Text in `'single quotes'` is a literal, letters included. Two
 *   adjacent quotes `''` are one literal `'`, inside or outside quoted
 *   text: `"yyyy''MM"` reads `"2024'03"`, and `"'o''clock'"` reads
 *   `"o'clock"`. A quote that never closes makes the pattern malformed
 *   (`""`). Any other character that is not a letter (`/ - , space`,
 *   digits and so on) is a literal with no quoting.
 * - `MMMM`/`MMM`/`LLLL`/`LLL`/`EEEE`/`EEE`/`GGGG`/`GG` are locale-aware. If `locale`
 *   is omitted (or an empty list) and the pattern uses any of them, GMT
 *   reads English names in `"en"`, the language with no region, rather
 *   than returning `""`. CLDR gives `"en"` the same names as `"en-US"`.
 *   Pass `locale` for any other language.
 * - `EEEE`/`EEE` are matched against the locale's weekday names but the
 *   result is **not** cross-checked against the constructed date — e.g.
 *   `"Monday, 2024-03-15"` parses successfully against
 *   `"EEEE, yyyy-MM-dd"` even though 2024-03-15 is actually a Friday.
 *   This is a deliberate scope limit (no second weekday-index-to-ISO-
 *   dayOfWeek mapping layer).
 * - Adjacent variable-width numeric tokens with no literal separator
 *   (e.g. `"dMyyyy"`) are inherently ambiguous: each becomes a greedy
 *   `\d{1,2}`/etc. in sequence, so the split between fields depends on
 *   regex backtracking, not on any documented rule. Prefer zero-padded
 *   tokens (`MM`, `dd`) or an explicit separator for reliable parsing.
 * - A shape-valid match does not by itself prove a real date: extracted
 *   fields are always handed to `Temporal.PlainDate.from(fields, {
 *   overflow: "reject" })`, so `"31/02/2024"` against `"dd/MM/yyyy"`
 *   still returns `""` — the regex only proves the shape, Temporal
 *   proves the date is real.
 * - A `yy` token needs the caller's hundred-year window,
 *   `options.yearWindow`: no standard says which century a two-digit
 *   year belongs to, and a cut-off built into a library is right today
 *   and wrong later. Without a valid window a `yy` pattern returns `""`.
 *   A pattern with no `yy` never reads the option, so a `"rolling"`
 *   window reads no clock for it. A two-digit year is a legacy form; a
 *   four-digit year is the one to ask a data source for.
 *
 * @param value The string to decode (e.g. "15/03/2024")
 * @param pattern The token pattern describing `value`'s shape (e.g. "dd/MM/yyyy")
 * @param locale Optional BCP 47 locale tag, or a preference list of tags, for name-based tokens (default "en")
 * @param options The hundred-year window a `yy` token resolves in
 * @returns ISO `PlainDate` string, or "" on no match, malformed pattern, or invalid input
 *
 * @example parseDateWithPattern("15/03/2024", "dd/MM/yyyy") // "2024-03-15"
 * @example parseDateWithPattern("15-Mar-2024", "dd-MMM-yyyy") // "2024-03-15"
 * @example parseDateWithPattern("15 Mar '24", "d MMM ''yy", undefined, { yearWindow: 2000 }) // "2024-03-15" ('' is one literal quote)
 * @example parseDateWithPattern("15.03.24", "dd.MM.yy", undefined, { yearWindow: 1950 }) // "2024-03-15" (1950–2049 window)
 * @example parseDateWithPattern("15.03.99", "dd.MM.yy", undefined, { yearWindow: 1950 }) // "1999-03-15"
 * @example parseDateWithPattern("15.03.24", "dd.MM.yy", undefined, { yearWindow: "rolling" }) // "2024-03-15" (while the current UTC year is 1975–2074)
 * @example parseDateWithPattern("15.03.24", "dd.MM.yy") // "" (yy with no window)
 * @example parseDateWithPattern("03/15/2024", "MM/dd/yyyy", undefined, { yearWindow: 2000 }) // "2024-03-15" (US order; yyyy ignores the window)
 * @example parseDateWithPattern("31/02/2024", "dd/MM/yyyy") // "" (shape-valid, not a real date)
 * @example parseDateWithPattern("14:30", "HH:mm") // "" (time token in a date-only pattern)
 * @example parseDateWithPattern("19 mai 2024", "d MMMM yyyy", ["fr-FR", "en-US"]) // "2024-05-19"
 * @example parseDateWithPattern("20/03/2567", "dd/MM/yyyy", "th-TH-u-ca-buddhist") // "2024-03-20"
 * @example parseDateWithPattern("20/03/2567", "dd/MM/yyyy", "th-TH") // "" (Buddhist by default: name the calendar)
 * @example parseDateWithPattern("15 Adar II 5784", "d MMMM yyyy", "en-u-ca-hebrew") // "2024-03-25"
 * @example parseDateWithPattern("令和6年4月1日", "GGGGyyyy年M月d日", "ja-JP-u-ca-japanese") // "2024-04-01"
 */
export function parseDateWithPattern(
  value: string,
  pattern: string,
  locale?: string | string[],
  options?: TwoDigitYearOptions,
): string {
  try {
    if (typeof value !== "string") return "";
    if (typeof pattern !== "string") return "";
    if (!isOptionsArgument(options)) return "";

    const fields = parseValueWithPattern(
      value,
      pattern,
      locale,
      DATE_PATTERN_FIELDS,
      options,
    );
    if (fields === null) return "";

    try {
      // The regex only proved `value` has the right *shape* for `pattern`
      // (e.g. "02/31/2024" matches "MM/dd/yyyy") — Temporal is what proves
      // the date is real: `overflow: "reject"` throws instead of silently
      // clamping Feb 31 to Feb 29, which is what the default "constrain"
      // would do.
      if (fields.day === undefined) return "";
      return Temporal.PlainDate.from(
        { year: fields.year, month: fields.month, day: fields.day },
        { overflow: "reject" },
      ).toString();
    } catch {
      return "";
    }
  } catch {
    // Never throws (Core Rule 3): a hostile
    // argument is invalid input, not an exception.
    return "";
  }
}
