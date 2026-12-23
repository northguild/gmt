import { describe, expect, expectTypeOf, it } from "vitest";
import { Temporal } from "../../../internal/temporal";
import { NON_STRINGS } from "../../../test/nonStrings";
import type { JapaneseLunisolarResolution, Rokuyo } from "../../../types";
import { convertDateToRokuyo } from "./convertDateToRokuyo";

const RESOLUTIONS = ["leap-month-11", "leap-month-7", "leap-month-1"] as const;

// The order of the cycle: the code at (month number + day) mod 6.
const CYCLE = ["taian", "shakko", "sensho", "tomobiki", "senbu", "butsumetsu"];

/** `count` consecutive ISO dates from `first`. */
function isoDays(first: string, count: number): string[] {
  const start = Temporal.PlainDate.from(first);
  return Array.from({ length: count }, (_, days) =>
    start.add({ days }).toString(),
  );
}

describe("convertDateToRokuyo", () => {
  it("returns a Rokuyo code or ''", () => {
    expectTypeOf(convertDateToRokuyo).returns.toEqualTypeOf<Rokuyo | "">();
  });

  it.each`
    iso             | code            | lunar            | why
    ${"2017-02-26"} | ${"tomobiki"}   | ${"2017 M02 1"}  | ${"a new moon at 23:58"}
    ${"2017-02-27"} | ${"senbu"}      | ${"2017 M02 2"}  | ${"the next day"}
    ${"2017-03-27"} | ${"sensho"}     | ${"2017 M02 30"} | ${"a month end"}
    ${"2017-03-28"} | ${"senbu"}      | ${"2017 M03 1"}  | ${"a month start"}
    ${"1888-02-12"} | ${"sensho"}     | ${"1888 M01 1"}  | ${"the first date"}
    ${"2025-07-25"} | ${"shakko"}     | ${"2025 M06L 1"} | ${"a leap month"}
    ${"2005-12-02"} | ${"taian"}      | ${"2005 M11 1"}  | ${"a month start"}
    ${"2026-12-23"} | ${"sensho"}     | ${"2026 M11 15"} | ${"an ordinary day"}
    ${"2033-08-24"} | ${"shakko"}     | ${"2033 M07 30"} | ${"the last shared day"}
    ${"2103-02-06"} | ${"butsumetsu"} | ${"2102 M12 29"} | ${"the last date"}
  `(
    "reads $iso ($lunar, $why) as '$code' in every resolution",
    ({ iso, code }) => {
      for (const resolution of RESOLUTIONS) {
        expect(convertDateToRokuyo(iso, resolution), resolution).toBe(code);
      }
    },
  );

  it.each`
    iso             | eleven          | seven           | one
    ${"2033-08-25"} | ${"tomobiki"}   | ${"sensho"}     | ${"tomobiki"}
    ${"2033-09-23"} | ${"senbu"}      | ${"tomobiki"}   | ${"senbu"}
    ${"2033-10-23"} | ${"butsumetsu"} | ${"senbu"}      | ${"butsumetsu"}
    ${"2033-11-22"} | ${"taian"}      | ${"butsumetsu"} | ${"taian"}
    ${"2033-12-22"} | ${"taian"}      | ${"taian"}      | ${"shakko"}
    ${"2034-01-20"} | ${"shakko"}     | ${"shakko"}     | ${"sensho"}
    ${"2034-02-18"} | ${"taian"}      | ${"taian"}      | ${"shakko"}
    ${"2034-02-19"} | ${"sensho"}     | ${"sensho"}     | ${"sensho"}
  `(
    "reads $iso as '$eleven', '$seven', '$one' under leap months 11, 7, 1",
    ({ iso, eleven, seven, one }) => {
      expect(RESOLUTIONS.map((r) => convertDateToRokuyo(iso, r))).toEqual([
        eleven,
        seven,
        one,
      ]);
    },
  );

  // Month starts of lunar 2014 as NAOJ prints them; the codes are the National Diet Library's
  // first-day pairs, and M09L takes the code of month 9.
  it.each`
    iso             | monthCode | code
    ${"2014-01-31"} | ${"M01"}  | ${"sensho"}
    ${"2014-03-01"} | ${"M02"}  | ${"tomobiki"}
    ${"2014-03-31"} | ${"M03"}  | ${"senbu"}
    ${"2014-04-29"} | ${"M04"}  | ${"butsumetsu"}
    ${"2014-05-29"} | ${"M05"}  | ${"taian"}
    ${"2014-06-27"} | ${"M06"}  | ${"shakko"}
    ${"2014-07-27"} | ${"M07"}  | ${"sensho"}
    ${"2014-08-25"} | ${"M08"}  | ${"tomobiki"}
    ${"2014-09-24"} | ${"M09"}  | ${"senbu"}
    ${"2014-10-24"} | ${"M09L"} | ${"senbu"}
    ${"2014-11-22"} | ${"M10"}  | ${"butsumetsu"}
    ${"2014-12-22"} | ${"M11"}  | ${"taian"}
    ${"2015-01-20"} | ${"M12"}  | ${"shakko"}
  `("starts month '$monthCode' on $iso with '$code'", ({ iso, code }) => {
    expect(convertDateToRokuyo(iso, "leap-month-11")).toBe(code);
  });

  // M02 of 2017 has 30 days, 2017-02-26 to 2017-03-27.
  it("gives each day of a month the next code, then restarts on the first of the next", () => {
    const read = isoDays("2017-02-26", 30).map((iso) =>
      convertDateToRokuyo(iso, "leap-month-11"),
    );
    expect(read).toEqual(
      Array.from({ length: 30 }, (_, i) => CYCLE[(3 + i) % 6]),
    );
    // The month ends on "sensho"; the step would be "tomobiki", the new month says "senbu".
    expect(convertDateToRokuyo("2017-03-28", "leap-month-11")).toBe("senbu");
  });

  it("differs between resolutions on the 178 days 2033-08-25 to 2034-02-18 only", () => {
    const days = isoDays("2033-01-31", 738);
    const differing = days.filter(
      (iso) =>
        new Set(RESOLUTIONS.map((r) => convertDateToRokuyo(iso, r))).size > 1,
    );
    expect(differing).toEqual(isoDays("2033-08-25", 178));
    expect(differing.at(-1)).toBe("2034-02-18");
  });

  it.each`
    value
    ${"1888-02-11"}
    ${"2103-02-07"}
    ${"2024-02-30"}
    ${"2026-02-17T00:00"}
    ${"2026-02-17[u-ca=chinese]"}
    ${""}
  `("returns '' for '$value'", ({ value }) => {
    for (const resolution of RESOLUTIONS) {
      expect(convertDateToRokuyo(value, resolution)).toBe("");
    }
  });

  it("returns '' for a value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(convertDateToRokuyo(make() as never, "leap-month-11"), kind).toBe(
        "",
      );
    }
  });

  it.each`
    resolution                     | label
    ${undefined}                   | ${"undefined"}
    ${null}                        | ${"null"}
    ${""}                          | ${"''"}
    ${"11"}                        | ${"'11'"}
    ${"M11L"}                      | ${"'M11L'"}
    ${"constructor"}               | ${"'constructor'"}
    ${new String("leap-month-11")} | ${"new String('leap-month-11')"}
    ${["leap-month-11"]}           | ${"['leap-month-11']"}
  `("returns '' with resolution $label", ({ resolution }) => {
    expect(
      convertDateToRokuyo(
        "2026-02-17",
        resolution as JapaneseLunisolarResolution,
      ),
    ).toBe("");
  });

  it("returns '' when the resolution is missing", () => {
    const call = convertDateToRokuyo as (value: string) => unknown;
    expect(call("2026-02-17")).toBe("");
  });
});
