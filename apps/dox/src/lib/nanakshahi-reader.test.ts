import { loadNanakshahiLib, type NanakshahiLib } from "./nanakshahi-lib";
import {
  add,
  build,
  dateIn,
  diff,
  nanakshahiDateText,
  read,
} from "./nanakshahi-reader";

let lib: NanakshahiLib;
beforeAll(async () => {
  lib = await loadNanakshahiLib();
});

describe("the Nanakshahi calendar description", () => {
  it.each([
    [555, "M12", 31, "2024-03-13"],
    [530, "M01", 1, "1998-03-14"],
    [0, "M01", 1, "1468-03-14"],
    [-1, "M01", 1, "1467-03-14"],
    [556, "M12", 31, ""],
  ] as const)("builds %i %s %i", (year, monthCode, day, iso) => {
    const [built] = build(lib, { year, monthCode, day });
    expect(built!.iso).toBe(iso);
    expect(built!.call.call).toBe(
      `buildDateFromNanakshahiCalendarYear(${year}, "${monthCode}", ${day})`,
    );
  });

  it("reads an ISO date, and refuses text that is none", () => {
    expect(nanakshahiDateText(dateIn(lib, "2026-12-26")!)).toBe("558 M10 13");
    const answer = read(lib, "2026-12-26");
    expect(answer.kind === "read" && answer.dates).toHaveLength(1);
    expect(read(lib, "2024-02-30").kind).toBe("refused");
  });

  it("adds years, and refuses a day the later year lacks when asked to", () => {
    expect(add(lib, "2024-03-13", 1, "2003", "constrain").result).toBe(
      "2025-03-13",
    );
    expect(add(lib, "2024-03-13", 1, "2003", "reject").result).toBe("");
  });

  it("measures whole years", () => {
    expect(diff(lib, "2024-03-13", "2028-03-13").result).toBe("P4Y");
  });
});
