import { formatZonedRange } from "../zoned/format/formatZonedRange";

/*
 * The D17 branch of a zoned range reads the engine's own range parts, whose Hebrew days are wrong
 * where the engine miscounts them, so there the day periods are written into the repaired range text,
 * and the two repaired dates are joined only when that fails. The stub turns the branch on. (`vi.mock` makes this an isolated file.)
 */

vi.mock("./temporalCompat/capabilities", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  isRangeDayPeriodCompatNeeded: () => true,
  isRangeFieldCompatNeeded: () => false,
}));

it("formatZonedRange with a day period prints the true Hebrew days", () => {
  const text = formatZonedRange(
    "-005000-06-15T10:00:00+00:00[UTC]",
    "-005000-06-16T10:00:00+00:00[UTC]",
    "en-u-ca-hebrew",
    {
      month: "long",
      day: "numeric",
      hour: "numeric",
      dayPeriod: "short",
      timeZoneName: "short",
    },
  );
  expect(text).toContain("15");
  expect(text).toContain("16");
  expect(text).not.toContain("14");
});
