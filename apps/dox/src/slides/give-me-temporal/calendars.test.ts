import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { zoneProbe } from "~/data/zone-probe";
import {
  CALENDARS,
  assertCalendarRecord,
  calendarExperiment,
  calendarRecord,
  GMT_CALENDARS,
  moreCalendars,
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
      cells: [{ span: 4, verdict: "none", value: "None" }],
    });
  });

  it("marks a pass with a tick, or the count that came back wrong", () => {
    expect(row("internationalized-date").cells[0]).toMatchObject({
      value: "78",
      verdict: "wrong",
    });
    expect(row("temporal-polyfill").cells[0]).toMatchObject({
      value: "✓",
      verdict: "right",
    });
    expect(row("js-temporal").cells[2]!.value).toBe("201");
  });

  it("passes GMT on every calendar", () => {
    expect(row("gmt").cells.map((c) => c.value)).toEqual(["✓", "✓", "✓", "✓"]);
  });

  it("makes the footnote the calendars past Temporal", () => {
    expect(view.footnote).toBe(moreCalendars);
    expect(moreCalendars).toBe(
      `GMT also computes ${Object.keys(GMT_CALENDARS).length} calendars that Temporal does not cover, such as Burmese, Hindu lunisolar, Khmer lunar and Tibetan.`,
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

/** A sentence that says something is still to come. */
const PLANNED =
  /\b(coming to|adds? next|planned|will (add|ship)|not yet in)\b/i;

/** The first word of each shipped calendar's name and id. */
const shipped = new Set(
  Object.entries(GMT_CALENDARS).flatMap(([id, label]) =>
    [id, label].map((name) => name.split(/[ -]/)[0]!.toLowerCase()),
  ),
);

/** The shipped calendars that `text` says are still to come. */
const promised = (text: string): string[] =>
  text
    .split(/(?<=[.!?])\s+|\n\s*\n/)
    .filter((sentence) => PLANNED.test(sentence))
    .flatMap((sentence) => sentence.match(/\p{L}+/gu) ?? [])
    .filter((word) => shipped.has(word.toLowerCase()));

const slides = resolve(import.meta.dirname, "..");
const sources = readdirSync(slides, { recursive: true, encoding: "utf8" })
  .filter((file) => /\.(astro|tsx?|mdx?)$/.test(file) && !/\.test\./.test(file))
  .map((file) => [file, readFileSync(resolve(slides, file), "utf8")] as const);

describe("what the slides say about calendars to come", () => {
  it("reads the deck's sources", () => {
    expect(sources.map(([file]) => file)).toContain(
      "give-me-temporal/calendars.ts",
    );
  });

  it.each(sources)("promises no shipped calendar in %s", (_file, text) => {
    expect(text).not.toContain("Coming to GMT");
    expect(promised(text)).toEqual([]);
  });

  it("catches the sentence that once named four shipped calendars", () => {
    expect(
      promised(
        "Coming to GMT: calendars Temporal does not cover, such as Hindu, Thai, Lao and Khmer.",
      ),
    ).toEqual(["Hindu", "Thai", "Lao", "Khmer"]);
  });
});
