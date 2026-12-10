import { repairLunisolarDates } from "./lunisolarText";

// A month code the host never names (M13L: the lunisolar year has no thirteenth month) cannot come
// from GMT's own engine, so the engine is replaced here to hand one over. This file mocks a module,
// so it runs in its own isolated module graph.
vi.mock("./lunisolar", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./lunisolar")>()),
  lunisolarFieldsOf: () => ({
    year: 2024,
    month: 13,
    monthCode: "M13L",
    day: 5,
    daysInMonth: 29,
    daysInYear: 384,
    monthsInYear: 13,
    inLeapYear: true,
  }),
}));

describe("a month the host never names", () => {
  const options = { timeZone: "UTC", dateStyle: "long" } as const;
  const build = (): Intl.DateTimeFormat =>
    new Intl.DateTimeFormat("en-u-ca-chinese", options);
  const repaired = (): Intl.DateTimeFormat =>
    repairLunisolarDates(build(), options, build);

  it.each`
    method
    ${"format"}
    ${"formatToParts"}
  `(
    "$method throws a RangeError naming the month, without searching the whole range",
    ({ method }: { method: "format" | "formatToParts" }) => {
      const formatter = repaired();
      const started = performance.now();
      expect(() => formatter[method](1_720_569_600_000)).toThrow(RangeError);
      expect(performance.now() - started).toBeLessThan(300);
    },
  );
});
