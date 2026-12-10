/**
 * The GMT twin of `lunisolarScan` (`scripts/temporal-compat/scan-body.js`): replays the native
 * `chinese` and `dangi` rows through GMT's public functions. It has no retirement and is never tied
 * to the polyfill's removal (#316); it stays while GMT computes those calendars.
 *
 * Kept apart from `temporal-compat.mjs`, which runs a command on import, so a test can load it.
 */

/**
 * Compares one calendar's lunisolar rows. `deps` carries the oracle's per-calendar helpers `h`
 * (`compareFields`, `compareBuilds`, `compareOp`, `compareUntil`), the GMT functions `gmt`,
 * `annotatedDate(iso, calendar)` and `addIsoDays(iso, days)`. A calendar the scan did not
 * run makes no comparison.
 */
export function compareLunisolarScan(lunisolar, calendar, deps) {
  const { h, annotatedDate, addIsoDays } = deps;
  const windowRows = lunisolar?.rows?.[calendar];
  if (!windowRows) return;

  for (const { tag, start, step } of lunisolar.windows) {
    (windowRows[tag] ?? []).forEach(([fields, rebuilt], n) => {
      const iso = addIsoDays(start, n * step);
      const at = { scan: `lunisolar.${tag}`, calendar, row: n, iso };
      h.compareFields(at, iso, fields);
      if (fields === "ERR") return;
      h.compareBuilds(at, fields.split("|"), [rebuilt, "ERR"]);
    });
  }

  (lunisolar.newYears?.[calendar] ?? []).forEach((row, n) => {
    if (row.length === 1) {
      const year = lunisolar.newYearFirst + n;
      const at = {
        scan: "lunisolar.newYear",
        calendar,
        row: n,
        iso: `${year}`,
      };
      h.compareOp(
        at,
        "buildNewYear",
        `${calendar} ${year}|M01|1`,
        "ERR",
        "",
        () => deps.gmt.buildCalendarDateFromYear(year, "M01", 1, calendar),
      );
      return;
    }
    const [first, ...rest] = row;
    const next = rest.slice(0, 3);
    const [addMonth, addYear, add13, ...untils] = rest.slice(3);
    const date = annotatedDate(first, calendar);
    const at = { scan: "lunisolar.newYear", calendar, row: n, iso: first };
    // Built from the scan's own rows: the read pass never recorded these dates, so the real
    // `compareAdds` (which looks them up) would throw.
    const added = (iso) => (iso === "ERR" ? "" : annotatedDate(iso, calendar));
    h.compareOp(at, "addMonth", date, addMonth, added(addMonth), () =>
      deps.gmt.addDate(date, { months: 1 }),
    );
    h.compareOp(at, "addYear", date, addYear, added(addYear), () =>
      deps.gmt.addDate(date, { years: 1 }),
    );
    h.compareOp(
      at,
      "add13Months",
      date,
      add13,
      add13 === "ERR" ? "" : annotatedDate(add13, calendar),
      () => deps.gmt.addDate(date, { months: 13 }),
    );
    next.forEach((to, k) => {
      const target = annotatedDate(to, calendar);
      h.compareUntil(at, `untilNewYear${k + 1}Months`, date, target, untils[k]);
      h.compareUntil(
        at,
        `untilNewYear${k + 1}Years`,
        date,
        target,
        untils[3 + k],
      );
    });
  });
}
