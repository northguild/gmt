/*
 * Decodes a packed table of lunar months whose days are tithis: the Hindu lunisolar months of
 * `hinduLunisolarMonths.ts`, and any other table with the same encoding. It holds no data.
 *
 * - `packed` has 4 base-36 digits a month. Their value is ((s1 * 31 + s2) * 31 + r1) * 31 + r2:
 *   s1 < s2 are the tithis no civil day of the month takes (skipped), r1 < r2 the tithis two civil
 *   days take (repeated). An unused place is 0, and a single value sits in the first place. A tithi
 *   is 1 to 30, and the month has 30 - skipped + repeated civil days.
 * - Months are numbered from `firstMonth`; a new year begins after month 12.
 * - `leapDigits` has 1 base-36 digit a year, from `firstYear`: the number of the year's leap
 *   (adhika) month, or 0. The digit is the number of the common month after the leap month, whose
 *   month code is therefore `M(number - 1)L`.
 */

const DIGITS_PER_MONTH = 4;
const PLACE = 31;

/**
 * The months of a decoded table, by month index from 0. A month is leap when `leapMonths` is 1. The
 * skipped and repeated tithis of month `i` are at `2i` and `2i + 1`, with 0 for none.
 */
export interface TithiMonthTable {
  /** Each month's first day, in days from 1970-01-01, then the day after the last month. */
  readonly monthStarts: Int32Array;
  readonly years: Int16Array;
  /** 1 to 12. */
  readonly monthNumbers: Uint8Array;
  readonly leapMonths: Uint8Array;
  readonly skippedTithis: Uint8Array;
  readonly repeatedTithis: Uint8Array;
  /** The index of each year's first month in the table, then the number of months. */
  readonly yearStarts: Int16Array;
}

/**
 * Decodes `packed` and `leapDigits`, whose first month starts on `firstEpochDay` and is month
 * `firstMonth` of year `firstYear`. O(months).
 */
export function decodeTithiMonths(
  packed: string,
  leapDigits: string,
  firstEpochDay: number,
  firstYear: number,
  firstMonth: number,
): TithiMonthTable {
  const count = packed.length / DIGITS_PER_MONTH;
  const monthStarts = new Int32Array(count + 1);
  const years = new Int16Array(count);
  const monthNumbers = new Uint8Array(count);
  const leapMonths = new Uint8Array(count);
  const skippedTithis = new Uint8Array(2 * count);
  const repeatedTithis = new Uint8Array(2 * count);
  const yearStarts = [0];

  let year = firstYear;
  let month = firstMonth;
  let leapDone = false;
  monthStarts[0] = firstEpochDay;

  for (let i = 0; i < count; i++) {
    const value = Number.parseInt(
      packed.slice(i * DIGITS_PER_MONTH, (i + 1) * DIGITS_PER_MONTH),
      36,
    );
    const places = [
      Math.floor(value / PLACE ** 3),
      Math.floor(value / PLACE ** 2) % PLACE,
      Math.floor(value / PLACE) % PLACE,
      value % PLACE,
    ];
    const [s1, s2, r1, r2] = places;
    skippedTithis.set([s1, s2], 2 * i);
    repeatedTithis.set([r1, r2], 2 * i);
    const length =
      30 - Number(s1 > 0) - Number(s2 > 0) + Number(r1 > 0) + Number(r2 > 0);
    monthStarts[i + 1] = monthStarts[i] + length;

    const isLeap: boolean =
      !leapDone && Number.parseInt(leapDigits[year - firstYear], 36) === month;
    years[i] = year;
    monthNumbers[i] = month;
    leapMonths[i] = Number(isLeap);
    // The common month with the digit's number follows its leap month.
    leapDone = isLeap;
    if (isLeap) continue;
    month = (month % 12) + 1;
    if (month === 1 && i + 1 < count) {
      year++;
      yearStarts.push(i + 1);
    }
  }
  if (count > 0) yearStarts.push(count);

  return {
    monthStarts,
    years,
    monthNumbers,
    leapMonths,
    skippedTithis,
    repeatedTithis,
    yearStarts: Int16Array.from(yearStarts),
  };
}
