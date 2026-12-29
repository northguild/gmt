/*
 * D25: the pattern of a japanese formatter's date before 1873. It is formatted through a Gregorian
 * twin, which has to give it the Gregorian era the japanese pattern would print and keep the order
 * of day and month the japanese pattern uses. Where the twin's own patterns cannot, the japanese
 * formatter's pattern takes the twin's year and era. All of it comes from the engine's formatters.
 */

/** Where a pattern puts its era relative to the year, and the literal between them. */
export interface EraSeat {
  readonly after: boolean;
  readonly glue: string;
}

/** The options of the Gregorian twin, and where the era is written into its parts. */
export interface EraLayout {
  readonly options: Intl.DateTimeFormatOptions;
  /** Where the era is written into the twin's parts; `null` when the twin prints what it has to. */
  readonly seat: EraSeat | null;
  /**
   * Set when a date takes the japanese pattern, with the twin's year and era in it: the Gregorian
   * options with an era, for a date whose pattern the japanese formatter does not give.
   */
  readonly dated: Intl.DateTimeFormatOptions | null;
}

/** 2024-07-10: a date after 1873, whose day and month read apart. */
const SAMPLE_MS = 1720569600000;

/**
 * Where a japanese pattern puts its era relative to the year: after it or before it, and the
 * literal between them. `null` when the pattern prints no era. Read from the engine's own parts of
 * a date after 1873 (the era of a date before it is what the twin supplies).
 */
function eraSeatOf(formatter: Intl.DateTimeFormat): EraSeat | null {
  try {
    const parts = formatter.formatToParts(SAMPLE_MS);
    const era = parts.findIndex((part) => part.type === "era");
    const year = parts.findIndex((part) => part.type === "year");
    if (era < 0 || year < 0) {
      return null;
    }
    const between = parts.slice(Math.min(era, year) + 1, Math.max(era, year));
    return {
      after: era > year,
      glue:
        between.length === 1 && between[0]?.type === "literal"
          ? between[0].value
          : "",
    };
  } catch {
    return null;
  }
}

/** The order a formatter prints day and month in (`day month`), or `""` without both. */
function dayMonthOrder(formatter: Intl.DateTimeFormat): string {
  try {
    const order = formatter
      .formatToParts(SAMPLE_MS)
      .filter((part) => part.type === "day" || part.type === "month")
      .map((part) => part.type);
    return order.length === 2 ? order.join(" ") : "";
  } catch {
    return "";
  }
}

/**
 * The layout of the twin. A style pattern cannot be combined with `era`, so its era is written into
 * the parts where the japanese pattern puts it. A field pattern asks the twin for `era: "short"`,
 * unless the Gregorian pattern with an era orders day and month unlike both the japanese pattern
 * and the Gregorian pattern without one (`fi` "3.4.1850 jKr." for the japanese "4.3."): then a
 * date takes the japanese pattern, and a range is the range of a twin without an era, the era
 * written in where the japanese range has it. Where the formatter gives no parts for a
 * date (`my`), that date keeps the Gregorian pattern with an era.
 *
 * @param formatter the japanese formatter
 * @param callerOptions the options it was built with
 * @param twinOf the cached formatter for other options and the same locale
 * @returns the twin's options and the era's seat
 *
 * @example eraLayoutOf(new Intl.DateTimeFormat("en-u-ca-japanese", { dateStyle: "long" }), { dateStyle: "long" }, () => new Intl.DateTimeFormat("en")).seat // { after: true, glue: " " }
 */
export function eraLayoutOf(
  formatter: Intl.DateTimeFormat,
  callerOptions: Intl.DateTimeFormatOptions,
  twinOf: (options: Intl.DateTimeFormatOptions) => Intl.DateTimeFormat,
): EraLayout {
  const gregorian = { ...callerOptions, calendar: "gregory" };
  if (
    callerOptions.dateStyle !== undefined ||
    callerOptions.timeStyle !== undefined
  ) {
    return {
      options: gregorian,
      seat: eraSeatOf(formatter),
      dated: null,
    };
  }
  const { era, ...plain } = gregorian;
  const japanese = dayMonthOrder(formatter);
  if (
    japanese !== "" &&
    dayMonthOrder(twinOf(plain)) === japanese &&
    dayMonthOrder(twinOf({ ...gregorian, era: era ?? "short" })) !== japanese
  ) {
    const seat = eraSeatOf(formatter);
    if (seat !== null) {
      return {
        options: plain,
        seat,
        dated: { ...gregorian, era: era ?? "short" },
      };
    }
  }
  return {
    options:
      era === undefined && eraSeatOf(formatter) !== null
        ? { ...gregorian, era: "short" }
        : gregorian,
    seat: null,
    dated: null,
  };
}

/**
 * The japanese formatter's parts of a date, which hold its month, day and weekday as the Gregorian
 * calendar counts them, with the twin's year and the Gregorian era in them.
 *
 * @param japanese the japanese formatter
 * @param ms the date in epoch milliseconds
 * @param twin the parts of a Gregorian twin
 * @param name the Gregorian era part of the date
 * @returns the parts, or `null` when the pattern's parts, a year or an era are missing
 *
 * @example inJapanesePattern(new Intl.DateTimeFormat("en-u-ca-japanese", { timeZone: "UTC" }), -3786825600000, [{ type: "year", value: "1850" }], { type: "era", value: "AD" }) // the parts of "1/1/1850 AD"
 */
export function inJapanesePattern(
  japanese: Intl.DateTimeFormat,
  ms: number,
  twin: Intl.DateTimeFormatPart[],
  name: Intl.DateTimeFormatPart | undefined,
): Intl.DateTimeFormatPart[] | null {
  const year = twin.find((part) => part.type === "year");
  if (year === undefined || name === undefined) {
    return null;
  }
  let pattern: Intl.DateTimeFormatPart[];
  try {
    pattern = japanese.formatToParts(ms);
  } catch {
    return null;
  }
  if (pattern.length === 0) {
    return null;
  }
  return pattern.map((part) => {
    if (part.type === "year") {
      return year;
    }
    return part.type === "era" ? name : part;
  });
}

/**
 * The twin's parts with the era written at its seat beside the year. Unchanged when the parts
 * already hold an era, or there is no year or no era to write.
 *
 * @param parts the twin's parts
 * @param seat where the japanese pattern puts its era
 * @param name the Gregorian era part of the date
 * @returns the parts with the era
 *
 * @example seatEra([{ type: "year", value: "1850" }], { after: true, glue: " " }, { type: "era", value: "AD" }) // "1850", " ", "AD"
 */
export function seatEra(
  parts: Intl.DateTimeFormatPart[],
  seat: EraSeat,
  name: Intl.DateTimeFormatPart | undefined,
): Intl.DateTimeFormatPart[] {
  const at = parts.findIndex((part) => part.type === "year");
  if (name === undefined || at < 0 || parts.some((p) => p.type === "era")) {
    return parts;
  }
  const glue: Intl.DateTimeFormatPart[] = seat.glue
    ? [{ type: "literal", value: seat.glue }]
    : [];
  return parts.toSpliced(
    seat.after ? at + 1 : at,
    0,
    ...(seat.after ? [...glue, name] : [name, ...glue]),
  );
}
