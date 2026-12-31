/**
 * The names of a calendar whose functions return codes alone, month names first, and the ways a
 * tool writes them. Every such list of names in the site is read through this.
 */

/** A code the library returns, a month code or a number, and the name the site gives it. */
interface NamedCode<C extends string | number> {
  readonly code: C;
  readonly name: string;
}

export interface NamedCodes<C extends string | number> {
  /** In the order given. */
  readonly entries: readonly NamedCode<C>[];
  /** `Dungulan`. */
  nameOf(code: C): string;
  /** `11 Dungulan`. */
  textOf(code: C): string;
  /** Every `textOf` of the list, so a slot reserves the longest. */
  readonly samples: readonly string[];
}

export function namedCodes<C extends string | number>(
  entries: readonly NamedCode<C>[],
): NamedCodes<C> {
  const nameOf = (code: C): string =>
    entries.find((e) => e.code === code)!.name;
  const textOf = (code: C): string => `${code} ${nameOf(code)}`;
  return {
    entries,
    nameOf,
    textOf,
    samples: entries.map((e) => textOf(e.code)),
  };
}

/** Names that count from 1, in order. */
export const fromOne = (...names: string[]): NamedCodes<number> =>
  namedCodes(names.map((name, i) => ({ code: i + 1, name })));

/**
 * One calendar's month names, `M01` to `M12`, and a leap month `MnnL` where it has one. `MnnL` is
 * the leap month after `Mnn`, and `M00L` opens a year.
 */
export interface MonthNames {
  readonly months: readonly {
    readonly code: string;
    readonly name: string;
  }[];
  /** `Poush`; an `MnnL` code is named after the month that follows it, by the calendar's rule. */
  nameOf(code: string): string;
  /** `M09 Poush`. */
  textOf(code: string): string;
  /** `Poush, 30-day month`. */
  lineOf(code: string, daysInMonth: number): string;
  /** Every `textOf` the calendar can write, so a slot reserves the longest. */
  readonly samples: readonly string[];
}

/**
 * `leapName` names a leap month from the month it is printed under, where the calendar has leap
 * months. An almanac prints a leap month under the name of the month after it, not of the number
 * in its code.
 */
export function monthNames(
  names: readonly string[],
  leapName?: (name: string) => string,
): MonthNames {
  const months = names.map((name, i) => ({
    code: `M${String(i + 1).padStart(2, "0")}`,
    name,
  }));
  const named = namedCodes(months);
  const nameOf = (code: string): string => {
    if (!code.endsWith("L")) return named.nameOf(code);
    const after = months[Number(code.slice(1, -1)) % months.length]!.name;
    return leapName ? leapName(after) : after;
  };
  const textOf = (code: string): string => `${code} ${nameOf(code)}`;
  const codes = months.map((m) => m.code);
  if (leapName) codes.push("M00L", ...months.map((m) => `${m.code}L`));
  return {
    months,
    nameOf,
    textOf,
    lineOf: (code, daysInMonth) => `${nameOf(code)}, ${daysInMonth}-day month`,
    samples: codes.map(textOf),
  };
}

/** The Gregorian months as a column heading writes them, for markup drawn before the library loads. */
export const GREGORIAN_SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;
