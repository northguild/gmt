import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { zoneProbe } from "~/data/zone-probe";
import {
  CALENDARS,
  assertCalendarRecord,
  calendarExperiment,
  calendarRecord,
  nextCalendars,
  type CalendarRecord,
} from "./calendars";

const matrix = resolve(
  import.meta.dirname,
  "../../../../../scripts/zone-matrix",
);
const clone = (): CalendarRecord => structuredClone(calendarRecord);
const ids = zoneProbe.libraries.map((l) => l.id);

describe("the calendar probe's record", () => {
  it("was written by the probe as it stands now", () => {
    const source = readFileSync(resolve(matrix, "intl-date-calendars.mjs"));
    // Run `cd scripts/zone-matrix && fnm exec --using=26 -- node intl-date-calendars.mjs`.
    expect(calendarRecord.sourceSha256).toBe(
      createHash("sha256").update(source).digest("hex"),
    );
  });

  it("measured native Temporal on Node 26, and the versions the zone probe measured", () => {
    expect(calendarRecord.reference).toBe("native Temporal");
    expect(calendarRecord.node).toMatch(/^v26\./);
    expect(Object.keys(calendarRecord.libraries)).toEqual(ids);
    const manifest = JSON.parse(
      readFileSync(resolve(matrix, "package.json"), "utf8"),
    ) as { dependencies: Record<string, string> };
    expect(calendarRecord.libraries["internationalized-date"]!.version).toBe(
      manifest.dependencies["@internationalized/date"],
    );
    expect(calendarRecord.libraries["temporal-polyfill"]!.version).toBe(
      manifest.dependencies["temporal-polyfill"],
    );
  });

  it("holds the sweeps' sizes, so a shortened sweep fails", () => {
    expect(CALENDARS.map((c) => calendarRecord.sweeps[c].samples)).toEqual([
      3000, 2192, 201, 24000,
    ]);
  });
});

describe("assertCalendarRecord", () => {
  it("passes the committed record", () => {
    expect(() => assertCalendarRecord(calendarRecord)).not.toThrow();
  });

  it("fails on a missing library", () => {
    const record = clone();
    delete record.libraries["gmt"];
    expect(() => assertCalendarRecord(record)).toThrow(/zone probe/);
  });

  it("fails on a version the zone probe did not measure", () => {
    const record = clone();
    record.libraries["luxon"]!.version = "0.0.0";
    expect(() => assertCalendarRecord(record)).toThrow(/luxon is 0\.0\.0/);
  });

  it("fails on a shortened sweep", () => {
    const record = clone();
    record.sweeps.persian.samples = 10;
    expect(() => assertCalendarRecord(record)).toThrow(
      /persian has 3000 samples/,
    );
  });

  it("fails on a difference with no first sample", () => {
    const record = clone();
    const cell = record.libraries["internationalized-date"]!.calendars.persian;
    if (!cell.supported) throw new Error("Persian is supported");
    cell.first = null;
    expect(() => assertCalendarRecord(record)).toThrow(/no first sample/);
  });

  it("fails on a bare unsupported cell", () => {
    const record = clone();
    record.libraries["moment"]!.calendars.persian = {
      supported: false,
      reason: "no-option",
    } as never;
    expect(() => assertCalendarRecord(record)).toThrow(
      /no call, got or expected/,
    );
  });
});

describe("experiment 5, calendars", () => {
  const view = calendarExperiment();
  const row = (id: string) => view.rows.find((r) => r.id === id)!;

  it("follows the four zone experiments", () => {
    expect(view.number).toBe(zoneProbe.experiments.length + 1);
  });

  it("has a row per library that supports a calendar, then one shared row for the rest", () => {
    const supporting = view.rows.slice(0, -1);
    for (const r of supporting)
      expect(r.cells.map((c) => c.calendar)).toEqual([...CALENDARS]);
    expect(supporting.map((r) => r.id)).toEqual(
      ids.filter((id) => !view.rows.at(-1)!.id.split(" ").includes(id)),
    );
    expect(view.rows.at(-1)).toMatchObject({
      name: "Moment.js, Luxon, Day.js, date-fns, Spacetime",
      cells: [{ span: 4, verdict: "none", value: "No calendar support" }],
    });
  });

  it("says pass, or how many came back wrong", () => {
    expect(row("internationalized-date").cells[0]).toMatchObject({
      value: "78 wrong",
      verdict: "wrong",
    });
    expect(row("temporal-polyfill").cells[0]).toMatchObject({
      value: "✓ Pass",
      verdict: "right",
    });
    expect(row("js-temporal").cells[2]!.value).toBe("201 wrong");
  });

  it("passes GMT on the calendars it supports and marks the one it refuses", () => {
    expect(row("gmt").cells.map((c) => c.value)).toEqual([
      "✓ Pass",
      "✓ Pass",
      "Not supported",
      "✓ Pass",
    ]);
    expect(row("gmt").cells.map((c) => c.mark)).toEqual([
      undefined,
      undefined,
      "¹",
      undefined,
    ]);
    expect(row("internationalized-date").cells[2]!.mark).toBeUndefined();
  });

  it("says why once per mark in the footnote", () => {
    expect(view.footnote.match(/¹/g)).toHaveLength(1);
    expect(view.footnote).toMatch(/^¹ GMT refuses Chinese/);
    expect(view.footnote).toContain(
      "(3 wrong above; fullcalendar/temporal-polyfill#128)",
    );
  });

  it("ends the footnote with the calendars GMT adds next", () => {
    expect(view.footnote.endsWith(nextCalendars)).toBe(true);
    expect(nextCalendars).toBe(
      "Coming to GMT: calendars Temporal does not cover, such as Julian, Vietnamese, Hindu, Tibetan, Mongolian, Burmese, Armenian, Baháʼí and Maya.",
    );
  });

  it("puts each sweep's size in its column header", () => {
    expect(view.columns).toEqual([
      "Library",
      ["Persian", "3,000 years"],
      ["Japanese", "2,192 days"],
      ["Chinese", "201 years"],
      ["Indian", "24,000 months"],
    ]);
  });

  it("shows the first difference as its example", () => {
    expect(view.example).toEqual({
      input: "Persian 1503-01-01",
      name: "@internationalized/date",
      answer: "2124-03-21",
      expected: "2124-03-20",
    });
  });

  it("says how many libraries ran, against what and on which Node", () => {
    expect(view.fed).toContain(`${ids.length} libraries`);
    expect(view.fed).toContain("built from its calendar fields and read back");
    expect(view.fed).toContain("native Temporal on Node 26.");
  });
});
