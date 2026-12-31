import { digitRuns, digitSetOf, type DigitRun } from "./weekYearText";

/*
 * A year written over the engine's text. `az` writes words of its own before every "arab" number,
 * the year included, so a year's length is not the length of its text, and a year put where the
 * engine's digits stand must not repeat the words.
 */

/** The years of a locale and numbering system. */
export interface YearNumerals {
  /** A year as ECMA-402 FormatNumeric writes it, signed; `2-digit` keeps the last two digits. */
  readonly write: (year: number, twoDigit: boolean) => string;
  /** Whether a year part holds two digits or fewer. */
  readonly isTwoDigit: (year: string) => boolean;
  /**
   * The text with `year`, as `write` gives it, in place of a digit run and of the words before
   * the run; the sign of a negative year stands before the words.
   */
  readonly over: (text: string, run: DigitRun, year: string) => string;
}

/**
 * How a year is measured, written and put into the engine's text.
 *
 * @param locale the formatter's resolved locale
 * @param numberingSystem its resolved numbering system
 * @returns the year's writer
 *
 * @example yearNumerals("en", "latn").write(-5, true) // "-05"
 * @example yearNumerals("az", "arab").isTwoDigit(new Intl.NumberFormat("az", { numberingSystem: "arab" }).format(85)) // true
 */
export function yearNumerals(
  locale: string,
  numberingSystem: string,
): YearNumerals {
  const base = { numberingSystem, useGrouping: false } as const;
  const full = new Intl.NumberFormat(locale, base);
  const two = new Intl.NumberFormat(locale, {
    ...base,
    minimumIntegerDigits: 2,
  });
  const set = digitSetOf(numberingSystem);
  const one = full.format(1);
  const words = one.slice(0, digitRuns(one, set)[0]?.start ?? 0);
  // The sign alone, without the words.
  const minus = full.format(-1).replace(one, "");
  return {
    write: (year, twoDigit) =>
      (year < 0 ? minus : "") +
      (twoDigit
        ? two.format(Math.abs(year) % 100)
        : full.format(Math.abs(year))),
    isTwoDigit: (year) =>
      [...(digitRuns(year, set)[0]?.text ?? "")].length <= 2,
    over: (text, run, year) => {
      const from =
        words !== "" && text.slice(0, run.start).endsWith(words)
          ? run.start - words.length
          : run.start;
      return text.slice(0, from) + year + text.slice(run.end);
    },
  };
}
