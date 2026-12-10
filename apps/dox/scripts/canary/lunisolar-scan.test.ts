import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import {
  annotatedDate,
  dateStringFromReads,
  twinHelpers,
} from "../../../../scripts/lib/twin-helpers.mjs";
import { compareLunisolarScan } from "../../../../scripts/lib/lunisolar-twin.mjs";
import {
  lunisolarScan,
  scanBody,
} from "../../../../scripts/temporal-compat/scan-body.js";

/**
 * The engine the scan reads: Node's own native `Temporal` where the runtime has one (Node 26), and
 * the polyfill standing in for an engine where it does not (Node 22 and 24), as the weekly scan
 * reads whichever `Temporal` its browser page has. The scans below read only years on which every
 * engine agrees: the host data behind the polyfill puts the Chinese New Year of 2027 and 2030 a day
 * off, so a scan that reached them would test the host, not the scan.
 */
const Temporal: object =
  (globalThis as { Temporal?: object }).Temporal ??
  (
    createRequire(
      join(import.meta.dirname, "../../../../packages/gmt/package.json"),
    )("temporal-polyfill/full/implementation") as { Temporal: object }
  ).Temporal;
/** What `lunisolarScan` returns, as these rows read it (the script is plain JS, so it types as `{}`). */
interface Scan {
  rows: Record<string, Record<string, string[][]>>;
  newYears: Record<string, string[][]>;
  windows: unknown[];
}
const scanOf = (options: object): Scan =>
  lunisolarScan(Temporal, options) as unknown as Scan;
/**
 * The weekly native oracle's `chinese` and `dangi` scan: the part that runs in Chromium
 * (`lunisolarScan`, here on the engine above) and the twin that replays its rows through
 * GMT's public functions (`compareLunisolarScan`). Expected values are calendar facts: Chinese New
 * Year fell on 2020-01-25, 2021-02-12, 2022-02-01 and 2023-01-22, and on 2024-02-10, 2025-01-29,
 * 2026-02-17 and 2027-02-06; 2020 and 2025 have thirteen months (the leap months M04L and M06L).
 */
const REPO = join(import.meta.dirname, "../../../..");
const window = (start: string, end: string, step = 1) => ({
  tag: "w",
  start,
  end,
  step,
});

describe("lunisolarScan", () => {
  const scan = scanOf({
    windows: [window("2024-02-09", "2024-02-11")],
    newYears: [2020, 2020],
  });

  it.each`
    calendar
    ${"chinese"}
    ${"dangi"}
  `(
    "$calendar: a daily window reads each day's fields and rebuilds its ISO date",
    ({ calendar }: { calendar: string }) => {
      expect(scan.rows[calendar].w).toEqual([
        ["||2023|M12|30", "2024-02-09"],
        ["||2024|M01|1", "2024-02-10"],
        ["||2024|M01|2", "2024-02-11"],
      ]);
    },
  );

  it("a window with a step of 7 reads every 7th day from its start", () => {
    const sparse = scanOf({
      windows: [window("2024-02-10", "2024-02-24", 7)],
      newYears: [2024, 2023],
    });
    expect(sparse.rows.chinese.w.map(([, iso]: string[]) => iso)).toEqual([
      "2024-02-10",
      "2024-02-17",
      "2024-02-24",
    ]);
  });

  it("a New Year row holds the next three New Years, the one-month, one-year and 13-month additions, and the differences", () => {
    expect(scan.newYears.chinese).toEqual([
      [
        "2020-01-25",
        "2021-02-12",
        "2022-02-01",
        "2023-01-22",
        "2020-02-23",
        "2021-02-12",
        "2021-02-12",
        "P13M",
        "P25M",
        "P37M",
        "P1Y",
        "P2Y",
        "P3Y",
      ],
    ]);
  });

  it("reports the window list it ran, so the twin steps the same dates", () => {
    expect(scan.windows).toEqual([window("2024-02-09", "2024-02-11")]);
  });
});

describe("scan sources", () => {
  it("scanBody scans chinese and dangi", () => {
    expect(String(scanBody)).toMatch(/"chinese",\s*"dangi"/);
  });

  it("the twin's GMT_CALENDAR names chinese and dangi", () => {
    const source = readFileSync(
      join(REPO, "scripts/lib/twin-helpers.mjs"),
      "utf8",
    );
    expect(source).toContain('chinese: "chinese"');
    expect(source).toContain('dangi: "dangi"');
  });
});

describe("compareLunisolarScan", () => {
  const lunisolar = {
    windows: [window("2024-02-09", "2024-02-10")],
    rows: {
      chinese: {
        w: [
          ["||2023|M12|30", "2024-02-09"],
          ["ERR", "ERR"],
        ],
      },
    },
    newYears: {
      chinese: [
        [
          "2024-02-10",
          "2025-01-29",
          "2026-02-17",
          "2027-02-06",
          "2024-03-10",
          "2025-01-29",
          "2025-02-28",
          "P12M",
          "P25M",
          "P37M",
          "P1Y",
          "P2Y",
          "P3Y",
        ],
      ],
    },
  };

  function run(target = lunisolar, calendar = "chinese") {
    const calls: {
      op: string;
      scan?: string;
      native: string;
      expected: string;
    }[] = [];
    const h = {
      compareFields: (at: any, iso: string, native: string) =>
        calls.push({ op: "fields", scan: at.scan, native, expected: iso }),
      compareBuilds: (at: any, parts: string[], native: string[]) =>
        calls.push({
          op: "builds",
          scan: at.scan,
          native: native[0],
          expected: parts.join("|"),
        }),
      compareOp: (
        at: any,
        op: string,
        input: string,
        native: string,
        expected: string,
      ) => calls.push({ op, scan: at.scan, native, expected }),
      compareUntil: (
        at: any,
        op: string,
        from: string,
        to: string,
        native: string,
      ) =>
        calls.push({ op, scan: at.scan, native, expected: `${from} → ${to}` }),
    };
    compareLunisolarScan(target, calendar, {
      h,
      annotatedDate: (iso: string, cal: string) => `${iso}[u-ca=${cal}]`,
      addIsoDays: (iso: string, days: number) => `${iso}+${days}`,
    });
    return calls;
  }

  it("compares a readable row's fields and its rebuild, and an unreadable row's `ERR`", () => {
    const calls = run().filter((call) => call.scan === "lunisolar.w");
    expect(calls.map(({ op, native }) => [op, native])).toEqual([
      ["fields", "||2023|M12|30"],
      ["builds", "2024-02-09"],
      ["fields", "ERR"],
    ]);
  });

  it("walks each New Year row's three differences in months and in years from the first New Year", () => {
    const calls = run().filter((call) => call.scan === "lunisolar.newYear");
    expect(calls.map(({ op, native }) => [op, native])).toEqual([
      ["addMonth", "2024-03-10"],
      ["addYear", "2025-01-29"],
      ["add13Months", "2025-02-28"],
      ["untilNewYear1Months", "P12M"],
      ["untilNewYear1Years", "P1Y"],
      ["untilNewYear2Months", "P25M"],
      ["untilNewYear2Years", "P2Y"],
      ["untilNewYear3Months", "P37M"],
      ["untilNewYear3Years", "P3Y"],
    ]);
  });

  it("a calendar the scan did not run makes no comparison", () => {
    expect(run(lunisolar, "dangi")).toEqual([]);
  });

  describe("with the oracle's own helpers", () => {
    // The native read pass never records the lunisolar scan's dates, so the real `dateString` has
    // no read for any of them: the twin must build its expected values from the scan's own rows.
    const real = (target: any) => {
      const rows: any[] = [];
      const gmt = {
        addDate: () => "",
        buildCalendarDateFromYear: () => "",
        diffDateAsDuration: () => "",
      };
      const h = twinHelpers(
        "chinese",
        dateStringFromReads(new Map()),
        gmt,
        (row: any) => rows.push(row),
      );
      compareLunisolarScan(target, "chinese", {
        h,
        annotatedDate,
        addIsoDays: (iso: string) => iso,
        gmt,
      });
      return rows;
    };

    it("expects the one-month and one-year additions from the scan's rows, with no native read of them", () => {
      const rows = real(lunisolar).filter(
        (row) => row.op === "addMonth" || row.op === "addYear",
      );
      expect(rows.map(({ op, expected }) => [op, expected])).toEqual([
        ["addMonth", "2024-03-10[u-ca=chinese]"],
        ["addYear", "2025-01-29[u-ca=chinese]"],
      ]);
    });

    it("compares a New Year native could not build as the empty string, which GMT must also give", () => {
      const failed = {
        ...lunisolar,
        newYearFirst: 1900,
        newYears: { chinese: [["ERR"]] },
      };
      const rows = real(failed).filter((row) => row.op === "buildNewYear");
      expect(rows.map(({ native, expected }) => [native, expected])).toEqual([
        ["ERR", ""],
      ]);
    });
  });
});
