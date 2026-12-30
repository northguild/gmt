import { formatDateRange } from "../plain/format/formatDateRange";
import { formatDateTimeRange } from "../plain/format/formatDateTimeRange";
import { formatZonedRange } from "../zoned/format/formatZonedRange";

vi.mock("./weekYearRange", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./weekYearRange")>()),
  formatRangeChecked: () => null,
}));

vi.mock("./temporalCompat", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./temporalCompat")>()),
  isRangeZoneNameCompatNeeded: () => true,
}));

/*
 * A flagged range whose year cannot be repaired is `null` from `formatRangeChecked`, and every call
 * site then writes the two single texts joined, with the date fields the engine's own range adds. The
 * isolated mock makes `formatRangeChecked` answer `null`, so each of the four paths is reached: the
 * two plain functions, and both zoned paths (plain, and zone-name repair).
 */
describe("a range whose year cannot be repaired", () => {
  it("writes both singles from formatDateRange", () => {
    expect(formatDateRange("2024-07-10", "2024-07-12", "en", {})).toBe(
      "7/10/2024 - 7/12/2024",
    );
  });

  it("writes both singles from formatDateTimeRange", () => {
    expect(
      formatDateTimeRange(
        "2024-07-10T01:00:00",
        "2024-07-12T01:00:00",
        "en",
        {},
      ),
    ).toBe("7/10/2024, 1:00:00 AM - 7/12/2024, 1:00:00 AM");
  });

  it.each`
    label                 | options                                      | expected
    ${"no zone name"}     | ${{ year: "numeric", hour: "numeric" }}      | ${"2024 (day: 10), 1 AM - 2024 (day: 12), 1 AM"}
    ${"with a zone name"} | ${{ hour: "numeric", timeZoneName: "long" }} | ${"7/10/2024, 1 AM Coordinated Universal Time - 7/12/2024, 1 AM Coordinated Universal Time"}
  `(
    "writes both singles from formatZonedRange, $label",
    ({ options, expected }) => {
      expect(
        formatZonedRange(
          "2024-07-10T01:00:00+00:00[UTC]",
          "2024-07-12T01:00:00+00:00[UTC]",
          "en",
          options,
        ),
      ).toBe(expected);
    },
  );

  it("writes one year once from formatZonedRange over two of its days", () => {
    expect(
      formatZonedRange(
        "2024-07-10T01:00:00+00:00[UTC]",
        "2024-07-12T01:00:00+00:00[UTC]",
        "en",
        { year: "numeric" },
      ),
    ).toBe("2024");
  });
});
