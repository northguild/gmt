/** A month code split into its number and leap marker. */
export interface MonthCodeParts {
  number: number;
  isLeap: boolean;
}

/**
 * The grammar of a month code alone: Intl era/monthCode `ParseMonthCode` restricted to month
 * numbers 1-99 (Temporal's grammar also admits `M00L`, which no GMT calendar has): `M`, two ASCII
 * digits `01`-`99`, then an optional `L`. Anything else, a non-string included, is `null`. Each calendar
 * then checks its own month range.
 */
export function readMonthCode(code: unknown): MonthCodeParts | null {
  if (typeof code !== "string") {
    return null;
  }
  const match = /^M(\d{2})(L)?$/.exec(code);
  if (match === null) {
    return null;
  }
  const number = Number(match[1]);
  if (number < 1) {
    return null;
  }
  return { number, isLeap: match[2] === "L" };
}

/**
 * Sort key of a month code: a leap month sorts after the common month of its number and before
 * the next number.
 *
 * @throws RangeError for text that is not a month code
 */
export function monthCodeKey(code: string): number {
  const parts = readMonthCode(code);
  if (parts === null) {
    throw new RangeError("invalid month code");
  }
  return parts.number * 2 + (parts.isLeap ? 1 : 0);
}

/**
 * Sort key of a month code in a calendar whose leap month comes first: `MnnL` sorts after the month
 * before and just before `Mnn`.
 *
 * @throws RangeError for text that is not a month code
 */
export function leapFirstMonthCodeKey(monthCode: string): number {
  const parts = readMonthCode(monthCode);
  if (parts === null) {
    throw new RangeError("invalid month code");
  }

  return 2 * parts.number - (parts.isLeap ? 1 : 0);
}
