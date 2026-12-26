/**
 * The month names of a calendar whose functions return codes alone, and the ways a tool writes
 * them. Every such list of names in the site is read through this.
 */

/** One calendar's month names, `M01` to `M12`, and a leap month `MnnL` where it has one. */
export interface MonthNames {
  readonly months: readonly {
    readonly code: string;
    readonly name: string;
  }[];
  /** `Poush`; an `MnnL` code is named by the calendar's rule for a leap month. */
  nameOf(code: string): string;
  /** `M09 Poush`. */
  textOf(code: string): string;
  /** `Poush, 30-day month`. */
  lineOf(code: string, daysInMonth: number): string;
  /** Every `textOf` the calendar can write, so a slot reserves the longest. */
  readonly samples: readonly string[];
}

/** `leapName` names a leap month from the month whose number it shares, where there is one. */
export function monthNames(
  names: readonly string[],
  leapName?: (name: string) => string,
): MonthNames {
  const months = names.map((name, i) => ({
    code: `M${String(i + 1).padStart(2, "0")}`,
    name,
  }));
  const nameOf = (code: string): string => {
    const leap = code.endsWith("L");
    const month = leap ? code.slice(0, -1) : code;
    const { name } = months.find((m) => m.code === month)!;
    return leap && leapName ? leapName(name) : name;
  };
  const textOf = (code: string): string => `${code} ${nameOf(code)}`;
  const codes = months.map((m) => m.code);
  if (leapName) codes.push(...months.map((m) => `${m.code}L`));
  return {
    months,
    nameOf,
    textOf,
    lineOf: (code, daysInMonth) => `${nameOf(code)}, ${daysInMonth}-day month`,
    samples: codes.map(textOf),
  };
}
