/**
 * The Temporal scan the native oracle runs (temporalCompat README, "Canary and native oracle"), promoted from the CORE-6 research
 * scratchpad (`q2-xscan-body.js` + `q2-grid-body.js`). `scripts/temporal-compat.mjs oracle` sends
 * each function's source into a Chromium page with native `Temporal` (`Function#toString`), so every
 * function here must be self-contained: no imports, no references outside its own body.
 *
 * Results are strings; a throw is `"ERR"`. Rows are positional, and the column order is the contract
 * the GMT twin (`runTwin` in `temporal-compat.mjs`) reads.
 */

/**
 * Edge scan: for each calendar, the 421 days next to each limit (reads, fields → ISO, add/subtract a
 * month or a year, `until` in months to the limit and in years to 800 days inside it), plus a stride
 * of reads and arithmetic across the whole range. Grid: `until`/`add` at ordinary dates from
 * 2023-06-01, over the day offsets `K` where month-end and leap-month defects show.
 */
export function scanBody(T) {
  const calendars = [
    "buddhist",
    "hebrew",
    "islamic-civil",
    "islamic-tbla",
    "islamic-umalqura",
    "persian",
    "indian",
    "coptic",
    "ethiopic",
    "ethioaa",
    "japanese",
    "roc",
    "gregory",
    "chinese",
    "dangi",
  ];
  const attempt = (f) => {
    try {
      return String(f());
    } catch {
      return "ERR";
    }
  };
  const iso = (d) => d.withCalendar("iso8601").toString();
  const read = (d) =>
    `${d.year}|${d.monthCode}|${d.month}|${d.day}|${d.monthsInYear}|${d.daysInMonth}`;
  const fromFields = (c, d) =>
    T.PlainDate.from(
      { calendar: c, year: d.year, month: d.month, day: d.day },
      { overflow: "reject" },
    )
      .withCalendar("iso8601")
      .toString();

  const MAX = T.PlainDate.from("+275760-09-13");
  const MIN = T.PlainDate.from("-271821-04-19");
  const EDGE_DAYS = 420;
  const FAR_DAYS = 800;
  const STRIDE_START = 1000;
  const STRIDE_STEP = 99991;
  const STRIDE_END = 199999000;
  const STRIDE_UNTIL_DAYS = 400;

  const xscan = { edge: {}, stride: {} };
  for (const c of calendars) {
    const edges = (xscan.edge[c] = {});
    for (const [tag, edge, dir] of [
      ["max", MAX, -1],
      ["min", MIN, 1],
    ]) {
      const rows = (edges[tag] = []);
      const far = edge.add({ days: dir * FAR_DAYS }).withCalendar(c);
      for (let n = 0; n <= EDGE_DAYS; n++) {
        const d0 = edge.add({ days: dir * n });
        if (attempt(() => d0.withCalendar(c)) === "ERR") {
          rows.push(["ERR"]);
          continue;
        }
        const dc = d0.withCalendar(c);
        rows.push([
          attempt(() => read(dc)),
          attempt(() => fromFields(c, dc)),
          attempt(() => iso(dc.add({ months: 1 }))),
          attempt(() => iso(dc.add({ years: 1 }))),
          attempt(() => iso(dc.subtract({ months: 1 }))),
          attempt(() => iso(dc.subtract({ years: 1 }))),
          attempt(() =>
            dir < 0
              ? dc
                  .until(edge.withCalendar(c), { largestUnit: "months" })
                  .toString()
              : edge
                  .withCalendar(c)
                  .until(dc, { largestUnit: "months" })
                  .toString(),
          ),
          attempt(() =>
            dir < 0
              ? far.until(dc, { largestUnit: "years" }).toString()
              : dc.until(far, { largestUnit: "years" }).toString(),
          ),
        ]);
      }
    }
    const strideRows = (xscan.stride[c] = []);
    for (let k = 0; STRIDE_START + k * STRIDE_STEP <= STRIDE_END; k++) {
      const d0 = MIN.add({ days: STRIDE_START + k * STRIDE_STEP });
      if (attempt(() => d0.withCalendar(c)) === "ERR") {
        strideRows.push([d0.toString(), "ERR"]);
        continue;
      }
      const dc = d0.withCalendar(c);
      strideRows.push([
        d0.toString(),
        attempt(() => read(dc)),
        attempt(() => fromFields(c, dc)),
        attempt(() => iso(dc.add({ months: 1 }))),
        attempt(() => iso(dc.add({ years: 1 }))),
        attempt(() =>
          dc
            .until(d0.add({ days: STRIDE_UNTIL_DAYS }).withCalendar(c), {
              largestUnit: "years",
            })
            .toString(),
        ),
      ]);
    }
  }

  const K = [28, 29, 30, 31, 58, 59, 60, 61, 354, 355, 365, 366, 383, 384, 385];
  const GRID_BASE = "2023-06-01";
  const GRID_DAYS = 400;
  const base = T.PlainDate.from(GRID_BASE);
  const grid = {};
  for (const c of calendars) {
    const rows = (grid[c] = []);
    for (let i = 0; i <= GRID_DAYS; i++) {
      const a = base.add({ days: i }).withCalendar(c);
      const row = [a.toString()];
      for (const k of K) {
        const b = base.add({ days: i + k }).withCalendar(c);
        row.push(
          attempt(() => a.until(b, { largestUnit: "months" })),
          attempt(() => a.until(b, { largestUnit: "years" })),
          attempt(() => b.until(a, { largestUnit: "years" })),
        );
      }
      row.push(
        attempt(() => a.add({ months: 1 }).toString()),
        attempt(() => a.add({ months: 1 }, { overflow: "reject" }).toString()),
        attempt(() => a.add({ years: 1 }).toString()),
        attempt(() => a.subtract({ months: 13 }).toString()),
      );
      rows.push(row);
    }
  }

  // The three calendar-field sweeps, as ISO dates the twin reads like any other scan row.
  const sweepDates = (build) => {
    const out = [];
    for (const d of build()) {
      try {
        out.push(d.withCalendar("iso8601").toString());
      } catch {
        // a date native cannot make has nothing to compare
      }
    }
    return out;
  };
  const sweeps = {
    // Nowruz (M01 day 1), Persian years 1-3000
    persian: sweepDates(function* () {
      for (let y = 1; y <= 3000; y++) {
        yield T.PlainDate.from(
          { calendar: "persian", year: y, monthCode: "M01", day: 1 },
          { overflow: "reject" },
        );
      }
    }),
    // every day 1868-01-01 to 1873-12-31
    japanese: sweepDates(function* () {
      const end = T.PlainDate.from("1873-12-31");
      for (
        let d = T.PlainDate.from("1868-01-01");
        T.PlainDate.compare(d, end) <= 0;
        d = d.add({ days: 1 })
      ) {
        yield d.withCalendar("japanese");
      }
    }),
    // M01-M12 day 1, saka 1-2000
    indian: sweepDates(function* () {
      for (let y = 1; y <= 2000; y++) {
        for (let m = 1; m <= 12; m++) {
          yield T.PlainDate.from(
            {
              calendar: "indian",
              year: y,
              monthCode: `M${String(m).padStart(2, "0")}`,
              day: 1,
            },
            { overflow: "reject" },
          );
        }
      }
    }),
  };

  return {
    calendars,
    sweeps,
    xscan: {
      max: MAX.toString(),
      min: MIN.toString(),
      farDays: FAR_DAYS,
      strideUntilDays: STRIDE_UNTIL_DAYS,
      edge: xscan.edge,
      stride: xscan.stride,
    },
    grid: { base: GRID_BASE, offsets: K, rows: grid },
  };
}

/**
 * Native field reads for `[isoDate, calendar]` pairs: `year|month|day|era|eraYear`, or `"ERR"`. The
 * GMT twin turns them into the calendar string a GMT function should return for that ISO date.
 */
export function readDates(T, pairs) {
  return pairs.map(([isoDate, calendar]) => {
    try {
      const d = T.PlainDate.from(isoDate).withCalendar(calendar);
      return `${d.year}|${d.month}|${d.day}|${d.era ?? ""}|${d.eraYear ?? ""}`;
    } catch {
      return "ERR";
    }
  });
}

/**
 * Native field reads for `[isoDate, calendar]` pairs: `era|eraYear|year|monthCode|day` (an
 * undefined era or era year is empty), or `"ERR"`.
 */
export function readFields(T, pairs) {
  return pairs.map(([isoDate, calendar]) => {
    try {
      const d = T.PlainDate.from(isoDate).withCalendar(calendar);
      return `${d.era ?? ""}|${d.eraYear ?? ""}|${d.year}|${d.monthCode}|${d.day}`;
    } catch {
      return "ERR";
    }
  });
}

/**
 * Native builds for `[calendar, era, eraYear, year, monthCode, day]` rows: `[fromYear, fromEra]`,
 * each the ISO date of `PlainDate.from` with `overflow: "reject"`, or `"ERR"`. An empty era has no
 * era form, so its second entry is `"ERR"`.
 */
export function buildFields(T, rows) {
  const attempt = (fields) => {
    try {
      return T.PlainDate.from(fields, { overflow: "reject" })
        .withCalendar("iso8601")
        .toString();
    } catch {
      return "ERR";
    }
  };
  return rows.map(([calendar, era, eraYear, year, monthCode, day]) => [
    attempt({ calendar, year: Number(year), monthCode, day: Number(day) }),
    era === ""
      ? "ERR"
      : attempt({
          calendar,
          era,
          eraYear: Number(eraYear),
          monthCode,
          day: Number(day),
        }),
  ]);
}

/**
 * The lunisolar scan for `chinese` and `dangi`, run in the same Chromium page as `scanBody`. It has
 * no retirement and is never tied to the polyfill's removal (#316): it stays while GMT computes
 * those two calendars itself (`internal/lunisolar/`).
 *
 * `options.windows` are ISO day windows (`start`, `end`, `step` in days). For each calendar, every
 * day of a window is read as `era|eraYear|year|monthCode|day` (the `readFields` format; both
 * calendars have no era) and rebuilt with `from({ calendar, year, monthCode, day }, { overflow:
 * "reject" })`, giving `[fields, rebuiltIso]` or `["ERR", "ERR"]`. The default windows are every
 * day from 1900-01-01 to 2102-12-31 (the ICU4X table years) and every 7th day from -2000 to 1899 and
 * from 2103 to 4000 (the mean-motion range).
 *
 * `options.newYears` is the `[first, last]` related ISO year range. For each New Year (M01 day 1) a
 * row holds the next three New Years, `P1M`, `P1Y` and `P13M` added to it (ISO dates), and the
 * `until` in months and in years to each of the three. A throw is `"ERR"`; a year whose New Year
 * will not build is a row of just `"ERR"`. `newYearFirst` is `firstYear`, the first row's year.
 */
export function lunisolarScan(T, options = {}) {
  const windows = options.windows ?? [
    { tag: "daily", start: "1900-01-01", end: "2102-12-31", step: 1 },
    { tag: "early", start: "-002000-01-01", end: "1899-12-31", step: 7 },
    { tag: "late", start: "2103-01-01", end: "4000-12-31", step: 7 },
  ];
  const [firstYear, lastYear] = options.newYears ?? [1900, 2102];
  const calendars = ["chinese", "dangi"];
  const attempt = (f) => {
    try {
      return String(f());
    } catch {
      return "ERR";
    }
  };
  const iso = (d) => d.withCalendar("iso8601").toString();
  const rebuild = (c, d) =>
    iso(
      T.PlainDate.from(
        { calendar: c, year: d.year, monthCode: d.monthCode, day: d.day },
        { overflow: "reject" },
      ),
    );

  const rows = {};
  const newYears = {};
  for (const c of calendars) {
    rows[c] = {};
    for (const { tag, start, end, step } of windows) {
      const out = (rows[c][tag] = []);
      const last = T.PlainDate.from(end);
      for (
        let d = T.PlainDate.from(start);
        T.PlainDate.compare(d, last) <= 0;
        d = d.add({ days: step })
      ) {
        const dc = d.withCalendar(c);
        out.push([
          attempt(
            () =>
              `${dc.era ?? ""}|${dc.eraYear ?? ""}|${dc.year}|${dc.monthCode}|${dc.day}`,
          ),
          attempt(() => rebuild(c, dc)),
        ]);
      }
    }

    const newYearRows = (newYears[c] = []);
    const newYear = (year) =>
      T.PlainDate.from(
        { calendar: c, year, monthCode: "M01", day: 1 },
        { overflow: "reject" },
      );
    for (let year = firstYear; year <= lastYear; year++) {
      const row = [];
      try {
        const first = newYear(year);
        const next = [1, 2, 3].map((n) => newYear(year + n));
        row.push(iso(first), ...next.map(iso));
        row.push(
          attempt(() => iso(first.add({ months: 1 }))),
          attempt(() => iso(first.add({ years: 1 }))),
          attempt(() => iso(first.add({ months: 13 }))),
          ...next.map((to) =>
            attempt(() => first.until(to, { largestUnit: "months" })),
          ),
          ...next.map((to) =>
            attempt(() => first.until(to, { largestUnit: "years" })),
          ),
        );
      } catch {
        row.push("ERR");
      }
      newYearRows.push(row);
    }
  }
  return { calendars, windows, rows, newYears, newYearFirst: firstYear };
}

/**
 * What one engine says about the calendar ids GMT computes without an id. `T` is the
 * engine's own `globalThis.Temporal` (never the polyfill) and `Intl` is the engine's. Per
 * candidate: whether `T.PlainDate.from` accepts it (`"accepted"`, `"throws"`, or `"no-temporal"`
 * with no `T`) and what `Intl.DateTimeFormat("und-u-ca-<id>")` resolves to; plus the whole
 * `Intl.supportedValuesOf("calendar")` list. Self-contained: it runs in a page and on Node.
 */
export function calendarIdProbe(T, candidates) {
  const candidateResults = {};
  for (const id of candidates) {
    let from = "no-temporal";
    if (T) {
      try {
        T.PlainDate.from({
          year: 2024,
          monthCode: "M01",
          day: 1,
          calendar: id,
        });
        from = "accepted";
      } catch {
        from = "throws";
      }
    }
    let resolved = null;
    try {
      resolved = new Intl.DateTimeFormat("und-u-ca-" + id).resolvedOptions()
        .calendar;
    } catch {
      resolved = null;
    }
    candidateResults[id] = { from, resolved };
  }
  let supported = null;
  try {
    supported = Intl.supportedValuesOf("calendar");
  } catch {
    supported = null;
  }
  return { candidates: candidateResults, supported };
}
