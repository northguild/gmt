import type { IsoDate } from "./fields";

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
