import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  ensureLabels,
  legOf,
  listOpenGateIssues,
  main,
  parseArgs,
  readJobs,
  runActions,
} from "./file-issues.mjs";
import {
  DOWNLOAD_STEP,
  SUMMARY_STEP,
  UPLOAD_STEP,
  rollingMarker,
} from "./issue-plan.mjs";

type Call = { args: string[]; input?: string };
/** A `gh` that records calls and answers from `reply`. */
function fakeGh(reply: (args: string[], input?: string) => string = () => "") {
  const calls: Call[] = [];
  return {
    calls,
    gh: (args: string[], input?: string) => {
      calls.push({ args, input });
      return reply(args, input);
    },
  };
}

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});
/** Writes `artifacts/<leg>/summary.json` and returns its path. */
function summaryFile(leg: string, summary: unknown) {
  const root = mkdtempSync(join(tmpdir(), "file-issues-"));
  dirs.push(root);
  mkdirSync(join(root, leg));
  const file = join(root, leg, "summary.json");
  writeFileSync(
    file,
    typeof summary === "string" ? summary : JSON.stringify(summary),
  );
  return file;
}

/** The body of every issue a run created, as one text. */
const created = (calls: Call[]) =>
  calls
    .filter((c) => c.args[0] === "issue" && c.args[1] === "create")
    .map((c) => c.input)
    .join("\n");

const failing = {
  status: "FAIL",
  rows: [
    {
      id: "a11y-axe",
      status: "FAIL",
      detail: "1 page",
      findings: [
        {
          kind: "finding",
          gate: "a11y-axe",
          rule: "color-contrast",
          page: "/x/",
          target: "page",
          selector: "#a",
          browser: "chromium",
          width: 390,
          theme: "dark",
          message: "m",
        },
      ],
    },
  ],
};
const env: Record<string, string> = {
  GITHUB_ACTIONS: "true",
  GITHUB_SERVER_URL: "https://github.test",
  GITHUB_REPOSITORY: "o/r",
  GITHUB_RUN_ID: "7",
  GITHUB_SHA: "deadbee",
};

describe("parseArgs", () => {
  it("--offline turns --print on", () => {
    expect(parseArgs(["--offline", "x/summary.json"])).toMatchObject({
      ok: true,
      print: true,
      offline: true,
    });
  });

  it("takes files, --print, --dry-run-finding and --legs", () => {
    expect(
      parseArgs([
        "--print",
        "--dry-run-finding",
        "--legs",
        "a,b",
        "x/summary.json",
      ]),
    ).toEqual({
      ok: true,
      files: ["x/summary.json"],
      print: true,
      offline: false,
      dryRun: true,
      legs: ["a", "b"],
    });
  });
  it("rejects no input and unknown flags", () => {
    expect(parseArgs([]).ok).toBe(false);
    expect(parseArgs(["--nope", "f"]).ok).toBe(false);
    expect(parseArgs(["--legs"]).ok).toBe(false);
  });
});

describe("the gh argument lists", () => {
  it("creates only the missing labels, with their descriptions and colours", () => {
    const { gh, calls } = fakeGh(() =>
      JSON.stringify([{ name: "enhancement" }]),
    );
    ensureLabels(gh, ["enhancement", "dox-gate"]);
    expect(calls.map((c) => c.args)).toEqual([
      ["label", "list", "--json", "name", "--limit", "1000"],
      [
        "label",
        "create",
        "dox-gate",
        "--description",
        "Opened by the weekly Dox gate sweep",
        "--color",
        "b60205",
      ],
    ]);
  });

  it("lists open issues by the dox-gate label", () => {
    const { gh, calls } = fakeGh(() => "[]");
    listOpenGateIssues(gh);
    expect(calls[0].args).toEqual([
      "issue",
      "list",
      "--label",
      "dox-gate",
      "--state",
      "open",
      "--limit",
      "1000",
      "--json",
      "number,title,body,labels",
    ]);
  });

  it("opens with the labels and no issue type, and comments with the body on stdin", () => {
    const { gh, calls } = fakeGh();
    const results = runActions(gh, [
      {
        kind: "open",
        group: "weekly",
        title: "T",
        labels: ["dox-gate"],
        body: "B",
      },
      { kind: "comment", group: "weekly", issue: 12, body: "C" },
    ]);
    expect(results.every((r) => r.ok)).toBe(true);
    expect(calls).toEqual([
      {
        args: [
          "issue",
          "create",
          "--title",
          "T",
          "--label",
          "dox-gate",
          "--body-file",
          "-",
        ],
        input: "B",
      },
      { args: ["issue", "comment", "12", "--body-file", "-"], input: "C" },
    ]);
  });

  it("edits the title and body on stdin, and closes with the comment as an argument", () => {
    const { gh, calls } = fakeGh();
    const results = runActions(gh, [
      { kind: "edit", group: "weekly", issue: 12, title: "T2", body: "B2" },
      { kind: "close", group: "legacy", issue: 593, body: "Folded into #12" },
    ]);
    expect(results.every((r) => r.ok)).toBe(true);
    expect(calls).toEqual([
      {
        args: ["issue", "edit", "12", "--title", "T2", "--body-file", "-"],
        input: "B2",
      },
      {
        args: ["issue", "close", "593", "--comment", "Folded into #12"],
        input: undefined,
      },
    ]);
  });

  it("records a failed call and runs the next action", () => {
    let n = 0;
    const { gh } = fakeGh(() => {
      if (n++ === 0) throw new Error("HTTP 502");
      return "";
    });
    const results = runActions(gh, [
      { kind: "comment", group: "weekly", issue: 1, body: "x" },
      { kind: "comment", group: "weekly", issue: 2, body: "y" },
    ]);
    expect(results.map((r) => r.ok)).toEqual([false, true]);
  });
});

/** One line of the jobs listing `readJobs` asks `gh api` for. */
const jobLine = (name: string, conclusion: string, steps: [string, string][]) =>
  JSON.stringify({
    name,
    conclusion,
    steps: steps.map(([n, c]) => ({ name: n, conclusion: c })),
  });

describe("readJobs", () => {
  it("asks for every job of the run and keys the sweep jobs by leg", () => {
    const { gh, calls } = fakeGh(() =>
      [
        jobLine("Changed since the last run?", "success", []),
        jobLine("Sweep (chromium-1)", "failure", [[SUMMARY_STEP, "success"]]),
        "not json",
        "",
        jobLine("Sweep (webkit-2)", "cancelled", []),
        jobLine("Report to issues", "success", []),
      ].join("\n"),
    );
    const jobs = readJobs(gh, "o/r", "7");
    expect(calls[0].args.slice(0, 3)).toEqual([
      "api",
      "--paginate",
      "repos/o/r/actions/runs/7/jobs?per_page=100",
    ]);
    expect([...jobs.keys()]).toEqual(["chromium-1", "webkit-2"]);
    expect(jobs.get("chromium-1")).toEqual({
      conclusion: "failure",
      steps: [{ name: SUMMARY_STEP, conclusion: "success" }],
    });
    expect(jobs.get("webkit-2")).toEqual({
      conclusion: "cancelled",
      steps: [],
    });
  });
});

describe("the weekly workflow", () => {
  const yml = readFileSync(
    new URL(
      "../../../../.github/workflows/dox-gates-weekly.yml",
      import.meta.url,
    ),
    "utf8",
  );
  it("names the jobs and steps the report reads", () => {
    expect(yml).toContain("name: Sweep (${{ matrix.leg }})");
    for (const step of [SUMMARY_STEP, UPLOAD_STEP, DOWNLOAD_STEP])
      expect(yml).toContain(`- name: ${step}\n`);
  });

  // Without `if: always()` both steps are skipped whenever the gates fail, which is every night
  // with findings: the check could never pass, and a lost upload would read as could-not-run.
  it("runs the summary check and the upload after the gates fail", () => {
    for (const step of [SUMMARY_STEP, UPLOAD_STEP])
      expect(yml).toMatch(
        new RegExp(`- name: ${step}\\n\\s+if: always\\(\\)\\n`),
      );
  });
});

describe("main", () => {
  const io = (gh: ReturnType<typeof fakeGh>["gh"]) => {
    const out: string[] = [];
    const err: string[] = [];
    return {
      out,
      err,
      io: {
        env,
        gh,
        stdout: (t: string) => out.push(t),
        stderr: (t: string) => err.push(t),
      },
    };
  };

  it("--print plans against the live list and runs no write", () => {
    const { gh, calls } = fakeGh(() => "[]");
    const { out, io: i } = io(gh);
    const file = summaryFile("chromium-1", failing);
    expect(main(["--print", "--dry-run-finding", file], i)).toBe(0);
    expect(calls.map((c) => c.args[0] + " " + c.args[1])).toEqual([
      "issue list",
    ]);
    expect(out.join("")).toContain(
      "open  weekly  Dox gates: 1 failure in 1 group  body",
    );
    expect(out.join("")).toContain(
      "open  dry-run  [dry run] Dox gates: 1 failure in 1 group  body",
    );
    expect(out.join("")).toContain("2 actions planned (not run)");
  });

  it("--offline makes no gh call, treats no issue as open and implies --print", () => {
    const { gh, calls } = fakeGh(() => {
      throw new Error("gh must not run");
    });
    const { out, io: i } = io(gh);
    const file = summaryFile("chromium-1", failing);
    const missing = summaryFile("firefox-1", "not json");
    expect(
      main(["--offline", "--legs", "chromium-1,firefox-1", file, missing], i),
    ).toBe(0);
    expect(calls).toHaveLength(0);
    expect(out.join("")).toContain(
      "open  weekly  Dox gates: 2 failures in 2 groups",
    );
    expect(out.join("")).toContain("planned (not run)");
  });

  it("--offline runs outside GitHub Actions too", () => {
    const { gh, calls } = fakeGh(() => "[]");
    const local = {
      env: { ...env, GITHUB_ACTIONS: "" },
      gh,
      stdout: () => {},
      stderr: () => {},
    };
    expect(main(["--offline", summaryFile("chromium-1", failing)], local)).toBe(
      0,
    );
    expect(calls).toHaveLength(0);
  });

  it("--print shows each action's kind, issue and body length", () => {
    const rows = Array.from({ length: 12 }, (_, i) => ({
      ...failing.rows[0].findings![0],
      page: `/p${i}/`,
    }));
    const many = {
      status: "FAIL",
      rows: [{ ...failing.rows[0], findings: rows }],
    };
    const open = [
      {
        number: 4,
        title: "Dox gates: 3 failures in 1 group",
        body: `${rollingMarker("weekly")}\nold`,
        labels: [{ name: "dox-gate" }],
      },
      {
        number: 5,
        title: "old",
        body: '<!-- dox-gate key="x" -->\nold',
        labels: [{ name: "dox-gate" }],
      },
    ];
    const { gh } = fakeGh(() => JSON.stringify(open));
    const { out, io: i } = io(gh);
    expect(main(["--print", summaryFile("chromium-1", many)], i)).toBe(0);
    expect(out.join("")).toMatch(
      /edit #4 {2}weekly {2}Dox gates: 12 failures in 12 groups {2}body \d+ chars/,
    );
    expect(out.join("")).toMatch(/comment #4 {2}weekly {2}body \d+ chars/);
    expect(out.join("")).toMatch(/close #5 {2}legacy {2}body \d+ chars/);
  });

  it("cuts an oversize finding to fit, so the body is within the limit and filing goes on", () => {
    const { gh, calls } = fakeGh(() => "[]");
    const { io: i } = io(gh);
    const huge = {
      status: "FAIL",
      rows: [
        {
          ...failing.rows[0],
          findings: [
            {
              ...failing.rows[0].findings![0],
              page: `/${"p".repeat(70_000)}/`,
            },
          ],
        },
      ],
    };
    expect(main([summaryFile("chromium-1", huge)], i)).toBe(0);
    const body = created(calls);
    expect(body.length).toBeGreaterThan(0);
    expect(body.length).toBeLessThan(65_536);
  });

  it("files the findings: labels, then the issue, exit 0", () => {
    const { gh, calls } = fakeGh((args) => (args[0] === "label" ? "[]" : "[]"));
    const { io: i } = io(gh);
    expect(main([summaryFile("chromium-1", failing)], i)).toBe(0);
    const verbs = calls.map((c) => c.args.slice(0, 2).join(" "));
    expect(verbs).toEqual([
      "issue list",
      "label list",
      "label create",
      "issue create",
    ]);
    expect(calls.at(-1)!.input!.split("\n")[0]).toBe(rollingMarker("weekly"));
  });

  it("makes no write call when nothing failed", () => {
    const { gh, calls } = fakeGh(() => "[]");
    const { out, io: i } = io(gh);
    expect(
      main([summaryFile("chromium-1", { status: "PASS", rows: [] })], i),
    ).toBe(0);
    expect(calls).toHaveLength(1);
    expect(out.join("")).toContain("0 actions");
  });

  const okFile = () => summaryFile("chromium-1", { status: "PASS", rows: [] });

  it("files a leg named in --legs that has no summary as could-not-run", () => {
    const { gh, calls } = fakeGh(() => "[]");
    const { io: i } = io(gh);
    expect(main(["--legs", "chromium-1,webkit-2", okFile()], i)).toBe(0);
    expect(created(calls)).toContain("could not run the webkit-2 leg");
    expect(created(calls)).not.toContain("the chromium-1 leg");
  });

  it("files a leg that wrote a summary the report never got as not-uploaded", () => {
    const { gh, calls } = fakeGh((args) =>
      args[0] === "api"
        ? jobLine("Sweep (webkit-2)", "failure", [
            ["Gates, every page (shard 2/3)", "failure"],
            [SUMMARY_STEP, "success"],
          ])
        : "[]",
    );
    const { err, io: i } = io(gh);
    expect(main(["--legs", "chromium-1,webkit-2", okFile()], i)).toBe(0);
    expect(calls[0].args[0]).toBe("api");
    expect(created(calls)).toContain("leg findings did not reach the report");
    expect(created(calls)).not.toContain("could not run");
    expect(err).toHaveLength(0);
  });

  it("still files could-not-run when the job list cannot be read, and says so", () => {
    const { gh, calls } = fakeGh((args) => {
      if (args[0] === "api") throw new Error("HTTP 403");
      return "[]";
    });
    const { err, io: i } = io(gh);
    expect(main(["--legs", "webkit-2"], i)).toBe(0);
    expect(created(calls)).toContain("could not run the webkit-2 leg");
    expect(err.join("")).toContain("cannot read the run's jobs: HTTP 403");
  });

  it("reads no job list outside a run", () => {
    const { gh, calls } = fakeGh(() => "[]");
    const out: string[] = [];
    main(["--print", "--legs", "webkit-2"], {
      env: { GITHUB_ACTIONS: "" },
      gh,
      stdout: (t: string) => out.push(t),
      stderr: () => {},
    });
    expect(calls.map((c) => c.args[0])).toEqual(["issue"]);
    expect(out.join("")).toContain("open  weekly  Dox gates: 1 failure");
  });

  it("treats an unreadable summary of a named leg as could-not-run", () => {
    const { gh, calls } = fakeGh(() => "[]");
    const { io: i } = io(gh);
    main(["--legs", "firefox-1", summaryFile("firefox-1", "not json")], i);
    expect(created(calls)).toContain("could not run the firefox-1 leg");
  });

  it("exits 2 with zero gh calls for a mistyped path without --legs", () => {
    const { gh, calls } = fakeGh(() => "[]");
    const { err, io: i } = io(gh);
    expect(main(["/nonexistent.json"], i)).toBe(2);
    expect(main(["--print", "/nonexistent.json"], i)).toBe(2);
    expect(main(["--print", "artifacts/x/missing.json"], i)).toBe(2);
    expect(calls).toHaveLength(0);
    expect(err.join("")).toContain("cannot");
  });

  it("files could-not-run for the one leg that is missing", () => {
    const { gh, calls } = fakeGh(() => "[]");
    const { io: i } = io(gh);
    expect(
      main(
        [
          "--legs",
          "chromium-1,chromium-2",
          okFile(),
          "/gone/chromium-2/summary.json",
        ],
        i,
      ),
    ).toBe(0);
    expect(created(calls)).toContain("could not run the chromium-2 leg");
    expect(created(calls)).not.toContain("the chromium-1 leg");
  });

  it("files one section per leg when every leg is missing, with the glob unexpanded or empty", () => {
    for (const files of [["artifacts/*/summary.json"], []]) {
      const { gh, calls } = fakeGh(() => "[]");
      const { err, io: i } = io(gh);
      expect(main(["--legs", "a-1,b-2,c-3", ...files], i)).toBe(0);
      const text = created(calls);
      for (const leg of ["a-1", "b-2", "c-3"])
        expect(text).toContain(`### Dox weekly could not run the ${leg} leg`);
      expect(
        calls.filter((c) => c.args[0] === "issue" && c.args[1] === "create"),
      ).toHaveLength(1);
      expect(err).toHaveLength(0);
    }
  });

  it("only plans outside GitHub Actions: no --print exits 2 with zero gh calls", () => {
    const { gh, calls } = fakeGh(() => "[]");
    const out: string[] = [];
    const err: string[] = [];
    const local = {
      env: { ...env, GITHUB_ACTIONS: "" },
      gh,
      stdout: (t: string) => out.push(t),
      stderr: (t: string) => err.push(t),
    };
    expect(main([summaryFile("chromium-1", failing)], local)).toBe(2);
    expect(calls).toHaveLength(0);
    expect(err.join("")).toContain(
      "run with --print locally; issues are filed by the weekly workflow",
    );
    expect(main(["--print", summaryFile("chromium-1", failing)], local)).toBe(
      0,
    );
  });

  it("exits 1 when a gh call fails, 2 on usage", () => {
    const { gh } = fakeGh(() => {
      throw new Error("HTTP 403");
    });
    const { err, io: i } = io(gh);
    expect(main([summaryFile("chromium-1", failing)], i)).toBe(1);
    expect(err.join("")).toContain("HTTP 403");
    expect(main([], i)).toBe(2);
  });
});

describe("legOf", () => {
  it("is the folder name, without the artifact prefix", () => {
    expect(legOf("artifacts/chromium-3/summary.json")).toBe("chromium-3");
    expect(legOf("artifacts/dox-gates-webkit-1/summary.json")).toBe("webkit-1");
  });
});
