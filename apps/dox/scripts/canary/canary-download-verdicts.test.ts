import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  main,
  parseArgs,
  parseMap,
  pickArtifacts,
} from "../../../../scripts/canary-download-verdicts.mjs";

/**
 * The rerun-safe verdict download: which artifacts of a run to keep (pure), and the CLI around it
 * with a fake `gh` and a fake `unzip`. Nothing here touches the network. Expected values are
 * written out from the rules of the download, never read back from the script.
 */

type Map = { job: string; artifact: string };
type Job = { name: string; started_at: string | null };
type Artifact = {
  id: number;
  name: string;
  created_at: string;
  expired: boolean;
};

const ORACLE_MAPS: Map[] = [
  { job: "Native Temporal suite (*)", artifact: "native-suite-*" },
  { job: "Temporal polyfill swap (*)", artifact: "temporal-polyfill-swap-*" },
  { job: "Native Temporal oracle", artifact: "temporal-oracle" },
];
const SWEEP_MAPS: Map[] = [
  { job: "Sweep (*)", artifact: "cldr-sweep-verdict-*" },
];

const art = (
  id: number,
  name: string,
  created_at: string,
  expired = false,
): Artifact => ({
  id,
  name,
  created_at,
  expired,
});

describe("pickArtifacts maps job names to artifact names", () => {
  const started = "2026-01-05T06:20:00Z";
  const after = "2026-01-05T06:30:00Z";

  it("keeps one verdict per job of the four-job fixture, sorted by name", () => {
    const jobs: Job[] = [
      "Native Temporal suite (webkit-macos)",
      "Native Temporal suite (webkit)",
      "Temporal polyfill swap (webkit)",
      "Native Temporal oracle",
    ].map((name) => ({ name, started_at: started }));
    const names = [
      "native-suite-webkit-macos-123",
      "native-suite-webkit-123",
      "temporal-polyfill-swap-webkit-123",
      "temporal-oracle-123",
    ];
    const result = pickArtifacts({
      runId: 123,
      maps: ORACLE_MAPS,
      jobs,
      artifacts: names.map((name, i) => art(i + 1, name, after)),
    });
    expect(result.keep.map((k) => k.name)).toEqual([
      "native-suite-webkit-123",
      "native-suite-webkit-macos-123",
      "temporal-oracle-123",
      "temporal-polyfill-swap-webkit-123",
    ]);
    expect(result.skipped).toEqual([]);
  });

  it("maps Sweep (node26-2) to cldr-sweep-verdict-node26-2-123", () => {
    const result = pickArtifacts({
      runId: 123,
      maps: SWEEP_MAPS,
      jobs: [{ name: "Sweep (node26-2)", started_at: started }],
      artifacts: [art(7, "cldr-sweep-verdict-node26-2-123", after)],
    });
    expect(result.keep).toEqual([
      { name: "cldr-sweep-verdict-node26-2-123", id: 7, created_at: after },
    ]);
  });
});

describe("pickArtifacts applies the rerun rule", () => {
  const jobs: Job[] = [
    { name: "Native Temporal oracle", started_at: "2026-01-05T07:00:00Z" },
  ];

  it("keeps the newer of two artifacts under one name, both after the job start", () => {
    const result = pickArtifacts({
      runId: 123,
      maps: ORACLE_MAPS,
      jobs,
      artifacts: [
        art(1, "temporal-oracle-123", "2026-01-05T07:10:00Z"),
        art(2, "temporal-oracle-123", "2026-01-05T07:20:00Z"),
      ],
    });
    expect(result.keep).toEqual([
      {
        name: "temporal-oracle-123",
        id: 2,
        created_at: "2026-01-05T07:20:00Z",
      },
    ]);
  });

  it("skips an upload from before the job started and keeps the one after, saying why", () => {
    const result = pickArtifacts({
      runId: 123,
      maps: ORACLE_MAPS,
      jobs,
      artifacts: [
        art(1, "temporal-oracle-123", "2026-01-05T06:10:00Z"),
        art(2, "temporal-oracle-123", "2026-01-05T07:20:00Z"),
      ],
    });
    expect(result.keep.map((k) => k.id)).toEqual([2]);
    expect(result.skipped).toEqual([
      {
        name: "temporal-oracle-123",
        id: 1,
        why: "uploaded 2026-01-05T06:10:00Z before its job started at 2026-01-05T07:00:00Z",
      },
    ]);
  });

  it("leaves a rerun leg that uploaded nothing with no verdict", () => {
    const result = pickArtifacts({
      runId: 123,
      maps: ORACLE_MAPS,
      jobs,
      artifacts: [art(1, "temporal-oracle-123", "2026-01-05T06:10:00Z")],
    });
    expect(result.keep).toEqual([]);
    expect(result.skipped).toHaveLength(1);
  });

  it("keeps the artifact of a job that was not rerun (started before both uploads)", () => {
    const result = pickArtifacts({
      runId: 123,
      maps: ORACLE_MAPS,
      jobs: [
        { name: "Native Temporal oracle", started_at: "2026-01-05T05:00:00Z" },
      ],
      artifacts: [art(1, "temporal-oracle-123", "2026-01-05T05:30:00Z")],
    });
    expect(result.keep.map((k) => k.id)).toEqual([1]);
    expect(result.skipped).toEqual([]);
  });

  it("with an empty job list takes the newest per name and reports the jobs unknown", () => {
    const result = pickArtifacts({
      runId: 123,
      maps: ORACLE_MAPS,
      jobs: [],
      artifacts: [
        art(1, "temporal-oracle-123", "2026-01-05T06:10:00Z"),
        art(2, "temporal-oracle-123", "2026-01-05T07:20:00Z"),
      ],
    });
    expect(result.keep.map((k) => k.id)).toEqual([2]);
    expect(result.skipped).toEqual([]);
    expect(result.jobsKnown).toBe(false);
  });

  it("keeps an artifact created at the very second its job started", () => {
    const result = pickArtifacts({
      runId: 123,
      maps: ORACLE_MAPS,
      jobs,
      artifacts: [art(1, "temporal-oracle-123", "2026-01-05T07:00:00Z")],
    });
    expect(result.keep.map((k) => k.id)).toEqual([1]);
    expect(result.skipped).toEqual([]);
  });

  it("keeps the newest of two artifacts under one name when the newer is listed first", () => {
    const result = pickArtifacts({
      runId: 123,
      maps: ORACLE_MAPS,
      jobs,
      artifacts: [
        art(2, "temporal-oracle-123", "2026-01-05T07:20:00Z"),
        art(1, "temporal-oracle-123", "2026-01-05T07:10:00Z"),
      ],
    });
    expect(result.keep.map((k) => k.id)).toEqual([2]);
  });

  it("skips a stale upload of a matrix leg through its starred map, leaving the other leg's", () => {
    const result = pickArtifacts({
      runId: 123,
      maps: SWEEP_MAPS,
      jobs: [
        { name: "Sweep (node22-1)", started_at: "2026-01-05T07:00:00Z" },
        { name: "Sweep (node24-1)", started_at: "2026-01-05T05:00:00Z" },
      ],
      artifacts: [
        art(1, "cldr-sweep-verdict-node22-1-123", "2026-01-05T06:00:00Z"),
        art(2, "cldr-sweep-verdict-node24-1-123", "2026-01-05T06:00:00Z"),
      ],
    });
    expect(result.keep.map((k) => k.name)).toEqual([
      "cldr-sweep-verdict-node24-1-123",
    ]);
    expect(result.skipped.map((k) => k.name)).toEqual([
      "cldr-sweep-verdict-node22-1-123",
    ]);
  });

  it("lists the skipped artifacts sorted by name", () => {
    const result = pickArtifacts({
      runId: 123,
      maps: SWEEP_MAPS,
      jobs: [
        { name: "Sweep (node22-1)", started_at: "2026-01-05T07:00:00Z" },
        { name: "Sweep (node24-1)", started_at: "2026-01-05T07:00:00Z" },
      ],
      artifacts: [
        art(2, "cldr-sweep-verdict-node24-1-123", "2026-01-05T06:00:00Z"),
        art(1, "cldr-sweep-verdict-node22-1-123", "2026-01-05T06:00:00Z"),
      ],
    });
    expect(result.skipped.map((k) => k.id)).toEqual([1, 2]);
  });

  it("does not apply the rule to a job with no start time", () => {
    const result = pickArtifacts({
      runId: 123,
      maps: ORACLE_MAPS,
      jobs: [{ name: "Native Temporal oracle", started_at: null }],
      artifacts: [art(1, "temporal-oracle-123", "2026-01-05T06:10:00Z")],
    });
    expect(result.keep.map((k) => k.id)).toEqual([1]);
  });
});

describe("pickArtifacts leaves out what the maps do not name", () => {
  it.each([
    {
      label: "expired",
      artifact: art(1, "temporal-oracle-123", "2026-01-05T07:00:00Z", true),
      maps: ORACLE_MAPS,
    },
    {
      label: "another run",
      artifact: art(1, "temporal-oracle-124", "2026-01-05T07:00:00Z"),
      maps: ORACLE_MAPS,
    },
    {
      label: "unmapped reports name",
      artifact: art(1, "native-suite-webkit-reports", "2026-01-05T07:00:00Z"),
      maps: ORACLE_MAPS,
    },
    {
      label: "a longer name than the exact map names",
      artifact: art(1, "temporal-oracle-extra-123", "2026-01-05T07:00:00Z"),
      maps: ORACLE_MAPS,
    },
    {
      label: "a name the suffix of a starred map does not fit",
      artifact: art(1, "ab-123", "2026-01-05T07:00:00Z"),
      maps: [{ job: "J *", artifact: "ab*b" }],
    },
    {
      label: "a name that fits the prefix but not the suffix of a starred map",
      artifact: art(1, "a-b-q-123", "2026-01-05T07:00:00Z"),
      maps: [{ job: "J *", artifact: "a-*-z" }],
    },
    {
      label: "unmapped range report under the sweep map",
      artifact: art(1, "cldr-sweep-node22-1-123", "2026-01-05T07:00:00Z"),
      maps: SWEEP_MAPS,
    },
  ])("$label: $artifact.name is not kept", ({ artifact, maps }) => {
    const result = pickArtifacts({
      runId: 123,
      maps,
      jobs: [],
      artifacts: [artifact],
    });
    expect(result.keep).toEqual([]);
  });
});

describe("parseArgs", () => {
  it("defaults the download folder to artifacts", () => {
    expect(
      parseArgs(["--run", "123", "--attempt", "2", "--map", "A=b"]),
    ).toEqual({
      runId: "123",
      attempt: "2",
      maps: [{ job: "A", artifact: "b" }],
      dir: "artifacts",
    });
  });
});

describe("parseArgs usage errors", () => {
  it("a flag with no value is an error", () => {
    expect(
      parseArgs(["--run", "123", "--attempt", "1", "--map", "A=b", "--dir"]),
    ).toEqual({
      error: "--dir needs a value",
    });
  });
});

describe("parseMap", () => {
  it.each([
    { text: "=b", ok: false },
    { text: "A=", ok: false },
    { text: "no equals sign", ok: false },
    { text: "A (*)*=b-*", ok: false },
    { text: "A (*)=b-*-*", ok: false },
    { text: "A (*)=b", ok: false },
    { text: "A=b-*", ok: false },
    { text: "A (*)=b-*", ok: true },
    { text: "A=b", ok: true },
  ])("'$text' is accepted: $ok", ({ text, ok }) => {
    expect(parseMap(text) !== null).toBe(ok);
  });
});

describe("main", () => {
  const dirs: string[] = [];
  afterAll(() =>
    dirs.forEach((d) => rmSync(d, { recursive: true, force: true })),
  );

  const jobPages = [
    '{"name":"Native Temporal oracle","started_at":"2026-01-05T07:00:00Z"}\n',
    '{"name":"Native Temporal suite (webkit)","started_at":"2026-01-05T07:00:00Z"}\n',
  ].join("");
  const artifactPages = [
    '{"id":1,"name":"temporal-oracle-123","created_at":"2026-01-05T06:00:00Z","expired":false}',
    '{"id":2,"name":"temporal-oracle-123","created_at":"2026-01-05T07:30:00Z","expired":false}',
    '{"id":3,"name":"native-suite-webkit-123","created_at":"2026-01-05T07:31:00Z","expired":false}',
    '{"id":4,"name":"native-suite-webkit-reports","created_at":"2026-01-05T07:31:00Z","expired":false}',
    "",
  ].join("\n");
  const zipBytes = Buffer.from([
    0x50, 0x4b, 0x03, 0x04, 0xff, 0x00, 0xfe, 0x80,
  ]);

  function run(
    argv: string[],
    opts: { jobsFail?: boolean; env?: Record<string, string> } = {},
  ) {
    const dir = mkdtempSync(join(tmpdir(), "verdict-test-"));
    dirs.push(dir);
    const calls: string[][] = [];
    const unzipped: { bytes: Buffer; dir: string }[] = [];
    let out = "";
    let err = "";
    const code = main([...argv, "--dir", dir], {
      env: opts.env ?? { GITHUB_REPOSITORY: "o/r" },
      gh: (args: string[], options?: { binary?: boolean }) => {
        calls.push(args);
        if (args.some((a) => a.includes("/jobs?"))) {
          if (opts.jobsFail) throw new Error("boom");
          return jobPages;
        }
        if (args.some((a) => a.endsWith("/zip"))) {
          expect(options?.binary).toBe(true);
          return zipBytes;
        }
        return artifactPages;
      },
      unzip: (zip: string, to: string) => {
        unzipped.push({ bytes: readFileSync(zip), dir: to });
      },
      stdout: (t: string) => (out += t),
      stderr: (t: string) => (err += t),
    });
    return { code, calls, unzipped, out, err, dir };
  }

  const base = [
    "--run",
    "123",
    "--attempt",
    "2",
    "--map",
    "Native Temporal suite (*)=native-suite-*",
    "--map",
    "Native Temporal oracle=temporal-oracle",
  ];

  it("lists jobs and artifacts of the attempt, then downloads each kept artifact as raw bytes", () => {
    const r = run(base);
    expect(r.code).toBe(0);
    expect(r.calls[0]).toEqual([
      "api",
      "--paginate",
      "repos/o/r/actions/runs/123/attempts/2/jobs?per_page=100",
      "--jq",
      ".jobs[]",
    ]);
    expect(r.calls[1]).toEqual([
      "api",
      "--paginate",
      "repos/o/r/actions/runs/123/artifacts?per_page=100",
      "--jq",
      ".artifacts[]",
    ]);
    expect(r.calls.slice(2)).toEqual([
      ["api", "repos/o/r/actions/artifacts/3/zip"],
      ["api", "repos/o/r/actions/artifacts/2/zip"],
    ]);
    expect(r.unzipped).toEqual([
      { bytes: zipBytes, dir: r.dir },
      { bytes: zipBytes, dir: r.dir },
    ]);
    expect(r.out).toBe(
      "native-suite-webkit-123: artifact 3, uploaded 2026-01-05T07:31:00Z\n" +
        "temporal-oracle-123: artifact 2, uploaded 2026-01-05T07:30:00Z\n",
    );
    expect(r.err).toBe(
      "temporal-oracle-123: artifact 1, uploaded 2026-01-05T06:00:00Z before its job started at 2026-01-05T07:00:00Z, skipped\n",
    );
  });

  it("says the job list is unavailable when it cannot be fetched, and still downloads", () => {
    const r = run(base, { jobsFail: true });
    expect(r.code).toBe(0);
    expect(r.err).toContain(
      "attempt 2 job list unavailable: newest artifact per name\n",
    );
    expect(r.out).toContain("temporal-oracle-123: artifact 2");
  });

  it("exits 0 and logs when a download fails", () => {
    const dir = mkdtempSync(join(tmpdir(), "verdict-test-"));
    dirs.push(dir);
    let err = "";
    const code = main([...base, "--dir", dir], {
      env: { GITHUB_REPOSITORY: "o/r" },
      gh: (args: string[]) => {
        if (args.some((a) => a.endsWith("/zip"))) throw new Error("gone");
        return args.some((a) => a.includes("/jobs?")) ? "" : artifactPages;
      },
      unzip: () => undefined,
      stdout: () => undefined,
      stderr: (t: string) => (err += t),
    });
    expect(code).toBe(0);
    expect(err).toContain("native-suite-webkit-123 failed: gone");
  });

  it("exits 2 without calling gh when GITHUB_REPOSITORY is not set", () => {
    const r = run(base, { env: {} });
    expect(r.code).toBe(2);
    expect(r.calls).toEqual([]);
  });

  it("exits 0, says so and downloads nothing when the artifact list cannot be fetched", () => {
    const dir = mkdtempSync(join(tmpdir(), "verdict-test-"));
    dirs.push(dir);
    const calls: string[][] = [];
    let err = "";
    const code = main([...base, "--dir", dir], {
      env: { GITHUB_REPOSITORY: "o/r" },
      gh: (args: string[]) => {
        calls.push(args);
        if (args.some((a) => a.includes("/artifacts?")))
          throw new Error("rate limited");
        return "";
      },
      unzip: () => undefined,
      stdout: () => undefined,
      stderr: (t: string) => (err += t),
    });
    expect(code).toBe(0);
    expect(err).toContain("artifact list failed: rate limited");
    expect(calls.some((a) => a.some((x) => x.endsWith("/zip")))).toBe(false);
  });

  it.each([
    {
      label: "a --map with no =",
      argv: ["--run", "123", "--attempt", "1", "--map", "nothing"],
    },
    {
      label: "two * on the job side",
      argv: ["--run", "123", "--attempt", "1", "--map", "A (*)(*)=b-*"],
    },
    {
      label: "two * on the artifact side",
      argv: ["--run", "123", "--attempt", "1", "--map", "A (*)=b-*-*"],
    },
    {
      label: "a --run that is not a number",
      argv: ["--run", "abc", "--attempt", "1", "--map", "A=b"],
    },
    {
      label: "an --attempt that is not a number",
      argv: ["--run", "123", "--attempt", "x", "--map", "A=b"],
    },
    {
      label: "an unknown option",
      argv: ["--run", "123", "--attempt", "1", "--map", "A=b", "--bogus", "1"],
    },
    { label: "no --map", argv: ["--run", "123", "--attempt", "1"] },
    { label: "no --run", argv: ["--attempt", "1", "--map", "A=b"] },
  ])("exits 2 on a usage error: $label", ({ argv }) => {
    const r = run(argv);
    expect(r.code).toBe(2);
    expect(r.calls).toEqual([]);
  });
});
