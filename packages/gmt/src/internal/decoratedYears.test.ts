import type { formatDate as FormatDate } from "../plain/format/formatDate";
import type { formatDateRange as FormatDateRange } from "../plain/format/formatDateRange";
import { convertUtcToUnix } from "../utc/convert/convertUtcToUnix";
import { normalizeDateTime } from "./normalizeDateTime";

/*
 * `az` writes words of its own beside every "arab" number, the year included:
 * `Intl.NumberFormat` writes 85 as words and digits, and -85 as the minus, the words and the
 * digits. A repair that writes a year over the engine's text must write those words once, the sign
 * ahead of them, and count only the digits of a `2-digit` year.
 *
 * The islamic repair runs only where the engine changes the era within a day, so its probe is
 * stubbed here; these engines print the date rightly, so the expected text is what they print
 * unrepaired. (`vi.mock` makes this an isolated file.)
 */

vi.mock("./temporalCompat/capabilities", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  isIslamicEpochEraCompatNeeded: () => true,
}));

let formatDate: typeof FormatDate;
let formatDateRange: typeof FormatDateRange;

beforeAll(async () => {
  vi.resetModules();
  ({ formatDate } = await import("../plain/format/formatDate"));
  ({ formatDateRange } = await import("../plain/format/formatDateRange"));
});

/** A number as `az` writes it in "arab" digits, words and sign included, as GMT spaces it. */
const n = (value: number, digits = 1): string =>
  normalizeDateTime(
    new Intl.NumberFormat("az-u-nu-arab", {
      useGrouping: false,
      minimumIntegerDigits: digits,
    }).format(value),
  );

/** UTC midnight of an ISO date, in epoch milliseconds. */
const midnight = (date: string): number =>
  convertUtcToUnix(`${date}T00:00:00Z`, { epochUnit: "milliseconds" }) ?? 0;

const optionsFor = (year: "2-digit" | "numeric") =>
  ({ era: "short", year, month: "short", day: "numeric" }) as const;

describe("a coptic year before AM 1 in az arab digits", () => {
  const coptic = "az-u-ca-coptic-nu-arab";

  it.each`
    year         | written
    ${"2-digit"} | ${-85}
    ${"numeric"} | ${-285}
  `("formatDate writes a $year year once, signed", ({ year, written }) => {
    expect(formatDate("-000001-07-10", coptic, optionsFor(year))).toBe(
      `AM ${n(18)} Epep ${n(written)}`,
    );
  });

  it.each`
    year         | to                 | expected
    ${"2-digit"} | ${"-000001-08-20"} | ${`AM ${n(18)} Epep - ${n(29)} Mesra ${n(-85)}`}
    ${"2-digit"} | ${"0000-08-20"}    | ${`AM ${n(18)} Epep ${n(-85)} - ${n(29)} Mesra ${n(-84)}`}
    ${"2-digit"} | ${"2000-08-20"}    | ${`AM ${n(18)} Epep ${n(-85)} - ${n(14)} Mesra ${n(16)}`}
    ${"numeric"} | ${"0000-08-20"}    | ${`AM ${n(18)} Epep ${n(-285)} - ${n(29)} Mesra ${n(-284)}`}
    ${"numeric"} | ${"2000-08-20"}    | ${`AM ${n(18)} Epep ${n(-285)} - ${n(14)} Mesra ${n(1716)}`}
  `(
    "formatDateRange writes each $year year once up to $to",
    ({ year, to, expected }) => {
      expect(
        formatDateRange("-000001-07-10", to, coptic, optionsFor(year)),
      ).toBe(expected);
    },
  );
});

describe("the first day of year 1 of an islamic calendar in az arab digits", () => {
  const islamic = "az-u-ca-islamic-civil-nu-arab";

  /** The host's own text, which these engines print rightly. */
  const host = (year: "2-digit" | "numeric") =>
    new Intl.DateTimeFormat(islamic, { ...optionsFor(year), timeZone: "UTC" });

  it.each`
    year
    ${"2-digit"}
    ${"numeric"}
  `("formatDate writes a $year year as the host does", ({ year }) => {
    expect(formatDate("0622-07-19", islamic, optionsFor(year))).toBe(
      normalizeDateTime(host(year).format(midnight("0622-07-19"))),
    );
  });

  it.each`
    year         | to
    ${"2-digit"} | ${"0622-09-25"}
    ${"2-digit"} | ${"2000-08-20"}
    ${"numeric"} | ${"0622-09-25"}
    ${"numeric"} | ${"2000-08-20"}
  `(
    "formatDateRange writes each $year year up to $to as the host does",
    ({ year, to }) => {
      expect(formatDateRange("0622-07-19", to, islamic, optionsFor(year))).toBe(
        normalizeDateTime(
          host(year).formatRange(midnight("0622-07-19"), midnight(to)),
        ),
      );
    },
  );
});
