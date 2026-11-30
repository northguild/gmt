import { findingLine, formatDuration, formatGatesScreen } from "./screen.mjs";

describe("formatDuration", () => {
  it("writes seconds under a minute and minutes with two-digit seconds", () => {
    expect(formatDuration(0)).toBe("0s");
    expect(formatDuration(38_400)).toBe("38s");
    expect(formatDuration(62_000)).toBe("1m02s");
    expect(formatDuration(252_000)).toBe("4m12s");
  });
});

const finding = (over = {}) => ({
  rule: "color-contrast",
  page: "/tools/dwell-ledger/",
  selector: ".gmt-dwell-total",
  browser: "chromium",
  width: 390,
  message: "below 7:1",
  ...over,
});

const summary = {
  status: "FAIL" as const,
  headline: "1 of 4 failed",
  context:
    "against origin/main @ 0a59823, 4 pages, chromium,webkit, dark,light",
  durationMs: 252_000,
  logsDir: "/abs/path/apps/dox/.gates/",
  summaryPath: ".gates/summary.json",
  rows: [
    { id: "build", status: "PASS", detail: "", durationMs: 108_000 },
    {
      id: "rendered-links",
      status: "SKIP",
      detail: "not selected (no widget page changed)",
    },
    {
      id: "data-credits-check",
      status: "FLAKY",
      detail: "failed once, passed on retry",
      durationMs: 62_000,
    },
    {
      id: "a11y-axe",
      status: "FAIL",
      detail: "1 page · chromium,webkit",
      durationMs: 52_000,
      findings: [finding()],
      moreIn: ".gates/a11y-axe.log",
    },
  ],
};

describe("formatGatesScreen", () => {
  // Pinned line for line. The columns are the runner's own: status padded to 5, id to 20, detail
  // to 34, so the durations line up (the spec's hand-written sample does not quite).
  it("prints the screen line for line", () => {
    expect(formatGatesScreen(summary).split("\n")).toEqual([
      "gates: FAIL  1 of 4 failed  (against origin/main @ 0a59823, 4 pages, chromium,webkit, dark,light)  4m12s",
      "  PASS   build                                                     1m48s",
      "  SKIP   rendered-links        not selected (no widget page changed)",
      "  FLAKY  data-credits-check    failed once, passed on retry        1m02s",
      "  FAIL   a11y-axe              1 page · chromium,webkit            52s",
      "         color-contrast  /tools/dwell-ledger/  chromium 390  .gmt-dwell-total below 7:1",
      "logs: /abs/path/apps/dox/.gates/   summary: .gates/summary.json",
    ]);
  });

  it("shows five findings, then how many more are in the log", () => {
    const many = Array.from({ length: 8 }, (_, i) =>
      finding({ message: `below ${i}:1`, selector: null }),
    );
    const lines = formatGatesScreen({
      ...summary,
      rows: [{ ...summary.rows[3], findings: many }],
    }).split("\n");
    expect(
      lines.filter((l) => l.startsWith("         color-contrast")),
    ).toHaveLength(5);
    expect(lines).toContain("         3 more in .gates/a11y-axe.log");
  });

  it("shows the last ten log lines for a FAIL that wrote no finding", () => {
    const logTail = Array.from({ length: 14 }, (_, i) => `line ${i + 1}`);
    const lines = formatGatesScreen({
      ...summary,
      rows: [{ ...summary.rows[3], findings: [], logTail }],
    }).split("\n");
    expect(lines.filter((l) => l.startsWith("         line "))).toHaveLength(
      10,
    );
    expect(lines).toContain("         line 14");
    expect(lines).not.toContain("         line 4");
  });
});

describe("findingLine", () => {
  it("joins rule, page, cell and message, adding the selector only when the message lacks it", () => {
    expect(findingLine(finding())).toBe(
      "color-contrast  /tools/dwell-ledger/  chromium 390  .gmt-dwell-total below 7:1",
    );
    expect(
      findingLine(finding({ selector: ".x", message: ".x below 7:1" })),
    ).toBe("color-contrast  /tools/dwell-ledger/  chromium 390  .x below 7:1");
    expect(findingLine({ rule: "r", message: "m" })).toBe("r  m");
  });
});
