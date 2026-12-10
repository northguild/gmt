/**
 * The GMT twin's per-calendar helpers, apart from `temporal-compat.mjs` (which runs a command on
 * import) so a test can load them.
 */

/**
 * Temporal calendar id in the scan → GMT's public CalendarSystem name. Since 1.16.0 GMT's ids are
 * Temporal's canonical ids, so this is the identity; it stays as the list of calendars the scan
 * covers: every non-ISO calendar GMT supports. `iso8601` is not scanned: it has no era and no
 * annotation, so its era fields are empty and its era build is `"ERR"`, compared as `""`.
 */
const GMT_CALENDAR = {
  buddhist: "buddhist",
  hebrew: "hebrew",
  "islamic-civil": "islamic-civil",
  "islamic-tbla": "islamic-tbla",
  "islamic-umalqura": "islamic-umalqura",
  persian: "persian",
  indian: "indian",
  coptic: "coptic",
  ethiopic: "ethiopic",
  ethioaa: "ethioaa",
  japanese: "japanese",
  roc: "roc",
  gregory: "gregory",
  chinese: "chinese",
  dangi: "dangi",
};

/**
 * GMT's calendar string for an ISO date (coding-standards "Calendar-annotated strings are
 * RFC 9557"): exactly native `Temporal.PlainDate.from(iso).withCalendar(calendar).toString()`.
 */
export function annotatedDate(iso, calendar) {
  return calendar === "iso8601"
    ? iso
    : `${iso}[u-ca=${GMT_CALENDAR[calendar]}]`;
}

/**
 * The per-calendar comparison helpers the three scans share.
 *
 * `expectDate`/`expectValue` turn Chromium's `"ERR"` sentinel into the empty string GMT returns
 * for input it refuses, so "both refused" compares equal instead of looking like a mismatch.
 */
export function twinHelpers(calendar, dateString, gmt, compare) {
  const gmtCalendar = GMT_CALENDAR[calendar];
  if (!gmtCalendar)
    throw new Error(`scan calendar ${calendar} has no GMT name`);

  const expectDate = (nativeIso) =>
    nativeIso === "ERR" ? "" : (dateString(nativeIso, calendar) ?? "");
  const expectValue = (value) => (value === "ERR" ? "" : value);

  /**
   * GMT's read of an ISO date into `calendar`, against the native read (`"ERR"` when it failed),
   * then the five field readers and the two builders on the same date.
   */
  const compareRead = (at, iso, native) => {
    compare(
      {
        ...at,
        op: "read",
        input: iso,
        native,
        expected: annotatedDate(iso, calendar),
      },
      () => gmt.convertDateToCalendar(iso, gmtCalendar),
    );
    dateString(iso, calendar); // records the date for the native field reads
    const fields = dateString.fieldsOf(iso, calendar);
    compareFields(at, iso, fields);
    if (fields === "ERR") return;
    const parts = fields.split("|");
    compareBuilds(at, parts, dateString.buildsOf(calendar, parts));
  };

  /** The `fromYear`/`fromEra` builds a date's native fields make, against the native ISO dates. */
  const compareBuilds = (at, fields, native) => {
    const [era, eraYear, year, monthCode, day] = fields;
    const [fromYear, fromEra] = native;
    const expected = (nativeIso) =>
      nativeIso === "ERR" ? "" : annotatedDate(nativeIso, calendar);
    const input = `${calendar} ${fields.join("|")}`;
    compare(
      {
        ...at,
        op: "buildFromYear",
        input,
        native: fromYear,
        expected: expected(fromYear),
      },
      () =>
        gmt.buildCalendarDateFromYear(
          Number(year),
          monthCode,
          Number(day),
          gmtCalendar,
        ),
    );
    if (era === "") return;
    compare(
      {
        ...at,
        op: "buildFromEra",
        input,
        native: fromEra,
        expected: expected(fromEra),
      },
      () =>
        gmt.buildCalendarDateFromEra(
          era,
          Number(eraYear),
          monthCode,
          Number(day),
          gmtCalendar,
        ),
    );
  };

  /**
   * The five readers on an ISO date's annotated string, against the native `era|eraYear|year|
   * monthCode|day` (`"ERR"` when native cannot read it, and every reader then gives `""`).
   */
  const compareFields = (at, iso, native) => {
    const date = annotatedDate(iso, calendar);
    const parts = native === "ERR" ? null : native.split("|");
    const readers = [
      ["readEra", "parseEraFromCalendarDate"],
      ["readEraYear", "parseEraYearFromCalendarDate"],
      ["readYear", "parseYearFromCalendarDate"],
      ["readMonthCode", "parseMonthCodeFromCalendarDate"],
      ["readDay", "parseDayFromCalendarDate"],
    ];
    readers.forEach(([op, name], index) => {
      const value = parts === null ? "ERR" : parts[index];
      compare(
        { ...at, op, input: date, native: value, expected: parts ? value : "" },
        () => gmt[name](date),
      );
    });
  };

  /** One comparison of a GMT call against the native answer for the same operation. */
  const compareOp = (at, op, input, native, expected, run) =>
    compare({ ...at, op, input, native, expected }, run);

  /** GMT's one-month and one-year additions to `date`, against the native ones. */
  const compareAdds = (at, date, addMonth, addYear) => {
    compareOp(at, "addMonth", date, addMonth, expectDate(addMonth), () =>
      gmt.addDate(date, { months: 1 }),
    );
    compareOp(at, "addYear", date, addYear, expectDate(addYear), () =>
      gmt.addDate(date, { years: 1 }),
    );
  };

  /** A `from → to` difference in `unit`, in whichever direction the scan walks. */
  const compareUntil = (at, op, from, to, native) =>
    compareOp(at, op, `${from} → ${to}`, native, expectValue(native), () =>
      gmt.diffDateAsDuration(
        from,
        to,
        op.endsWith("Months") ? "months" : "years",
      ),
    );

  return {
    expectDate,
    expectValue,
    compareFields,
    compareBuilds,
    compareRead,
    compareOp,
    compareAdds,
    compareUntil,
  };
}

/**
 * Builds `dateString` over native reads (`year|month|day|era|eraYear` per `iso|calendar`): the
 * RFC 9557 string for the date, or null when Chromium cannot read it in that calendar, so the ops
 * that start from it are skipped. `fieldsOf` and `buildsOf` carry the native field reads
 * (`era|eraYear|year|monthCode|day`) and native builds (`[fromYear, fromEra]`) the same way; either
 * map may be `null` on a recording pass, which then answers with a stand-in.
 */
export function dateStringFromReads(reads, fieldReads = null, builds = null) {
  const dateString = (iso, calendar) => {
    const read = reads.get(`${iso}|${calendar}`);
    if (read === undefined)
      throw new Error(`no native read for ${iso} ${calendar}`);
    if (read === "ERR") return null;
    return annotatedDate(iso, calendar);
  };
  dateString.fieldsOf = (iso, calendar) => {
    if (fieldReads === null) return "ERR";
    const value = fieldReads.get(`${iso}|${calendar}`);
    if (value === undefined)
      throw new Error(`no native field read for ${iso} ${calendar}`);
    return value;
  };
  dateString.buildsOf = (calendar, parts) => {
    if (builds === null) return ["ERR", "ERR"];
    const value = builds.get(`${calendar}|${parts.join("|")}`);
    if (value === undefined)
      throw new Error(`no native build for ${calendar} ${parts.join("|")}`);
    return value;
  };
  return dateString;
}
