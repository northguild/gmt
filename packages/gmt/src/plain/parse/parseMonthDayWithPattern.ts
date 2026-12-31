import { Temporal } from "../../internal/temporal";
import {
  MONTH_DAY_PATTERN_FIELDS,
  parseValueWithPattern,
} from "../../internal";
import { monthDayString } from "../../internal/monthDay";

/**
 * Parse a month-day string against a caller-supplied token pattern (e.g. `"MM-dd"`,
 * `"d MMMM"`) and return it as an ISO month-day string, `--MM-DD`.
 *
 * - **Decoding, not display.** This reads a *known, fixed* producer format. A pattern with a year,
 *   weekday, era or time token returns `""` — use `parseDateWithPattern` for a full date.
 * - Composed (NFC) and decomposed (NFD) text are read the same, in `value` and in `pattern`.
 * - A locale name is read as the locale writes it, or in upper or lower case by the locale's own
 *   casing rules or Unicode's default rules (`"EKİM"` or `"ekim"` in `tr`). Letter case is then ignored.
 *   Names also read as the locale's own capitals write them, which in Greek drop the tonos (`ΜΑΪΟΣ`).
 * - `--02-29` is valid: the month-day has no year, so 29 February exists. `--02-30` and
 *   `--04-31` do not, and return `""`.
 * - Digits are ASCII 0–9 or the locale's own digits, one system per string (`"۱۵ مارس"` in `fa-IR-u-ca-gregory`); a mixed string returns `""`.
 *   A digit system whose digits take two UTF-16 units (such as `adlm`) is read as ASCII only.
 *
 * ### Token table
 * | Token | Field | Width | Range | Notes |
 * |---|---|---|---|---|
 * | `MM` | month | 2 digits | 01–12 | |
 * | `M` | month | 1-2 digits | 1–12 | |
 * | `MMMM` | month name (long) | locale | — | Reads the format-context name ("марта"), the stand-alone name ("март") or the name written beside a year (`fa` "ژانویهٔ"); UTS #35 Part 4, Parsing Dates and Times |
 * | `MMM` | month name (short) | locale | — | Reads the same three forms, as `MMMM` |
 * | `LL` | month | 2 digits | 01–12 | Stand-alone context; read as `MM` |
 * | `L` | month | 1-2 digits | 1–12 | Stand-alone context; read as `M` |
 * | `LLLL` | month name (long) | locale | — | Same names as `MMMM` |
 * | `LLL` | month name (short) | locale | — | Same names as `MMM` |
 * | `dd` | day | 2 digits | 01–31 | |
 * | `d` | day | 1-2 digits | 1–31 | |
 *
 * - Literal text follows the Unicode UTS #35 date format pattern rules: text in `'single quotes'`
 *   is a literal, `''` is one literal quote, and a quote that never closes makes the pattern
 *   malformed (`""`).
 * - Adjacent variable-width numeric tokens with no literal separator (e.g. `"Md"`) are ambiguous:
 *   `parseMonthDayWithPattern("111", "Md")` gives `"--01-11"`, a split picked by regex
 *   backtracking, not by any rule. Prefer zero-padded tokens (`MM`, `dd`) or a separator.
 * - Any character other than A–Z and a–z is a literal (UTS #35), which is what makes
 *   `"d בMMMM"` and `"M月d日"` work.
 * - Month names match case-insensitively (UTS #35 Part 4, Parsing: "case variants should be
 *   accepted"): `"december 25"` against `"MMMM d"` gives `"--12-25"`.
 * - **The calendar is the locale's.** A `-u-ca-` keyword names the calendar the text is written
 *   in: `"15 มีนาคม"` in `th-TH-u-ca-buddhist` reads as `"--03-15"`. The result is always ISO
 *   8601. Without the keyword, a locale whose own calendar is Gregorian is read as Gregorian, and
 *   any other (`th-TH` Buddhist, `fa-IR` Persian) returns `""`, since the text could be in either.
 *   The engine decides what a locale's own calendar is: `ar-SA` is Islamic in Safari and Gregorian
 *   in Node, Chrome and Firefox, so name the calendar for a result that is the same in every engine.
 *   An omitted `locale` is `"en"`, Gregorian. An unsupported calendar id (`islamic`) returns `""`.
 * - A named calendar is read only when its months are ISO months (`buddhist`, `roc`,
 *   `japanese`). Any other returns `""`, since an ISO `--MM-DD` cannot hold its month.
 * - `formatYearMonth` and `formatMonthDay` write Gregorian months for every locale, so read their
 *   output with `-u-ca-gregory` for a locale whose own calendar is another.
 * - A `-u-nu-` extension changes the names of a locale that writes its months with digits, as
 *   that locale prints them: in `"ja-JP-u-nu-hanidec"`, `"一二月25日"` against `"MMMMd日"` gives
 *   `"--12-25"` and `"12月25日"` gives `""`.
 * - The pattern needs both a month and a day, otherwise `""`.
 * - Name tokens are locale-aware. If `locale` is omitted (or an empty list) and the pattern uses
 *   one, GMT reads English names in `"en"`. An ill-formed tag returns `""`.
 *
 * @param value The string to decode (e.g. "25 December")
 * @param pattern The token pattern describing `value`'s shape (e.g. "d MMMM")
 * @param locale Optional BCP 47 locale tag, or a preference list of tags, for name-based tokens (default "en")
 * @returns the `--MM-DD` string, or "" on no match, malformed pattern, or invalid input
 *
 * @example parseMonthDayWithPattern("12-25", "MM-dd") // "--12-25"
 * @example parseMonthDayWithPattern("December 25", "MMMM d") // "--12-25"
 * @example parseMonthDayWithPattern("25 décembre", "d MMMM", ["fr-FR", "en-US"]) // "--12-25"
 * @example parseMonthDayWithPattern("2/29", "M/d") // "--02-29"
 * @example parseMonthDayWithPattern("2/30", "M/d") // ""
 * @example parseMonthDayWithPattern("15 มีนาคม", "d MMMM", "th-TH-u-ca-buddhist") // "--03-15"
 * @example parseMonthDayWithPattern("September 1", "MMMM d", "en-u-ca-islamic") // "" (unsupported calendar id)
 * @example parseMonthDayWithPattern("25 décembre 2024", "d MMMM yyyy", "fr-FR") // "" (year token)
 */
export function parseMonthDayWithPattern(
  value: string,
  pattern: string,
  locale?: string | string[],
): string {
  try {
    if (typeof value !== "string") return "";
    if (typeof pattern !== "string") return "";

    const fields = parseValueWithPattern(
      value,
      pattern,
      locale,
      MONTH_DAY_PATTERN_FIELDS,
    );
    if (fields === null) return "";
    if (fields.month === undefined || fields.day === undefined) return "";

    // The regex proves the shape only; `overflow: "reject"` makes 30 February throw.
    return monthDayString(
      Temporal.PlainMonthDay.from(
        { month: fields.month, day: fields.day },
        { overflow: "reject" },
      ),
    );
  } catch {
    return "";
  }
}
