/** `balanceMonth` for a calendar whose years all have `monthsInYear` months. */
export function balanceFixedMonth(
  monthsInYear: number,
  year: number,
  month: number,
): { year: number; month: number } {
  const t = monthsInYear * year + (month - 1);
  const y = Math.floor(t / monthsInYear);

  return { year: y, month: t - monthsInYear * y + 1 };
}

/** `monthsBetween` for a calendar whose years all have `monthsInYear` months. */
export function fixedMonthsBetween(
  monthsInYear: number,
  year0: number,
  month0: number,
  year1: number,
  month1: number,
): number {
  return monthsInYear * (year1 - year0) + (month1 - month0);
}
