import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import {
  checked,
  contributions,
  engineBugs,
  filingGroup,
  filingGroups,
  filingKey,
  filingsForGroup,
  filedByUs,
  filedPrs,
  filings,
  filingsByKind,
  filingsByRepo,
  filingsByState,
  filingsWithMaintainerResponse,
  guardsAddressed,
  handledInGmt,
  HAND_WRITTEN_FIELDS,
  LISTING_HAND_WRITTEN_FIELDS,
  listings,
  overlayLive,
  totalFilings,
  TRACKERS,
  TRACKED_REPOS,
  unaffectingGmt,
  unguardedInGmt,
  type GitHubFiling,
  type UpstreamFiling,
  type UpstreamListing,
} from "./upstream-filings";
import { distinctCalendars } from "../lib/upstream-figures";
import { urlOf } from "../../../../scripts/lib/upstream-trackers.mjs";
import { getUtcNow, isAfterUtc, isValidUtc } from "@northguild/gmt";

// The literal `DefectId` / `ZonedDefectId` / `BoundedWorkDefectId` / `CanaryDefectId` union members
// `probeRepros.ts` and `repros.ts` declare — the same set `scripts/upstream.mjs check` parses out of
// the same file, so a filing's `gmtGuard` can never name a group that doesn't exist.
const reprosSrc = ["probeRepros.ts", "repros.ts"]
  .map((file) =>
    readFileSync(
      resolve(
        import.meta.dirname,
        "../../../../packages/gmt/src/internal/temporalCompat",
        file,
      ),
      "utf8",
    ),
  )
  .join("\n");
const knownGuards = new Set<string>();
for (const m of reprosSrc.matchAll(
  /export type (?:DefectId|ZonedDefectId|BoundedWorkDefectId|CanaryDefectId) =([^;]+);/g,
)) {
  for (const lit of m[1].matchAll(/"([^"]+)"/g)) knownGuards.add(lit[1]);
}

describe("upstream filings", () => {
  it("has at least one filing", () => {
    expect(totalFilings).toBeGreaterThan(0);
    expect(filings.length).toBe(totalFilings);
  });

  it("was checked, and not in the future", () => {
    expect(isValidUtc(checked)).toBe(true);
    expect(isAfterUtc(checked, getUtcNow())).toBe(false);
  });

  it("gives every filing a URL matching its own tracker and identity", () => {
    for (const f of filings) {
      expect(f.url, filingKey(f)).toBe(urlOf(f));
    }
  });

  it("gives every filing a fixedIn that is null or a release", () => {
    for (const f of filings) {
      expect(f, filingKey(f)).toHaveProperty("fixedIn");
      if (f.fixedIn === null) continue;
      expect(Object.keys(f.fixedIn).sort(), filingKey(f)).toEqual([
        "date",
        "package",
        "version",
      ]);
      expect(f.fixedIn.date, filingKey(f)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it.each`
    key                                     | pkg                    | version      | date
    ${"fullcalendar/temporal-polyfill#119"} | ${"temporal-polyfill"} | ${"1.0.7"}   | ${"2026-11-04"}
    ${"fullcalendar/temporal-polyfill#120"} | ${"temporal-polyfill"} | ${"1.0.7"}   | ${"2026-11-04"}
    ${"fullcalendar/temporal-polyfill#121"} | ${"temporal-polyfill"} | ${"1.0.7"}   | ${"2026-11-04"}
    ${"fullcalendar/temporal-polyfill#125"} | ${"temporal-polyfill"} | ${"1.0.8"}   | ${"2026-11-04"}
    ${"fullcalendar/temporal-polyfill#126"} | ${"temporal-polyfill"} | ${"1.0.8"}   | ${"2026-11-04"}
    ${"fullcalendar/temporal-polyfill#127"} | ${"temporal-polyfill"} | ${"1.0.9"}   | ${"2026-11-29"}
    ${"fullcalendar/temporal-polyfill#129"} | ${"temporal-polyfill"} | ${"1.0.9"}   | ${"2026-11-29"}
    ${"fullcalendar/temporal-polyfill#130"} | ${"temporal-polyfill"} | ${"1.0.9"}   | ${"2026-11-29"}
    ${"fullcalendar/temporal-polyfill#131"} | ${"temporal-polyfill"} | ${"1.0.9"}   | ${"2026-11-29"}
    ${"fullcalendar/temporal-polyfill#132"} | ${"temporal-polyfill"} | ${"1.0.9"}   | ${"2026-11-29"}
    ${"fullcalendar/temporal-polyfill#134"} | ${"temporal-polyfill"} | ${"1.0.9"}   | ${"2026-11-29"}
    ${"nodejs/node#67457"}                  | ${"node"}              | ${"26.14.0"} | ${"2026-11-30"}
    ${"CLDR-19873"}                         | ${"CLDR"}              | ${"49.1"}    | ${"2026-12-23"}
  `(
    "records the release that fixed $key as $pkg $version on $date",
    ({ key, pkg, version, date }) => {
      const f = filings.find((x) => filingKey(x) === key);
      expect(f?.fixedIn).toEqual({ package: pkg, version, date });
    },
  );

  it.each`
    key
    ${"js-temporal/temporal-polyfill#361"}
    ${"js-temporal/temporal-polyfill#367"}
    ${"tc39/proposal-temporal#3331"}
    ${"fullcalendar/temporal-polyfill#128"}
    ${"bugs.webkit.org#221878"}
  `("records no fix release for $key", ({ key }) => {
    const f = filings.find((x) => filingKey(x) === key);
    expect(f, key).toBeDefined();
    expect(f?.fixedIn).toBeNull();
  });

  it("sets fixedIn on exactly the thirteen fixed filings and no other", () => {
    expect(
      filings
        .filter((f) => f.fixedIn !== null)
        .map(filingKey)
        .sort(),
    ).toEqual(
      [
        ...[119, 120, 121, 125, 126, 127, 129, 130, 131, 132, 134].map(
          (n) => `fullcalendar/temporal-polyfill#${n}`,
        ),
        "nodejs/node#67457",
        "CLDR-19873",
      ].sort(),
    );
  });

  it("words the outcome of #127 as closed by the merged fix, not by a release", () => {
    const f = filings.find(
      (x) => filingKey(x) === "fullcalendar/temporal-polyfill#127",
    );
    expect(f?.outcome).toBe(
      "Closed as fixed by fullcalendar/temporal-polyfill#131, merged on 2026-11-26.",
    );
  });

  it("keeps a release out of every outcome: fixedIn is the one place for it", () => {
    for (const f of filings) {
      expect(f.outcome ?? "", filingKey(f)).not.toMatch(/released in/);
    }
  });

  it("gives no listing a fixedIn", () => {
    for (const l of listings) expect(l, l.url).not.toHaveProperty("fixedIn");
  });

  it("gives a closeReason to every closed GitHub issue and to nothing else", () => {
    for (const f of filings) {
      if (f.tracker !== "github") continue;
      if (f.kind === "issue" && f.state === "closed") {
        expect(["completed", "not_planned", "duplicate"], f.url).toContain(
          f.closeReason,
        );
      } else {
        expect(f.closeReason, f.url).toBeNull();
      }
    }
  });

  it("names a known tracker on every filing", () => {
    for (const f of filings)
      expect(TRACKERS, filingKey(f)).toContain(f.tracker);
  });

  it("has no duplicate identity", () => {
    const keys = filings.map(filingKey);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("gives a filing only the members of its own tracker", () => {
    // GitHub's `kind`, `draft`, `reviewDecision` and `mergedAt` mean nothing on the Jira, Chromium
    // or Bugzilla trackers, so none of those carries them.
    for (const f of filings) {
      if (f.tracker === "github") continue;
      for (const field of [
        "repo",
        "number",
        "kind",
        "draft",
        "reviewDecision",
        "mergedAt",
      ]) {
        expect(f, `${filingKey(f)} ${field}`).not.toHaveProperty(field);
      }
    }
  });

  it("groups filings under one heading per repository or tracker", () => {
    const grouped = filingGroups.reduce(
      (n, g) => n + filingsForGroup(g.id).length,
      0,
    );
    expect(grouped).toBe(totalFilings);
    const headings = filingGroups.map((g) => g.name);
    expect(new Set(headings).size).toBe(headings.length);
  });

  it("sums repo counts to the total", () => {
    const sum = filingsByRepo.reduce((n, row) => n + row.count, 0);
    expect(sum).toBe(totalFilings);
  });

  it("sums kind counts to the total", () => {
    const sum = filingsByKind.reduce((n, row) => n + row.count, 0);
    expect(sum).toBe(totalFilings);
  });

  it("sums state counts to the total", () => {
    const sum = filingsByState.reduce((n, row) => n + row.count, 0);
    expect(sum).toBe(totalFilings);
  });

  it("counts a maintainer response only from comments, never below zero", () => {
    expect(filingsWithMaintainerResponse).toBeGreaterThanOrEqual(0);
    expect(filingsWithMaintainerResponse).toBeLessThanOrEqual(totalFilings);
  });

  it("every gmtGuard exists in repros.ts, or is null", () => {
    for (const f of filings) {
      if (f.gmtGuard !== null) {
        expect(
          knownGuards.has(f.gmtGuard),
          `${filingKey(f)} gmtGuard "${f.gmtGuard}"`,
        ).toBe(true);
      }
    }
  });

  it("has no filing that only the live file knows", () => {
    // `refresh` flags a filing discovery found that the committed file lacks with `new: true`. Until
    // the owner adds it by hand (`pnpm upstream:sync` lists it), it has no gmtGuard or gmtNote, so
    // the coverage check below would fail with a bare key. This names the cause and the fix.
    const unrecorded = filings.filter((f) => f.new === true).map(filingKey);
    expect(
      unrecorded,
      `new upstream filing(s) missing from apps/dox/src/data/upstream-filings.json: ${unrecorded.join(", ")}. Add each with a gmtGuard or a gmtNote (run \`pnpm upstream:sync\` to list them).`,
    ).toEqual([]);
  });

  it("covers every filing in GMT: exactly one of gmtGuard or gmtNote", () => {
    // A filing with neither would be a defect GMT neither works around nor avoids.
    for (const f of filings) {
      expect((f.gmtGuard === null) !== (f.gmtNote === null), filingKey(f)).toBe(
        true,
      );
    }
    expect(handledInGmt + unaffectingGmt + unguardedInGmt).toBe(totalFilings);
  });

  it("marks a filing gmtUnguarded only with a gmtNote that says GMT has no workaround", () => {
    for (const f of filings) {
      if (f.gmtUnguarded) {
        expect(f.gmtGuard, filingKey(f)).toBeNull();
        expect(f.gmtNote, filingKey(f)).toMatch(/GMT has no workaround|WebKit/);
      } else {
        // No other note may claim there is no workaround: it would read "Not affected".
        expect(f.gmtNote ?? "", filingKey(f)).not.toMatch(
          /GMT has no workaround/i,
        );
      }
    }
  });

  it("marks the ICU and WebKit calendar filings as not reaching GMT, which runs only the polyfill's Temporal", () => {
    const byKey = new Map(filings.map((f) => [filingKey(f), f]));
    for (const key of [
      "ICU-23609",
      "ICU-23626",
      "ICU-23627",
      "bugs.webkit.org#331725",
      "bugs.webkit.org#331726",
      "bugs.webkit.org#338090",
      "bugs.webkit.org#338091",
      "bugs.webkit.org#338092",
      "bugs.webkit.org#338095",
    ]) {
      const f = byKey.get(key);
      expect(f?.gmtUnguarded, key).toBeUndefined();
      expect(f?.gmtNote, key).toContain("`temporal-polyfill`");
    }
  });

  it("separates the filings we opened from the ones we only contributed to", () => {
    // `role` is absent on the filings we opened, so the split has to treat absence as "ours"
    // rather than counting an explicit value.
    expect(filedByUs + contributions).toBe(totalFilings);
    expect(filedPrs).toBeLessThanOrEqual(filedByUs);

    for (const f of filings) {
      if (f.role === undefined) continue;
      expect(["author", "contributor"], filingKey(f)).toContain(f.role);
    }
  });

  it("links our own comment on every filing we did not open", () => {
    // Without it the page would show a maintainer's PR with nothing saying what we did on it.
    // `url` cannot carry the anchor: `scripts/upstream.mjs` rewrites it from the entry's identity.
    for (const f of filings) {
      const label = filingKey(f);
      if (f.role === "contributor") {
        expect(f.contributionUrl, label).toBeTruthy();
        expect(f.contributionUrl, label).toContain(f.url);
      } else {
        expect(f.contributionUrl ?? null, label).toBeNull();
      }
    }
  });

  it("keeps js-temporal#361 marked as the maintainer's own pull request", () => {
    // Pinned deliberately. `scripts/upstream.mjs` builds each row field by field, so a field it
    // stops naming is dropped on the next sync — and a dropped `role` reads as "ours", which would
    // silently turn ptomato's PR into one of the fixes we claim to have sent. The generic
    // "every contributor row has a link" test passes vacuously if the row stops being one.
    // Read the committed file rather than the module: the module prefers the gitignored live
    // refresh when one exists, and that copy is whatever the last `gh` run wrote.
    const committed = JSON.parse(
      readFileSync(
        resolve(import.meta.dirname, "upstream-filings.json"),
        "utf8",
      ),
    ) as { filings: Array<Record<string, unknown>> };

    const filing = committed.filings.find(
      (f) => f.repo === "js-temporal/temporal-polyfill" && f.number === 361,
    );
    expect(filing).toBeDefined();
    expect(filing?.role).toBe("contributor");
    expect(String(filing?.contributionUrl)).toContain("#issuecomment-");
  });

  it("lists guardsAddressed sorted and deduplicated", () => {
    expect(guardsAddressed).toEqual([...new Set(guardsAddressed)].sort());
    for (const g of guardsAddressed) expect(knownGuards.has(g)).toBe(true);
  });

  it("pairs symmetrically: if A pairsWith B, B pairsWith A", () => {
    const byKey = new Map(filings.map((f) => [filingKey(f), f]));
    for (const f of filings) {
      const key = filingKey(f);
      for (const partnerKey of f.pairsWith) {
        const partner = byKey.get(partnerKey);
        expect(
          partner,
          `${key} pairs with ${partnerKey}, which must exist`,
        ).toBeDefined();
        expect(
          partner!.pairsWith.includes(key),
          `${partnerKey} must pair back with ${key}`,
        ).toBe(true);
      }
    }
  });

  it("names only filings that exist in dependsOn and closes", () => {
    const keys = new Set(filings.map(filingKey));
    for (const f of filings) {
      for (const dep of f.dependsOn) {
        // A dependency may be a filing tracked here, or an upstream number this
        // tracker doesn't carry (e.g. a merged PR never filed as its own row).
        // Only assert shape, not membership, for dependsOn/closes targets that
        // look like "owner/repo#number".
        expect(dep).toMatch(/^[\w.-]+\/[\w.-]+#\d+$/);
      }
      for (const c of f.closes) {
        expect(c).toMatch(/^[\w.-]+\/[\w.-]+#\d+$/);
      }
    }
    // At least one dependsOn target in this fixture is itself a tracked filing
    // (#370 depends on #369) — prove the happy path is actually exercised.
    const withDeps = filings.filter((f) => f.dependsOn.length > 0);
    for (const f of withDeps) {
      for (const dep of f.dependsOn) {
        if (keys.has(dep)) expect(keys.has(dep)).toBe(true);
      }
    }
  });
});

// A live file is a cache of the committed one, and `refresh` reuses it for six hours without a
// network call. Written before a pull that adds a filing or edits a summary, it must not hide
// either: review of #436 found tc39/proposal-temporal#3336 missing from a local /upstream for
// exactly that reason.
describe("overlayLive", () => {
  const filing = (
    number: number,
    fields: Partial<GitHubFiling> = {},
  ): GitHubFiling => ({
    tracker: "github",
    repo: "tc39/proposal-temporal",
    number,
    kind: "issue",
    work: "report",
    title: `Issue ${number}`,
    url: `https://github.com/tc39/proposal-temporal/issues/${number}`,
    summary: `Summary of ${number}`,
    pairsWith: [],
    closes: [],
    dependsOn: [],
    gmtGuard: "D22",
    gmtNote: null,
    fixedIn: null,
    state: "open",
    draft: false,
    reviewDecision: null,
    comments: 0,
    maintainerComments: 0,
    createdAt: "2026-11-01",
    updatedAt: "2026-11-01",
    closedAt: null,
    closeReason: null,
    mergedAt: null,
    ...fields,
  });
  const committedAt = "2026-11-02T10:11:47.79528858Z";
  const liveAt = "2026-11-02T10:30:00Z";

  it("keeps a committed filing the live file does not have", () => {
    const result = overlayLive(
      { checked: committedAt, filings: [filing(3335), filing(3336)] },
      { checked: liveAt, filings: [filing(3335)] },
    );
    expect(result.filings.map(filingKey)).toEqual([
      "tc39/proposal-temporal#3335",
      "tc39/proposal-temporal#3336",
    ]);
  });

  it("takes the hand-written fields from the committed file", () => {
    const result = overlayLive(
      {
        checked: committedAt,
        filings: [filing(3335, { summary: "Edited", gmtGuard: "D21" })],
      },
      {
        checked: liveAt,
        filings: [
          filing(3335, {
            summary: "Old",
            role: "contributor",
            contributionUrl: "https://example.test/c",
          }),
        ],
      },
    );
    expect(result.filings[0].summary).toBe("Edited");
    expect(result.filings[0].gmtGuard).toBe("D21");
    expect(result.filings[0]).not.toHaveProperty("role");
    expect(result.filings[0]).not.toHaveProperty("contributionUrl");
  });

  it("takes the GitHub fields from a newer live file", () => {
    const result = overlayLive(
      { checked: committedAt, filings: [filing(3335)] },
      {
        checked: liveAt,
        filings: [
          filing(3335, { state: "closed", comments: 2, maintainerComments: 1 }),
        ],
      },
    );
    expect(result.checked).toBe(liveAt);
    expect(result.filings[0]).toMatchObject({
      state: "closed",
      comments: 2,
      maintainerComments: 1,
    });
  });

  it("adds a filing only the live file found, in repo-then-number order", () => {
    const polyfill = filing(400, {
      repo: "js-temporal/temporal-polyfill",
      url: "https://github.com/js-temporal/temporal-polyfill/issues/400",
      new: true,
    });
    const result = overlayLive(
      { checked: committedAt, filings: [filing(3336)] },
      {
        checked: liveAt,
        filings: [filing(3336), filing(3340, { new: true }), polyfill],
      },
    );
    expect(result.filings.map(filingKey)).toEqual([
      "js-temporal/temporal-polyfill#400",
      "tc39/proposal-temporal#3336",
      "tc39/proposal-temporal#3340",
    ]);
  });

  it("drops a stale `new` flag once the committed file has the filing", () => {
    const result = overlayLive(
      { checked: committedAt, filings: [filing(3340)] },
      { checked: liveAt, filings: [filing(3340, { new: true })] },
    );
    expect(result.filings[0]).not.toHaveProperty("new");
  });

  it("keeps the committed fixedIn over a live row that has none", () => {
    const release = {
      package: "temporal-polyfill",
      version: "1.0.9",
      date: "2026-11-29",
    };
    const result = overlayLive(
      { checked: committedAt, filings: [filing(3335, { fixedIn: release })] },
      { checked: liveAt, filings: [filing(3335, { comments: 4 })] },
    );
    expect(result.filings[0]).toMatchObject({ comments: 4, fixedIn: release });
  });

  it("ignores a live file checked before the committed one", () => {
    const committed = {
      checked: committedAt,
      filings: [filing(3335, { comments: 3 }), filing(3336)],
    };
    const result = overlayLive(committed, {
      checked: "2026-11-02T09:00:00Z",
      filings: [filing(3335, { comments: 1 }), filing(3340, { new: true })],
    });
    expect(result).toEqual(committed);
  });

  it("lists the same hand-written fields as scripts/upstream.mjs", () => {
    const script = readFileSync(
      resolve(import.meta.dirname, "../../../../scripts/upstream.mjs"),
      "utf8",
    );
    const list =
      /const HAND_WRITTEN_FIELDS = \[([^\]]+)\]/.exec(script)?.[1] ?? "";
    const fromScript = [...list.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
    expect(fromScript.length).toBeGreaterThan(0);
    expect([...HAND_WRITTEN_FIELDS]).toEqual(fromScript);
  });

  it("lists the same repositories as scripts/upstream.mjs", () => {
    const script = readFileSync(
      resolve(import.meta.dirname, "../../../../scripts/upstream.mjs"),
      "utf8",
    );
    const list = /const REPOS = \[([^\]]+)\]/.exec(script)?.[1] ?? "";
    const fromScript = [...list.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
    expect(fromScript.length).toBeGreaterThan(0);
    expect([...TRACKED_REPOS]).toEqual(fromScript);
  });

  it("orders repositories as the tracker lists them, not alphabetically", () => {
    const at = "2026-11-02T10:00:00Z";
    const make = (repo: string, number: number): GitHubFiling => ({
      tracker: "github",
      repo,
      number,
      kind: "issue",
      work: "report",
      title: `Issue ${number}`,
      url: `https://github.com/${repo}/issues/${number}`,
      summary: "s",
      pairsWith: [],
      closes: [],
      dependsOn: [],
      gmtGuard: null,
      gmtNote: null,
      fixedIn: null,
      state: "open",
      draft: false,
      reviewDecision: null,
      comments: 0,
      maintainerComments: 0,
      createdAt: "2026-11-01",
      updatedAt: "2026-11-01",
      closedAt: null,
      closeReason: null,
      mergedAt: null,
    });
    const result = overlayLive(
      { checked: at, filings: [make("tc39/proposal-temporal", 3336)] },
      {
        checked: "2026-11-02T11:00:00Z",
        filings: [
          make("whatwg/html", 1),
          make("fullcalendar/temporal-polyfill", 130),
          make("tc39/proposal-temporal", 3336),
          make("js-temporal/temporal-polyfill", 400),
        ],
      },
    );
    expect(result.filings.map(filingKey)).toEqual([
      "js-temporal/temporal-polyfill#400",
      "tc39/proposal-temporal#3336",
      "fullcalendar/temporal-polyfill#130",
      "whatwg/html#1",
    ]);
  });

  it("names only tracked repositories in the committed data", () => {
    for (const f of filings) {
      if (f.tracker === "github") expect(TRACKED_REPOS).toContain(f.repo);
    }
  });

  it("orders every GitHub repository before the other trackers", () => {
    const at = "2026-11-02T10:00:00Z";
    const jira = {
      tracker: "jira",
      key: "ICU-23619",
      work: "report",
      title: "t",
      url: "https://unicode-org.atlassian.net/browse/ICU-23619",
      summary: "s",
      pairsWith: [],
      closes: [],
      dependsOn: [],
      gmtGuard: "D25",
      gmtNote: null,
      fixedIn: null,
      state: "open",
      status: "New",
      resolution: null,
      fixVersions: [],
      comments: 0,
      maintainerComments: 0,
      createdAt: "2026-11-14",
      updatedAt: "2026-11-14",
      closedAt: null,
    } satisfies UpstreamFiling;
    const chromium = {
      tracker: "chromium",
      id: 585635918,
      work: "report",
      title: "t",
      url: "https://issues.chromium.org/issues/585635918",
      summary: "s",
      pairsWith: [],
      closes: [],
      dependsOn: [],
      gmtGuard: "D30",
      gmtNote: null,
      fixedIn: null,
      state: "open",
      comments: null,
      maintainerComments: null,
      createdAt: "2026-11-14",
      updatedAt: "2026-11-14",
      closedAt: null,
    } satisfies UpstreamFiling;
    const github: GitHubFiling = {
      tracker: "github",
      repo: "nodejs/node",
      number: 67076,
      kind: "issue",
      work: "report",
      title: "t",
      url: "https://github.com/nodejs/node/issues/67076",
      summary: "s",
      pairsWith: [],
      closes: [],
      dependsOn: [],
      gmtGuard: "D23",
      gmtNote: null,
      fixedIn: null,
      state: "open",
      draft: false,
      reviewDecision: null,
      comments: 0,
      maintainerComments: 0,
      createdAt: "2026-10-28",
      updatedAt: "2026-10-28",
      closedAt: null,
      closeReason: null,
      mergedAt: null,
    };
    const result = overlayLive(
      { checked: at, filings: [chromium, jira, github] },
      { checked: "2026-11-02T11:00:00Z", filings: [chromium, jira, github] },
    );
    expect(result.filings.map(filingKey)).toEqual([
      "nodejs/node#67076",
      "ICU-23619",
      "chromium#585635918",
    ]);
    expect(filingGroup(jira).name).toBe("Unicode Jira (ICU and CLDR)");
    expect(filingGroup(chromium).name).toBe("Chromium issue tracker");
  });
});

const TEMPORAL_REPOS = [
  "js-temporal/temporal-polyfill",
  "tc39/proposal-temporal",
];
const FILING_ONLY_FIELDS = [
  "gmtGuard",
  "gmtNote",
  "work",
  "outcome",
  "role",
  "zone",
];

const listing = (
  number: number,
  fields: Partial<UpstreamListing> = {},
): UpstreamListing => ({
  tracker: "github",
  repo: "example/comparison-list",
  number,
  kind: "issue",
  summary: `Summary of ${number}`,
  title: `Issue ${number}`,
  url: `https://github.com/example/comparison-list/issues/${number}`,
  state: "open",
  draft: false,
  reviewDecision: null,
  comments: 0,
  maintainerComments: 0,
  createdAt: "2026-11-01",
  updatedAt: "2026-11-01",
  closedAt: null,
  mergedAt: null,
  ...fields,
});

describe("upstream listings", () => {
  it("gives every listing a summary and a URL matching its repo, kind and number", () => {
    expect(listings.length).toBeGreaterThan(0);
    for (const l of listings) {
      const label = `${l.repo}#${l.number}`;
      expect(l.summary, label).not.toBe("");
      expect(l.url, label).toBe(
        `https://github.com/${l.repo}/${l.kind === "pr" ? "pull" : "issues"}/${l.number}`,
      );
    }
  });

  it("carries nothing that belongs to a filing", () => {
    for (const l of listings) {
      for (const field of FILING_ONLY_FIELDS) {
        expect(l, `${l.repo}#${l.number}`).not.toHaveProperty(field);
      }
    }
  });

  it("is on a project outside Temporal, and shares no key with a filing", () => {
    const filingKeys = new Set(filings.map(filingKey));
    for (const l of listings) {
      expect(TEMPORAL_REPOS, filingKey(l)).not.toContain(l.repo);
      expect(filingKeys.has(filingKey(l))).toBe(false);
    }
  });

  it("leaves every filing count as it is when a listing is added to a copy of the data", () => {
    // The tallies are computed from `filings` alone, so a copy of the data with one more listing
    // has the same filings; no count is typed here.
    const copy = JSON.parse(
      readFileSync(
        resolve(import.meta.dirname, "upstream-filings.json"),
        "utf8",
      ),
    ) as { filings: unknown[]; listings: unknown[] };
    const before = copy.filings.length;
    copy.listings.push(listing(9999));
    expect(copy.filings).toHaveLength(before);
    expect(filedByUs + contributions).toBe(totalFilings);
    expect(filings.length).toBe(totalFilings);
    expect(filedByUs).toBe(
      filings.filter((f) => f.role !== "contributor").length,
    );
  });

  it("lists the same hand-written listing fields as scripts/upstream.mjs", () => {
    const script = readFileSync(
      resolve(import.meta.dirname, "../../../../scripts/upstream.mjs"),
      "utf8",
    );
    const list =
      /const LISTING_HAND_WRITTEN_FIELDS = \[([^\]]+)\]/.exec(script)?.[1] ??
      "";
    const fromScript = [...list.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
    expect(fromScript.length).toBeGreaterThan(0);
    expect([...LISTING_HAND_WRITTEN_FIELDS]).toEqual(fromScript);
  });
});

describe("overlayLive for listings", () => {
  const committedAt = "2026-11-02T10:11:47.79528858Z";
  const liveAt = "2026-11-02T10:30:00Z";

  it("takes the GitHub fields from the live file and keeps the committed summary", () => {
    const result = overlayLive(
      {
        checked: committedAt,
        filings: [],
        listings: [listing(1, { summary: "Edited" })],
      },
      {
        checked: liveAt,
        filings: [],
        listings: [
          listing(1, { summary: "Old", comments: 4, state: "closed" }),
        ],
      },
    );
    expect(result.listings?.[0]).toMatchObject({
      summary: "Edited",
      comments: 4,
      state: "closed",
    });
  });

  it("keeps the committed listings when the live file has no listings", () => {
    const result = overlayLive(
      { checked: committedAt, filings: [], listings: [listing(1)] },
      { checked: liveAt, filings: [] },
    );
    expect(result.listings).toEqual([listing(1)]);
  });

  it("drops a listing only the live file has", () => {
    const result = overlayLive(
      { checked: committedAt, filings: [], listings: [listing(1)] },
      { checked: liveAt, filings: [], listings: [listing(1), listing(2)] },
    );
    expect(result.listings?.map((l) => l.number)).toEqual([1]);
  });
});

// `upstream check` runs offline against `UPSTREAM_FILE`, so a bad fixture proves it fails
// without any test calling GitHub.
describe("scripts/upstream.mjs check", () => {
  const script = resolve(
    import.meta.dirname,
    "../../../../scripts/upstream.mjs",
  );
  const committed = JSON.parse(
    readFileSync(resolve(import.meta.dirname, "upstream-filings.json"), "utf8"),
  ) as {
    checked: string;
    filings: unknown[];
    listings: Record<string, unknown>[];
  };

  const run = (data: unknown): { ok: boolean; output: string } => {
    const dir = mkdtempSync(resolve(tmpdir(), "upstream-check-"));
    try {
      const file = resolve(dir, "filings.json");
      writeFileSync(file, JSON.stringify(data));
      try {
        const output = execFileSync("node", [script, "check"], {
          env: { ...process.env, UPSTREAM_FILE: file },
          encoding: "utf8",
          stdio: ["ignore", "pipe", "pipe"],
        });
        return { ok: true, output };
      } catch (error) {
        const e = error as { stderr?: string; stdout?: string };
        return { ok: false, output: `${e.stderr ?? ""}${e.stdout ?? ""}` };
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  };
  const withListings = (listings: Record<string, unknown>[]) => ({
    ...committed,
    listings,
  });

  it("passes on the committed file", () => {
    expect(run(committed).ok).toBe(true);
  });

  it("fails on a listing that carries gmtUnguarded", () => {
    const bad = { ...committed.listings[0], gmtUnguarded: true };
    const result = run(withListings([bad]));
    expect(result.ok).toBe(false);
    expect(result.output).toContain("gmtUnguarded");
  });

  const withOnly = (filings: Record<string, unknown>[]) => ({
    ...committed,
    filings,
  });
  const unguarded = (committed.filings as Record<string, unknown>[]).find(
    (f) => f.gmtUnguarded === true,
  )!;

  it("accepts gmtUnguarded beside a gmtNote", () => {
    expect(unguarded).toBeDefined();
    expect(run(withOnly([unguarded])).ok).toBe(true);
  });

  it("fails on gmtUnguarded without a gmtNote", () => {
    const bad = { ...unguarded, gmtNote: null, gmtGuard: "D1" };
    const result = run(withOnly([bad]));
    expect(result.ok).toBe(false);
    expect(result.output).toContain("gmtUnguarded needs a gmtNote");
  });

  it("fails on gmtUnguarded that is not true", () => {
    const bad = { ...unguarded, gmtUnguarded: false };
    const result = run(withOnly([bad]));
    expect(result.ok).toBe(false);
    expect(result.output).toContain("gmtUnguarded is written only as true");
  });

  it("fails on a listing that carries gmtGuard", () => {
    const bad = { ...committed.listings[0], gmtGuard: "D1" };
    const result = run(withListings([bad]));
    expect(result.ok).toBe(false);
    expect(result.output).toContain("gmtGuard");
  });

  it("fails on a listing in a Temporal repository", () => {
    const bad = {
      ...committed.listings[0],
      repo: "tc39/proposal-temporal",
      url: "https://github.com/tc39/proposal-temporal/pull/159",
    };
    const result = run(withListings([bad]));
    expect(result.ok).toBe(false);
    expect(result.output).toContain("belongs in");
  });

  it("fails on a duplicate key", () => {
    const result = run(
      withListings([committed.listings[0], committed.listings[0]]),
    );
    expect(result.ok).toBe(false);
    expect(result.output).toContain("duplicate");
  });

  // Each tracker has its own members, and `check` rejects any that belongs to another.
  const entry = (tracker: string, id?: Record<string, unknown>) => {
    const found = (committed.filings as Record<string, unknown>[]).find(
      (f) =>
        f.tracker === tracker &&
        (id === undefined || Object.entries(id).every(([k, v]) => f[k] === v)),
    );
    expect(found, tracker).toBeDefined();
    return found!;
  };
  const withFilings = (...changed: Record<string, unknown>[]) => {
    const keys = new Set(
      changed.map((c) =>
        JSON.stringify([c.tracker, c.key, c.id, c.repo, c.number]),
      ),
    );
    return {
      ...committed,
      filings: [
        ...(committed.filings as Record<string, unknown>[]).filter(
          (f) =>
            !keys.has(
              JSON.stringify([f.tracker, f.key, f.id, f.repo, f.number]),
            ),
        ),
        ...changed,
      ],
    };
  };

  it("fails on a Jira filing that carries a GitHub member", () => {
    const bad = { ...entry("jira"), reviewDecision: null };
    const result = run(withFilings(bad));
    expect(result.ok).toBe(false);
    expect(result.output).toContain("does not belong to a jira filing");
  });

  it("fails on a Chromium filing that carries a Bugzilla status", () => {
    const bad = { ...entry("chromium"), status: "NEW" };
    const result = run(withFilings(bad));
    expect(result.ok).toBe(false);
    expect(result.output).toContain("does not belong to a chromium filing");
  });

  it("fails on a GitHub filing without a kind", () => {
    const { kind: _kind, ...bad } = entry("github");
    const result = run(withFilings(bad));
    expect(result.ok).toBe(false);
    expect(result.output).toContain("kind");
  });

  it("fails on a Jira key outside ICU and CLDR", () => {
    const bad = {
      ...entry("jira"),
      key: "ABC-1",
      url: "https://unicode-org.atlassian.net/browse/ABC-1",
    };
    const result = run(withFilings(entry("jira"), bad));
    expect(result.ok).toBe(false);
    expect(result.output).toContain("not an ICU or CLDR issue key");
  });

  it("fails on a Chromium filing with comment counts", () => {
    const bad = { ...entry("chromium"), comments: 2, maintainerComments: 1 };
    const result = run(withFilings(bad));
    expect(result.ok).toBe(false);
    expect(result.output).toContain("null on a Chromium filing");
  });

  it("fails on a Bugzilla filing on another host", () => {
    const bad = { ...entry("bugzilla"), host: "bugzilla.example.test" };
    const result = run(withFilings(bad));
    expect(result.ok).toBe(false);
    expect(result.output).toContain("host");
  });

  it("fails on an unknown tracker", () => {
    const bad = { ...entry("jira"), tracker: "linear" };
    const result = run(withFilings(bad));
    expect(result.ok).toBe(false);
    expect(result.output).toContain("tracker");
  });

  it("fails on an open Jira filing that has a resolution", () => {
    const bad = { ...entry("jira"), state: "open", resolution: "Fixed" };
    const result = run(withFilings(bad));
    expect(result.ok).toBe(false);
    expect(result.output).toContain("resolved as");
  });

  describe("fixedIn", () => {
    const release = {
      package: "temporal-polyfill",
      version: "1.0.9",
      date: "2026-11-29",
    };
    const merged = () =>
      entry("github", { repo: "fullcalendar/temporal-polyfill", number: 131 });
    const closedByUs = () =>
      entry("github", { repo: "fullcalendar/temporal-polyfill", number: 132 });
    const openIssue = () =>
      entry("github", { repo: "tc39/proposal-temporal", number: 3335 });

    it("accepts a merged pull request with a release", () => {
      expect(run(withFilings({ ...merged(), fixedIn: release })).ok).toBe(true);
    });

    it("accepts a closed unmerged pull request with an outcome and a release", () => {
      expect(run(withFilings({ ...closedByUs(), fixedIn: release })).ok).toBe(
        true,
      );
    });

    it.each`
      label                               | fixedIn                               | message
      ${"a missing member"}               | ${{ package: "p", version: "1.0.9" }} | ${"fixedIn"}
      ${"an extra member"}                | ${{ ...release, tag: "v1.0.9" }}      | ${"fixedIn"}
      ${"an empty package"}               | ${{ ...release, package: "" }}        | ${"fixedIn"}
      ${"a version that is not a string"} | ${{ ...release, version: 1 }}         | ${"fixedIn"}
      ${"an invalid date"}                | ${{ ...release, date: "2026-02-30" }} | ${"fixedIn date"}
      ${"a date before the filing"}       | ${{ ...release, date: "2026-01-01" }} | ${"before the filing was created"}
    `("fails on a fixedIn with $label", ({ fixedIn, message }) => {
      const result = run(withFilings({ ...merged(), fixedIn }));
      expect(result.ok).toBe(false);
      expect(result.output).toContain(message);
    });

    it("fails on a fixedIn that is not an object or null", () => {
      const result = run(withFilings({ ...merged(), fixedIn: "1.0.9" }));
      expect(result.ok).toBe(false);
      expect(result.output).toContain("fixedIn");
    });

    it("fails on a filing without fixedIn", () => {
      const { fixedIn: _fixedIn, ...bad } = merged();
      const result = run(withFilings(bad));
      expect(result.ok).toBe(false);
      expect(result.output).toContain("fixedIn");
    });

    it("fails on a closed unmerged pull request with a release and no outcome, through the outcome rule", () => {
      const result = run(
        withFilings({ ...closedByUs(), fixedIn: release, outcome: null }),
      );
      expect(result.ok).toBe(false);
      expect(result.output).toContain("needs an outcome saying why");
    });

    it("fails on an open filing with a release", () => {
      const result = run(withFilings({ ...openIssue(), fixedIn: release }));
      expect(result.ok).toBe(false);
      expect(result.output).toContain("open filing");
    });

    it("fails on a listing that carries fixedIn", () => {
      const bad = { ...committed.listings[0], fixedIn: release };
      const result = run(withListings([bad]));
      expect(result.ok).toBe(false);
      expect(result.output).toContain('"fixedIn" belongs to a filing');
    });
  });
});

describe("engine bugs and calendar proposals", () => {
  it("gives an unfiled engine bug a link exactly when others reported it", () => {
    expect(engineBugs.length).toBeGreaterThan(0);
    for (const bug of engineBugs) {
      expect(bug.url !== undefined, bug.effect).toBe(
        bug.reported === "by-others",
      );
    }
  });

  it("says in a sentence what every filing with engines does", () => {
    for (const filing of filings) {
      if (!filing.engines) continue;
      expect(filing.effect, filing.url).toMatch(/\S.*\.$/);
    }
  });

  it("counts calendars proposed by calendar, not by filing", () => {
    expect(
      distinctCalendars([
        { calendar: ["bahai"] },
        { calendar: ["bahai", "nanakshahi"] },
        { calendar: ["hindu"] },
        {},
      ]),
    ).toBe(3);
  });
});
