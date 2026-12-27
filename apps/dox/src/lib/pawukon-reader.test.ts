import type { BalinesePawukonPosition } from "@northguild/gmt";
import { loadPawukonLib, type PawukonLib } from "./pawukon-lib";
import {
  dayText,
  findOnOrAfter,
  findOnOrBefore,
  readPawukonDay,
} from "./pawukon-reader";

const GALUNGAN: BalinesePawukonPosition = { wuku: 11, dayOfWeek: 3 };

let lib: PawukonLib;
beforeAll(async () => {
  lib = await loadPawukonLib();
});

describe("the Pawukon reader", () => {
  it("reads a day with the call it made", () => {
    const { day, call } = readPawukonDay(lib, "2026-06-17");
    expect(day).toMatchObject({ day: 74, wuku: 11, dayOfWeek: 3 });
    expect(call).toBe('convertDateToBalinesePawukon("2026-06-17")');
    expect(dayText(day!)).toBe("3 Buda, 11 Dungulan");
  });

  it("reads refused text as null", () => {
    expect(readPawukonDay(lib, "2026-02-30").day).toBeNull();
  });

  it("finds a day on or after and on or before, printing numbers and no name", () => {
    expect(findOnOrAfter(lib, GALUNGAN, "2026-06-18")).toEqual({
      date: "2027-01-13",
      call: 'buildDateFromBalinesePawukonOnOrAfter({ wuku: 11, dayOfWeek: 3 }, "2026-06-18")',
    });
    expect(findOnOrBefore(lib, GALUNGAN, "2026-06-16")).toEqual({
      date: "2025-11-19",
      call: 'buildDateFromBalinesePawukonOnOrBefore({ wuku: 11, dayOfWeek: 3 }, "2026-06-16")',
    });
  });

  it("passes and prints the position alone when given a whole date", () => {
    const { day } = readPawukonDay(lib, "2026-06-17");
    expect(findOnOrAfter(lib, day!, "2026-06-17").call).toBe(
      'buildDateFromBalinesePawukonOnOrAfter({ wuku: 11, dayOfWeek: 3 }, "2026-06-17")',
    );
  });

  it("gives no date past the range", () => {
    const far = findOnOrAfter(lib, { wuku: 20, dayOfWeek: 7 }, "+275760-09-13");
    expect(far.date).toBe("");
  });
});

/* detikBali's 2026 holy days. */
describe("published days of 2026", () => {
  it.each`
    date
    ${"2026-04-13"}
    ${"2026-04-28"}
    ${"2026-05-13"}
    ${"2026-05-28"}
    ${"2026-06-12"}
    ${"2026-06-27"}
  `("Kajeng Kliwon falls on $date", ({ date }) => {
    expect(readPawukonDay(lib, date).day).toMatchObject({
      triwara: 3,
      pancawara: 5,
    });
  });

  it.each`
    date
    ${"2026-04-18"}
    ${"2026-05-23"}
    ${"2026-06-27"}
    ${"2026-08-01"}
    ${"2026-09-05"}
    ${"2026-10-10"}
  `("Tumpek falls on $date", ({ date }) => {
    expect(readPawukonDay(lib, date).day).toMatchObject({
      pancawara: 5,
      dayOfWeek: 6,
    });
  });
});

/* detikBali 2026 and the kalenderbali.com month pages. */
describe("published dates of Galungan", () => {
  it.each`
    from            | date
    ${"2025-01-01"} | ${"2025-04-23"}
    ${"2025-04-24"} | ${"2025-11-19"}
    ${"2025-11-20"} | ${"2026-06-17"}
    ${"2026-06-18"} | ${"2027-01-13"}
    ${"2027-01-14"} | ${"2027-08-11"}
  `("Galungan from $from is $date", ({ from, date }) => {
    expect(findOnOrAfter(lib, GALUNGAN, from).date).toBe(date);
  });
});
