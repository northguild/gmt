import { epochDayOf } from "../epochDay";
import type { IsoDate } from "./fields";
import type { TithiMonthTable } from "./tithiMonthTable";

/** `YYYY-MM-DD` or `±YYYYYY-MM-DD` as an `IsoDate`. */
export function isoOfString(text: string): IsoDate {
  const match = /^([+-]?\d+)-(\d{2})-(\d{2})$/.exec(text);
  if (match === null) {
    throw new Error(`not an ISO date: ${text}`);
  }
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  };
}

/** An `IsoDate` as `YYYY-MM-DD`, with a signed six-digit year outside 0000-9999. */
export function stringOfIso({ year, month, day }: IsoDate): string {
  const pad = (n: number, width: number) => String(n).padStart(width, "0");
  const yearText =
    year >= 0 && year <= 9999
      ? pad(year, 4)
      : `${year < 0 ? "-" : "+"}${pad(Math.abs(year), 6)}`;
  return `${yearText}-${pad(month, 2)}-${pad(day, 2)}`;
}

/** `YYYY-MM-DD` as days from 1970-01-01. */
export function epochDayOfString(text: string): number {
  const { year, month, day } = isoOfString(text);
  return epochDayOf(year, month, day);
}

/**
 * One month as `decodeTithiMonths` reads it: four base-36 digits, the skipped tithis and then the
 * repeated ones, as two base-31 places each.
 */
export function encodedTithiMonth(
  skipped: number[] = [],
  repeated: number[] = [],
): string {
  const [s1 = 0, s2 = 0] = skipped;
  const [r1 = 0, r2 = 0] = repeated;
  return (((s1 * 31 + s2) * 31 + r1) * 31 + r2).toString(36).padStart(4, "0");
}

/** The month of `table` that starts on `firstDay`, or undefined when no month does. */
export function tithiMonthStartingOn(table: TithiMonthTable, firstDay: string) {
  const epochDay = epochDayOfString(firstDay);
  const i = table.monthStarts.indexOf(epochDay);
  if (i < 0 || i >= table.monthNumbers.length) return undefined;
  const places = (all: Uint8Array) =>
    Array.from(all.subarray(2 * i, 2 * i + 2)).filter((tithi) => tithi > 0);
  // A leap month's table number is that of the common month after it.
  const leap = table.leapMonths[i] === 1;
  const number = table.monthNumbers[i] - (leap ? 1 : 0);
  return {
    year: table.years[i],
    code: `M${String(number).padStart(2, "0")}${leap ? "L" : ""}`,
    days: table.monthStarts[i + 1] - epochDay,
    skipped: places(table.skippedTithis),
    repeated: places(table.repeatedTithis),
  };
}

/** The first 16 hexadecimal digits of the SHA-256 of `text`. */
export async function sha256Start(text: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  )
    .join("")
    .slice(0, 16);
}
