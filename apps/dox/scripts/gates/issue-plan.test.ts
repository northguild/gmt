import {
  BODY_BUDGET,
  BROWSER_TESTS_ROW,
  BODY_LIMIT,
  DOWNLOAD_STEP,
  SUMMARY_STEP,
  TABLE_ROWS,
  UPLOAD_STEP,
  collect,
  fitBody,
  flakyRows,
  keyOf,
  rollingMarker,
  planIssueActions,
} from "./issue-plan.mjs";

const TARGET = 'widget:foo › slider "Week #"';

/** The shapes the runner's `summary.json` holds, reduced to what the planner reads. */
const finding = (over: Record<string, unknown> = {}) => ({
  kind: "finding",
  gate: "a11y-axe",
  rule: "color-contrast",
  page: "/tools/foo/",
  target: TARGET,
  selector: "#a > b",
  browser: "chromium",
  width: 390,
  theme: "dark",
  message: "Elements must have sufficient color contrast",
  ...over,
});
const failRow = (findings: unknown[], id = "a11y-axe") => ({
  id,
  status: "FAIL",
  detail: "2 pages",
  findings,
  logTail: ["last line"],
});
const leg = (name: string, rows: unknown[]) => ({
  leg: name,
  summary: { status: "FAIL", rows } as any,
});
/** A sweep job as the run's job list gives it: its end, then each step's. */
const job = (conclusion: string | null, steps: [string, string | null][]) => ({
  conclusion,
  steps: steps.map(([name, c]) => ({ name, conclusion: c })),
});
const GATES = "Gates, every page (shard 1/6)";
/** The job of a leg whose runner finished and wrote summary.json. */
const ranJob = job("failure", [
  ["Install chromium", "success"],
  [GATES, "failure"],
  [SUMMARY_STEP, "success"],
  [UPLOAD_STEP, "success"],
]);
const context = { runUrl: "https://example.test/run/1", sha: "abc1234" };
const issue = (
  number: number,
  body: string,
  labels = ["dox-gate"],
  title = "",
) => ({
  number,
  title,
  body,
  labels: labels.map((name) => ({ name })),
});

const failing = [leg("chromium-1", [failRow([finding()])])];
const weeklyMarker = rollingMarker("weekly");
const dryMarker = rollingMarker("dry-run");
const legacyKey = `<!-- dox-gate key="a11y-axe:color-contrast:/tools/foo/:x" -->`;
/** The body of the one open or edit action a failing run plans. */
const bodyOf = (actions: any[]) =>
  actions.find((a) => a.kind === "open" || a.kind === "edit").body as string;

describe("planIssueActions", () => {
  it("opens one rolling issue when none is open, with the findings in sections", () => {
    const actions = planIssueActions(failing, [], context) as any[];
    expect(actions).toHaveLength(1);
    const [a] = actions;
    expect(a.kind).toBe("open");
    expect(a.title).toBe("Dox gates: 1 failure in 1 group");
    expect(a.labels).toEqual(["dox-gate"]);
    expect(a.labels).not.toContain("bug");
    expect(a.body.split("\n")[0]).toBe(weeklyMarker);
    expect(a.body).toContain("One issue holds every finding");
    expect(a.body).toContain("Commit: abc1234");
    expect(a.body).toContain("Run: https://example.test/run/1");
    expect(a.body).toContain(
      "### Dox gate: color-contrast on /tools/foo/ (a11y-axe)",
    );
    expect(a.body).toContain(
      "pnpm --filter dox gates --only a11y-axe --pages /tools/foo/ --browsers chromium",
    );
  });

  it("titles the issue with the failures and the groups they fall in", () => {
    const rows = [
      finding({ page: "/a/", target: "t1" }),
      finding({ page: "/a/", target: "t2" }),
      finding({ page: "/b/" }),
    ];
    const [a] = planIssueActions(
      [leg("chromium-1", [failRow(rows)])],
      [],
      context,
    ) as any[];
    expect(a.title).toBe("Dox gates: 3 failures in 2 groups");
  });

  it("edits the lowest-numbered open rolling issue and comments with the counts", () => {
    const open = [
      issue(
        40,
        `${weeklyMarker}\nold`,
        ["dox-gate"],
        "Dox gates: 9 failures in 2 groups",
      ),
      issue(
        12,
        `${weeklyMarker}\nold`,
        ["dox-gate"],
        "Dox gates: 4 failures in 1 group",
      ),
    ];
    const actions = planIssueActions(failing, open, context) as any[];
    expect(actions).toHaveLength(2);
    expect(actions[0]).toMatchObject({
      kind: "edit",
      issue: 12,
      title: "Dox gates: 1 failure in 1 group",
    });
    expect(actions[0].body.split("\n")[0]).toBe(weeklyMarker);
    expect(actions[1]).toMatchObject({ kind: "comment", issue: 12 });
    expect(actions[1].body).toBe(
      "Still failing at abc1234: https://example.test/run/1 (1 failure now, 4 before)",
    );
  });

  it("comments without a previous count when the title holds none", () => {
    const [, c] = planIssueActions(
      failing,
      [issue(3, `${weeklyMarker}\nold`, ["dox-gate"], "renamed by hand")],
      context,
    ) as any[];
    expect(c.body).toBe(
      "Still failing at abc1234: https://example.test/run/1 (1 failure now)",
    );
  });

  it("does not match a marker on line 2, or an issue without the dox-gate label", () => {
    const lineTwo = issue(1, `intro\n${weeklyMarker}`);
    const noLabel = issue(2, weeklyMarker, ["bug"]);
    const [a] = planIssueActions(failing, [lineTwo, noLabel], context);
    expect(a.kind).toBe("open");
  });

  it("closes the open weekly issue on a clean run", () => {
    const actions = planIssueActions(
      [leg("chromium-1", [])],
      [issue(7, `${weeklyMarker}\nold`)],
      context,
    );
    expect(actions).toEqual([
      {
        kind: "close",
        group: "weekly",
        issue: 7,
        body: "Clean at abc1234: https://example.test/run/1",
      },
    ]);
  });

  it("plans nothing on a clean run with nothing open", () => {
    expect(planIssueActions([leg("chromium-1", [])], [], context)).toEqual([]);
  });

  it("closes a per-finding issue as folded into the rolling issue that is open", () => {
    const actions = planIssueActions(
      failing,
      [issue(5, `${weeklyMarker}\nold`), issue(593, `${legacyKey}\nold`)],
      context,
    ) as any[];
    expect(actions.at(-1)).toEqual({
      kind: "close",
      group: "legacy",
      issue: 593,
      body: "Folded into #5",
    });
  });

  it("closes a per-finding issue as folded into the rolling issue being opened", () => {
    const actions = planIssueActions(
      failing,
      [issue(593, `${legacyKey}\nold`)],
      context,
    ) as any[];
    expect(actions.map((a) => a.kind)).toEqual(["open", "close"]);
    expect(actions[1].body).toBe("Folded into the rolling weekly issue");
  });

  it("closes a per-finding issue as clean on a clean run", () => {
    const actions = planIssueActions(
      [leg("chromium-1", [])],
      [issue(593, `${legacyKey}\nold`)],
      context,
    );
    expect(actions).toEqual([
      {
        kind: "close",
        group: "legacy",
        issue: 593,
        body: "Clean at abc1234: https://example.test/run/1",
      },
    ]);
  });

  it("leaves a dry-run per-finding issue alone", () => {
    const old = issue(8, `${legacyKey}\nold`, ["dox-gate-dry-run", "dox-gate"]);
    expect(
      planIssueActions(failing, [old], context).map((a) => a.kind),
    ).toEqual(["open"]);
  });

  describe("a dry run", () => {
    const dry = { ...context, dryRun: true };

    it("opens its own rolling issue under its own labels", () => {
      const [a] = planIssueActions([leg("chromium-1", [])], [], dry) as any[];
      expect(a.kind).toBe("open");
      expect(a.title).toBe("[dry run] Dox gates: 1 failure in 1 group");
      expect(a.labels).toEqual(["dox-gate-dry-run", "dox-gate"]);
      expect(a.body.split("\n")[0]).toBe(dryMarker);
      expect(a.body).toContain("**Dry run.**");
    });

    it("never touches the weekly issue, and edits its own the second time", () => {
      const actions = planIssueActions(
        [leg("chromium-1", [])],
        [issue(9, `${dryMarker}\nold`, ["dox-gate-dry-run", "dox-gate"])],
        dry,
      ) as any[];
      expect(actions.map((a) => [a.kind, a.issue])).toEqual([
        ["edit", 9],
        ["comment", 9],
      ]);
    });

    it("does not edit a dry-run issue for a real finding, or the weekly one for the dry run", () => {
      const open = [
        issue(5, `${weeklyMarker}\nold`),
        issue(9, `${dryMarker}\nold`, ["dox-gate-dry-run", "dox-gate"]),
      ];
      const actions = planIssueActions(failing, open, dry) as any[];
      expect(actions.map((a) => [a.kind, a.group, a.issue])).toEqual([
        ["edit", "weekly", 5],
        ["comment", "weekly", 5],
        ["edit", "dry-run", 9],
        ["comment", "dry-run", 9],
      ]);
      expect(actions[0].body).not.toContain("Dry run");
    });

    it("is never closed by a run, clean or not", () => {
      const open = [
        issue(9, `${dryMarker}\nold`, ["dox-gate-dry-run", "dox-gate"]),
      ];
      expect(planIssueActions([leg("chromium-1", [])], open, context)).toEqual(
        [],
      );
    });
  });

  it("does not file a FLAKY gate, and lists it", () => {
    const legs = [
      leg("webkit-1", [
        { id: "data-credits-check", status: "FLAKY", detail: "failed once" },
      ]),
    ];
    expect(planIssueActions(legs, [], context)).toEqual([]);
    expect(flakyRows(legs)).toEqual([
      { leg: "webkit-1", gate: "data-credits-check", detail: "failed once" },
    ]);
  });

  it("holds a key seen in two browsers, themes and widths in one section", () => {
    const body = bodyOf(
      planIssueActions(
        [
          leg("chromium-1", [
            failRow([finding(), finding({ width: 1440, theme: "light" })]),
          ]),
          leg("webkit-1", [failRow([finding({ browser: "webkit" })])]),
        ],
        [],
        context,
      ) as any[],
    );
    expect(body.match(/^### /gm)).toHaveLength(1);
    expect(body).toContain("| chromium-1 | chromium | 390 | dark |");
    expect(body).toContain("| chromium-1 | chromium | 1440 | light |");
    expect(body).toContain("| webkit-1 | webkit | 390 | dark |");
  });

  it("keys on the target and ignores the selector", () => {
    expect(keyOf(finding({ selector: "  #a   >\n b " }) as any)).toBe(
      `a11y-axe:color-contrast:/tools/foo/:${TARGET}`,
    );
    const entries = collect([
      leg("chromium-1", [
        failRow([
          finding({ selector: "#a  > b" }),
          finding({ selector: "div:nth-of-type(3) > b" }),
        ]),
      ]),
    ]);
    expect(entries).toHaveLength(1);
    expect(
      collect([
        leg("chromium-1", [
          failRow([
            finding(),
            finding({ target: 'widget:foo › slider "End"' }),
          ]),
        ]),
      ]),
    ).toHaveLength(2);
  });

  it("has a section for a leg with no summary, as could-not-run", () => {
    const body = bodyOf(
      planIssueActions(
        [{ leg: "firefox-2", summary: null }],
        [],
        context,
      ) as any[],
    );
    expect(body).toContain("### Dox weekly could not run the firefox-2 leg");
    expect(body).toContain("did not say how the leg ended");
    expect(body).toContain("lost its upload");
  });

  it("has one not-uploaded section for every leg that wrote a summary the report never got", () => {
    const body = bodyOf(
      planIssueActions(
        [
          { leg: "chromium-1", summary: null, job: ranJob },
          { leg: "webkit-2", summary: null, job: ranJob },
        ],
        [],
        context,
      ) as any[],
    );
    expect(body.match(/^### /gm)).toHaveLength(1);
    expect(body).toContain(
      "### Dox weekly: leg findings did not reach the report",
    );
    expect(body).toContain(`\`${UPLOAD_STEP}\``);
    expect(body).toContain(`\`${DOWNLOAD_STEP}\``);
    expect(body).toContain("| chromium-1 | chromium |");
    expect(body).toContain("| webkit-2 | webkit |");
    expect(body).not.toContain("Reproduce");
    expect(body).not.toContain("could not run");
  });

  it("stays one action when all twelve legs lost their upload", () => {
    const legs = ["chromium", "webkit", "firefox"].flatMap((b) =>
      [1, 2, 3, 4].map((i) => ({
        leg: `${b}-${i}`,
        summary: null,
        job: ranJob,
      })),
    );
    expect(planIssueActions(legs, [], context)).toHaveLength(1);
  });

  it("names the first step that did not succeed in a could-not-run section", () => {
    const crashed = job("failure", [
      ["Install chromium", "success"],
      [GATES, "failure"],
      [SUMMARY_STEP, "failure"],
      [UPLOAD_STEP, "success"],
      ["Post Run actions/checkout@v7", "skipped"],
    ]);
    const body = bodyOf(
      planIssueActions(
        [{ leg: "chromium-1", summary: null, job: crashed }],
        [],
        context,
      ) as any[],
    );
    expect(body).toContain("### Dox weekly could not run the chromium-1 leg");
    expect(body).toContain("wrote no summary.json");
    expect(body).toContain("Its job ended `failure`");
    expect(body).toContain(`\`${GATES}\` (\`failure\`)`);
    expect(body).not.toContain("lost its upload");
  });

  it("names a cancelled gates step and an install that failed before the gates", () => {
    const cancelled = job("cancelled", [
      [GATES, "cancelled"],
      [SUMMARY_STEP, "failure"],
    ]);
    const install = job("failure", [
      ["Install webkit", "failure"],
      [GATES, "skipped"],
      [SUMMARY_STEP, "failure"],
    ]);
    const body = bodyOf(
      planIssueActions(
        [
          { leg: "firefox-1", summary: null, job: cancelled },
          { leg: "webkit-1", summary: null, job: install },
        ],
        [],
        context,
      ) as any[],
    );
    expect(body).toContain(
      `Its job ended \`cancelled\`; the first step that did not succeed is \`${GATES}\` (\`cancelled\`)`,
    );
    expect(body).toContain(
      "the first step that did not succeed is `Install webkit` (`failure`)",
    );
  });

  it("has a could-not-run section for a job that never started a step", () => {
    const body = bodyOf(
      planIssueActions(
        [{ leg: "webkit-3", summary: null, job: job("cancelled", []) }],
        [],
        context,
      ) as any[],
    );
    expect(body).toContain("### Dox weekly could not run the webkit-3 leg");
    expect(body).toContain("Its job ended `cancelled`.");
  });

  it("ignores the job of a leg that has a summary", () => {
    const crashed = job("cancelled", [[SUMMARY_STEP, "failure"]]);
    expect(
      planIssueActions(
        [{ ...leg("chromium-1", []), job: crashed }],
        [],
        context,
      ),
    ).toEqual([]);
  });

  it("has an unstructured section for a FAIL with no findings, quoting the log tail", () => {
    const row = {
      id: "data-credits-check",
      status: "FAIL",
      detail: "timed out after 90m",
      findings: [],
      logTail: ["boom", "at x"],
    };
    const body = bodyOf(
      planIssueActions([leg("chromium-2", [row])], [], context) as any[],
    );
    expect(body).toContain(
      "### Dox gate: unstructured on all (data-credits-check)",
    );
    expect(body).toContain("timed out after 90m");
    expect(body).toContain("boom\nat x");
    expect(body).toContain(
      "pnpm --filter dox gates --only data-credits-check --browsers chromium",
    );
  });

  it("titles a failing browser-tests row and reproduces it with the browser config", () => {
    const row = {
      id: BROWSER_TESTS_ROW,
      status: "FAIL",
      detail: "*.browser.test.ts in WebKit",
      logTail: ["FAIL  x.browser.test.ts > a thing"],
    };
    const body = bodyOf(
      planIssueActions([leg("webkit-1", [row])], [], context) as any[],
    );
    expect(body).toContain("### Browser tests fail in WebKit");
    expect(body).toContain("FAIL  x.browser.test.ts > a thing");
    expect(body).toContain(
      "DOX_BROWSERS=webkit pnpm --filter dox exec vitest run --config vitest.browser.config.ts",
    );
    expect(body).not.toContain("gates --only browser-tests");
  });

  describe("a leg that reached its deadline", () => {
    const outOfTime = (findings: unknown[] = []) => ({
      leg: "webkit-2",
      summary: {
        status: "FAIL",
        deadlineMinutes: 80,
        rows: [
          { id: "build", status: "PASS", detail: "", durationMs: 120_000 },
          { id: "data-credits-check", status: "PASS", durationMs: 3_600_000 },
          {
            id: "rendered-links",
            status: "FAIL",
            outOfTime: true,
            detail: "stopped at the 80m deadline",
            durationMs: 360_000,
            findings,
            logTail: ["killed"],
          },
          {
            id: "a11y-axe",
            status: "FAIL",
            outOfTime: true,
            detail: "not run: the 80m deadline had passed",
          },
        ],
      } as any,
    });

    it("has one out-of-time section that tables every gate's minutes", () => {
      const body = bodyOf(
        planIssueActions([outOfTime()], [], context) as any[],
      );
      expect(body.match(/^### /gm)).toHaveLength(1);
      expect(body).toContain(
        "### Dox weekly: the webkit-2 leg ran out of time",
      );
      expect(body).toContain("its 80-minute deadline");
      expect(body).toContain("| data-credits-check | PASS | 60 |  |");
      expect(body).toContain(
        "| rendered-links | FAIL | 6 | stopped at the 80m deadline |",
      );
      expect(body).toContain(
        "| a11y-axe | FAIL | - | not run: the 80m deadline had passed |",
      );
      expect(body).not.toContain("Reproduce:");
    });

    it("still has the structured findings the stopped gate reached", () => {
      const f = finding({ gate: "rendered-links", rule: "missing-link" });
      const body = bodyOf(
        planIssueActions([outOfTime([f])], [], context) as any[],
      );
      expect(body).toContain(
        "### Dox weekly: the webkit-2 leg ran out of time",
      );
      expect(body).toContain(
        "### Dox gate: missing-link on /tools/foo/ (rendered-links)",
      );
    });
  });

  describe("a sweep-wide failure", () => {
    /** 2,000 findings over 40 pages, 10 rules x 5 targets each, seen in three browsers. */
    const synthetic = () => {
      const rows: unknown[] = [];
      for (let page = 0; page < 40; page++) {
        for (let n = 0; n < 50; n++) {
          rows.push(
            finding({
              page: `/tools/p${page}/`,
              rule: `rule-${n % 10}`,
              target: `target ${page} ${n} ${"x".repeat(200)}`,
              message: "m".repeat(600),
              selector: "s".repeat(500),
            }),
          );
        }
      }
      return ["chromium", "firefox", "webkit"].map((b, i) =>
        leg(`${b}-1`, [
          failRow(
            (rows as any[]).map((r) => ({ ...r, browser: b, width: 300 + i })),
          ),
        ]),
      );
    };

    it("stays one issue and one comment, each under the limit", () => {
      const legs = synthetic();
      const ctx = { ...context, runId: "999" };
      const actions = planIssueActions(legs, [], ctx) as any[];
      expect(actions).toHaveLength(1);
      expect(actions[0].body.split("\n")[0]).toBe(weeklyMarker);
      expect(actions[0].body.length).toBeLessThan(BODY_LIMIT);
      const again = planIssueActions(
        legs,
        [issue(5, weeklyMarker)],
        ctx,
      ) as any[];
      expect(again.map((a) => a.kind)).toEqual(["edit", "comment"]);
      for (const a of again) expect(a.body.length).toBeLessThan(BODY_LIMIT);
      expect(again[0].title).toBe("Dox gates: 2000 failures in 400 groups");
    });

    it("groups by gate, rule and page with counts, browsers, widths and three targets", () => {
      const body = bodyOf(planIssueActions(synthetic(), [], context) as any[]);
      const row = body
        .split("\n")
        .find((l: string) => l.includes("a11y-axe:rule-0:/tools/p0/"));
      expect(row).toBeDefined();
      // 5 targets, seen in three browsers and three widths.
      expect(row).toContain("| 5 |");
      expect(row).toContain("chromium, firefox, webkit");
      expect(row).toContain("300, 301, 302");
      expect(row!.match(/target 0 \d+/g)).toHaveLength(3);
    });

    it("keeps the table whole and cuts the sections", () => {
      const body = bodyOf(planIssueActions(synthetic(), [], context) as any[]);
      const rows = body
        .split("\n")
        .filter((l: string) => l.startsWith("| `a11y-axe:rule-"));
      expect(rows).toHaveLength(TABLE_ROWS);
      expect(body).toContain("360 more groups");
      expect(body).toMatch(
        /\n… \d+ more lines; full list in the run's artifacts\.$/,
      );
    });
  });

  it("sorts the table by count, largest first, and names the run's artifacts", () => {
    const rows = [
      ...Array.from({ length: 3 }, (_, i) =>
        finding({ page: "/small/", target: `t${i}` }),
      ),
      ...Array.from({ length: 9 }, (_, i) =>
        finding({ page: "/big/", target: `t${i}` }),
      ),
    ];
    const body = bodyOf(
      planIssueActions(
        [leg("chromium-1", [failRow(rows)]), leg("webkit-2", [])],
        [],
        { ...context, runId: "4242" },
      ) as any[],
    );
    expect(body.indexOf("/big/")).toBeLessThan(body.indexOf("/small/"));
    expect(body).toContain("dox-gates-chromium-1-4242");
    expect(body).toContain("dox-gates-webkit-2-4242");
    expect(body).toContain("14 days");
  });

  it("shows TABLE_ROWS rows and counts the groups it left out", () => {
    const rows = Array.from({ length: 45 }, (_, i) =>
      finding({ page: `/g${i}/` }),
    );
    const [a] = planIssueActions(
      [leg("chromium-1", [failRow(rows)])],
      [],
      context,
    ) as any[];
    expect(a.title).toBe("Dox gates: 45 failures in 45 groups");
    const shown = a.body
      .split("\n")
      .filter((l: string) => l.startsWith("| `a11y-axe:color-contrast:/g"));
    expect(shown).toHaveLength(TABLE_ROWS);
    expect(a.body).toContain("5 more groups");
  });
});

describe("fitBody", () => {
  it("returns text within the budget as it is", () => {
    expect(fitBody("a\nb")).toBe("a\nb");
  });

  it("cuts a long message on a line boundary and says how many lines went", () => {
    const text = Array.from({ length: 5000 }, () => "y".repeat(99)).join("\n");
    const out = fitBody(text);
    expect(out.length).toBeLessThanOrEqual(BODY_BUDGET);
    const kept = out.split("\n");
    expect(kept.at(-1)).toMatch(
      /^… \d+ more lines; full list in the run's artifacts\.$/,
    );
    expect(kept.slice(0, -1).every((l) => l === "y".repeat(99))).toBe(true);
  });

  it("cuts a single 100,000-character message", () => {
    const out = fitBody("z".repeat(100_000));
    expect(out.length).toBeLessThanOrEqual(BODY_BUDGET);
    expect(out).toContain("more lines; full list in the run's artifacts.");
  });
});
