import { filings, type GitHubFiling } from "~/data/upstream-filings";
import { calendarCells } from "./calendars";
import { STAND_INS } from "./stand-ins";

const text = (line: { text: string }[]) => line.map((p) => p.text).join("");
const column = (id: string) => STAND_INS.columns.find((c) => c.id === id)!;

describe("the stand-ins slide", () => {
  it("has the three libraries in the order of its columns", () => {
    expect(STAND_INS.columns.map((c) => c.name)).toEqual([
      "@internationalized/date",
      "temporal-polyfill",
      "@js-temporal/polyfill",
    ]);
  });

  it("reads @internationalized/date's three faults from the record", () => {
    const persian = calendarCells("internationalized-date").persian;
    if (!persian.supported) throw new Error("Persian is supported");
    expect(column("internationalized-date").lines.map(text)).toEqual([
      `Persian: ${persian.differ} years start a day late.`,
      "Japanese: 1868–1872 in Meiji, where the standard says ce.",
      "Chinese: quietly Gregorian.",
    ]);
  });

  it("counts the reports and fixes in the filings, and not a maintainer's own pull request", () => {
    const of = (repo: string) =>
      filings.filter(
        (f): f is GitHubFiling => f.tracker === "github" && f.repo === repo,
      );
    const reports = of("fullcalendar/temporal-polyfill").filter(
      (f) => f.kind === "issue" && f.work === "report",
    ).length;
    const sent = (repo: string) =>
      of(repo).filter((f) => f.kind === "pr" && f.role !== "contributor");
    expect(column("temporal-polyfill").lines.map(text)).toEqual([
      `${reports} bugs reported, ${sent("fullcalendar/temporal-polyfill").length} fixes sent.`,
      "Chinese: 3 of 201 years differ.",
    ]);
    expect(column("js-temporal").lines.map(text)).toEqual([
      `${sent("js-temporal/temporal-polyfill").length} fixes sent.`,
      "Japanese: 1,827 of 2,192 days differ.",
      "Chinese: 201 of 201 years throw.",
    ]);
    expect(reports).toBeGreaterThan(0);
  });

  it("marks the faults and bug reports, and not a count of fixes sent", () => {
    const marked = (id: string) =>
      column(id).lines.map((line) => line.some((p) => p.wrong));
    expect(marked("internationalized-date")).toEqual([true, true, true]);
    expect(marked("temporal-polyfill")).toEqual([true, true]);
    expect(marked("js-temporal")).toEqual([false, true, true]);
  });

  it("closes on the zone experiments all three pass and the experiment that breaks the first", () => {
    expect(STAND_INS.closing).toBe(
      "All three pass the four zone experiments. Experiment 5 shows where all three break.",
    );
  });
});
