import { convertDateToHinduLunisolarCalendar } from "@northguild/gmt/calendrical/hindu-lunisolar";
import { convertDateToNepalSambatCalendar } from "@northguild/gmt/calendrical/nepal-sambat";
import { hinduLunisolarReading, nepalSambatReading } from "./lunisolar-reading";

const hindu = (iso: string) =>
  hinduLunisolarReading(
    convertDateToHinduLunisolarCalendar,
    iso,
    "shaka-amanta",
  );
const nepal = (iso: string) =>
  nepalSambatReading(convertDateToNepalSambatCalendar, iso);

describe("a lunisolar day in one shape", () => {
  it("reads a Hindu day with its half, its repeat and the call made", () => {
    expect(hindu("2025-12-20")).toEqual({
      year: 1947,
      monthCode: "M09",
      half: "dark",
      day: 15,
      repeated: "second",
      dayOfYear: 266,
      daysInYear: 355,
      monthsInYear: 12,
      inLeapYear: false,
      call: 'convertDateToHinduLunisolarCalendar("2025-12-20", "shaka-amanta")',
    });
    expect(hindu("2026-03-20")?.half).toBe("bright");
  });

  it("reads both Nepal Sambat halves", () => {
    expect(nepal("2026-12-24")).toMatchObject({
      year: 1147,
      half: "bright",
      day: 15,
      call: 'convertDateToNepalSambatCalendar("2026-12-24")',
    });
    expect(nepal("2026-12-25")?.half).toBe("dark");
  });

  it("keeps null where the library cannot say, with no default", () => {
    expect(nepal("2027-10-30")).toMatchObject({
      year: 1148,
      daysInYear: null,
      monthsInYear: null,
      inLeapYear: null,
    });
  });

  it("is null outside the range", () => {
    expect(hindu("1983-04-13")).toBeNull();
    expect(nepal("2025-04-13")).toBeNull();
  });
});
