import {
  filingKey,
  filings,
  type UpstreamFiling,
} from "~/data/upstream-filings";
import { fixNote, stateBadge, stateNote } from "../upstream-badges";
import { filingFacts, findFiling, fixedBefore } from "./filing";

describe("findFiling", () => {
  it("finds a filing of each tracker kind by its key", () => {
    for (const key of ["nodejs/node#67076", "ICU-23609", "CLDR-19873"]) {
      expect(filingKey(findFiling(key))).toBe(key);
    }
  });

  it("throws for a key that is not in the data", () => {
    expect(() => findFiling("nodejs/node#1")).toThrow(/not in src\/data/);
  });

  it("throws when the list no longer holds the filing", () => {
    const without = filings.filter((f) => filingKey(f) !== "ICU-23609");
    expect(() => findFiling("ICU-23609", without)).toThrow();
  });
});

describe("filingFacts", () => {
  it("reads the reference, the tracker heading, the state and the link", () => {
    const facts = filingFacts("ICU-23609");
    expect(facts).toMatchObject({
      ref: "ICU-23609",
      group: "Unicode Jira (ICU and CLDR)",
    });
    expect(facts.url).toMatch(/^https:\/\//);
  });

  describe("names the state", () => {
    const pr = filings.find((f) => f.tracker === "github")!;
    const jira = filings.find((f) => f.tracker === "jira")!;
    const label = (f: UpstreamFiling): string =>
      filingFacts(filingKey(f), [f]).stateLabel;

    it.each([
      ["Open", "open", null],
      ["Closed", "closed", null],
      ["Merged", "closed", "2026-01-02T00:00:00Z"],
    ] as const)(
      "%s for a GitHub filing that is %s, merged at %s",
      (want, state, mergedAt) => {
        expect(label({ ...pr, state, mergedAt } as UpstreamFiling)).toBe(want);
      },
    );

    it.each([
      ["Open", "open"],
      ["Closed", "closed"],
    ] as const)("%s for a Jira filing that is %s", (want, state) => {
      expect(label({ ...jira, state })).toBe(want);
    });
  });

  describe("reads the state, its note and the fix from the badges", () => {
    const pr = filings.find((f) => f.tracker === "github")!;
    const jira = filings.find((f) => f.tracker === "jira")!;
    const fixedIn = { package: "pkg", version: "1.2.3", date: "2026-01-02" };
    const facts = (f: UpstreamFiling) => filingFacts(filingKey(f), [f]);

    it.each([
      ["open", { ...pr, state: "open", mergedAt: null, fixedIn: null }],
      [
        "merged and not released",
        {
          ...pr,
          state: "closed",
          mergedAt: "2026-01-02T00:00:00Z",
          fixedIn: null,
        },
      ],
      [
        "fixed in a release",
        { ...pr, state: "closed", mergedAt: "2026-01-02T00:00:00Z", fixedIn },
      ],
      [
        "closed, not fixed",
        { ...pr, state: "closed", mergedAt: null, fixedIn: null },
      ],
      ["a Jira ticket", { ...jira, fixedIn: null }],
    ] as const)("for a filing that is %s", (_name, f) => {
      const filing = f as UpstreamFiling;
      expect(facts(filing)).toMatchObject({
        stateLabel: stateBadge(filing).text,
        stateNote: stateNote(filing),
        fix: fixNote(filing),
      });
    });

    it("gives a fix only when a release carries one", () => {
      expect(facts({ ...pr, fixedIn } as UpstreamFiling).fix).toBe(
        `Fixed in pkg 1.2.3, released 2026-01-02`,
      );
      expect(facts({ ...pr, fixedIn: null } as UpstreamFiling).fix).toBeNull();
    });
  });
});

describe("fixedBefore", () => {
  it("names the package and the release that fixed the filing", () => {
    const f = filings.find((x) => x.fixedIn)!;
    expect(fixedBefore(filingKey(f), [f])).toBe(
      `${f.fixedIn!.package} before ${f.fixedIn!.version}`,
    );
  });

  it("throws for a filing no release has fixed", () => {
    const f = { ...filings[0]!, fixedIn: null } as UpstreamFiling;
    expect(() => fixedBefore(filingKey(f), [f])).toThrow(/no fixedIn/);
  });
});
