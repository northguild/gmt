import { Temporal } from "../../internal/temporal";
import {
  isOptionsArgument,
  parseValueWithPattern,
  YEAR_MONTH_PATTERN_FIELDS,
} from "../../internal";
import { yearMonthString } from "../../internal/yearMonth";
import type { TwoDigitYearOptions } from "../../types/two-digit-year";

/**
 * Parse a year-month string against a caller-supplied token pattern (e.g. `"MM/yyyy"`,
 * `"MMMM yyyy"`) and return it as an ISO year-month string, `YYYY-MM`.
 *
 * - **Decoding, not display.** This reads a *known, fixed* producer format. A pattern with a day,
 *   weekday or time token returns `""` — use `parseDateWithPattern` for a full date.
 * - Composed (NFC) and decomposed (NFD) text are read the same, in `value` and in `pattern`.
 * - A locale name is read as the locale writes it, or in upper or lower case by the locale's own
 *   casing rules or Unicode's default rules (`"EKİM"` or `"ekim"` in `tr`). Letter case is then ignored.
 *   Names also read as the locale's own capitals write them, which in Greek drop the tonos (`ΜΑΪΟΣ`).
 * - The pattern needs both a year and a month, otherwise `""`.
 * - Digits are ASCII 0–9 or the locale's own digits, one system per string (`"مارس ۲۰۲۴"` in `fa-IR-u-ca-gregory`); a mixed string returns `""`.
 *   A digit system whose digits take two UTF-16 units (such as `adlm`) is read as ASCII only.
 *
 * ### Token table
 * | Token | Field | Width | Range | Notes |
 * |---|---|---|---|---|
 * | `yyyy` | year | 4 digits | 0000–9999 | |
 * | `yy` | year | 2 digits | — | Read through `options.yearWindow`; with no window the result is `""` |
 * | `MM` | month | 2 digits | 01–12 | |
 * | `M` | month | 1-2 digits | 1–12 | |
 * | `MMMM` | month name (long) | locale | — | Reads the format-context name ("октября"), the stand-alone name ("октябрь") or the name written beside a year (`fa` "ژانویهٔ"); UTS #35 Part 4, Parsing Dates and Times |
 * | `MMM` | month name (short) | locale | — | Reads the same three forms, as `MMMM` |
 * | `LL` | month | 2 digits | 01–12 | Stand-alone context; read as `MM` |
 * | `L` | month | 1-2 digits | 1–12 | Stand-alone context; read as `M` |
 * | `LLLL` | month name (long) | locale | — | Same names as `MMMM` |
 * | `LLL` | month name (short) | locale | — | Same names as `MMM` |
 * | `GG` / `GGGG` | era | locale | — | Qualifies the year: 1 BC is year 0000 |
 *
 * - Literal text follows UTS #35: text in `'single quotes'` is a literal, `''` is one literal
 *   quote, and a quote that never closes makes the pattern malformed (`""`).
 * - Month names match case-insensitively.
 * - **The calendar is the locale's.** A `-u-ca-` keyword names the calendar the text is written
 *   in: `"03/2567"` in `th-TH-u-ca-buddhist` reads as `"2024-03"`. The result is always ISO
 *   8601. Without the keyword, a locale whose own calendar is Gregorian is read as Gregorian, and
 *   any other (`th-TH` Buddhist, `fa-IR` Persian) returns `""`, since the text could be in either.
 *   The engine decides what a locale's own calendar is: `ar-SA` is Islamic in Safari and Gregorian
 *   in Node, Chrome and Firefox, so name the calendar for a result that is the same in every engine.
 *   An omitted `locale` is `"en"`, Gregorian. An unsupported calendar id (`islamic`) returns `""`.
 * - In a calendar with dates of its own, `yyyy` reads 1 to 4 digits, and `GG`/`GGGG` qualify it
 *   as an era year. `japanese` needs one.
 * - With an era token, a `"rolling"` window starts no lower than year 1, and a `yy` year below 1 returns
 *   `""`. Neither Gregorian era has a year 0, so `0000 BC` returns `""`.
 * - Some hosts print no era, so a date before a calendar's first year reads as a later one. Format
 *   with `era` and use a `GG` or `GGGG` token.
 * - A narrow era such as "EB" in `fr-u-ca-buddhist` is not read by `GG`; quote it in the pattern.
 * - A named calendar is read only when its months are ISO months (`buddhist`, `roc`,
 *   `japanese`). Any other returns `""`, since an ISO `YYYY-MM` cannot hold its month.
 * - `formatYearMonth` and `formatMonthDay` write Gregorian months for every locale, so read their
 *   output with `-u-ca-gregory` for a locale whose own calendar is another.
 * - Name tokens are locale-aware. If `locale` is omitted (or an empty list) and the pattern uses
 *   one, GMT reads English names in `"en"`. An ill-formed tag returns `""`.
 *
 * @param value The string to decode (e.g. "10/2026")
 * @param pattern The token pattern describing `value`'s shape (e.g. "MM/yyyy")
 * @param locale Optional BCP 47 locale tag, or a preference list of tags, for name-based tokens (default "en")
 * @param options The hundred-year window a `yy` token resolves in
 * @returns the `YYYY-MM` string, or "" on no match, malformed pattern, or invalid input
 *
 * @example parseYearMonthWithPattern("10/2026", "MM/yyyy") // "2026-10"
 * @example parseYearMonthWithPattern("octobre 2026", "MMMM yyyy", "fr") // "2026-10"
 * @example parseYearMonthWithPattern("10/26", "MM/yy", undefined, { yearWindow: 1950 }) // "2026-10"
 * @example parseYearMonthWithPattern("13/2026", "MM/yyyy") // ""
 * @example parseYearMonthWithPattern("มีนาคม 2567", "MMMM yyyy", "th-TH-u-ca-buddhist") // "2024-03"
 * @example parseYearMonthWithPattern("10/1403", "MM/yyyy", "fa-IR-u-ca-persian") // "" (a Persian month spans two ISO months)
 * @example parseYearMonthWithPattern("1 octobre 2026", "d MMMM yyyy", "fr-FR") // "" (day token)
 */
export function parseYearMonthWithPattern(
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
      YEAR_MONTH_PATTERN_FIELDS,
      options,
    );
    if (fields === null) return "";
    if (fields.year === undefined || fields.month === undefined) return "";

    // The regex proves the shape only; `overflow: "reject"` refuses month 13.
    return yearMonthString(
      Temporal.PlainYearMonth.from(
        { year: fields.year, month: fields.month },
        { overflow: "reject" },
      ),
    );
  } catch {
    return "";
  }
}
