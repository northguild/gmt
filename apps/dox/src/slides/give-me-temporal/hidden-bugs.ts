import { formatDate } from "@northguild/gmt/plain/format";
import { convertUtcToZoned } from "@northguild/gmt/utc/convert";
import { zoneCells } from "~/lib/slides/live-zones";

/**
 * The moment the `hidden-bugs` table holds as built: half past ten UTC on 28 March 2027. On the
 * stage it reads the time now instead (`live-zones.ts`); this is what it shows without script.
 */
const HIDDEN_INSTANT = "2027-03-28T10:30:00Z";

/** The fewest zones a test run should use: the company's (Helsinki for this talk), UTC, and two zones 24 hours apart. */
const HIDDEN_ZONES = [
  { zone: "Europe/Helsinki", label: "Europe/Helsinki, your company's" },
  { zone: "UTC", label: "UTC" },
  { zone: "Pacific/Apia", label: "Pacific/Apia" },
  { zone: "Pacific/Niue", label: "Pacific/Niue" },
] as const;

/**
 * The `hidden-bugs` slide: how to find the date bugs a test run in one time zone hides. Each zone
 * reads the same moment, worked out by gmt; Apia and Niue show the same time on different dates.
 */
export const HIDDEN_BUGS = {
  instant: HIDDEN_INSTANT,
  zones: HIDDEN_ZONES.map(({ zone, label }) => {
    const cells = zoneCells(convertUtcToZoned(HIDDEN_INSTANT, zone), (date) =>
      formatDate(date, "en-GB", { dateStyle: "medium" }),
    );
    if (cells === null)
      throw new Error(`gmt cannot read ${zone} at ${HIDDEN_INSTANT}`);
    return { zone, label, ...cells };
  }),
  /** One backend check and one UI check, each pinned to the exact value. */
  expects: [
    'expect(dueDate(order)).toBe("2027-03-28");',
    'await expect(page.getByTestId("due")).toHaveText("28 Mar 2027");',
  ].join("\n"),
  /** A GitHub Actions matrix that runs every test once in each zone. */
  pipeline: [
    "strategy:",
    "  matrix:",
    `    tz: [${HIDDEN_ZONES.map((z) => z.zone).join(", ")}]`,
    "env:",
    "  TZ: ${{ matrix.tz }}",
  ].join("\n"),
} as const;
