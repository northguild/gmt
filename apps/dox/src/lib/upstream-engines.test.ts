import { describe, expect, it } from "vitest";

import { filings, type UpstreamFiling } from "../data/upstream-filings";
import { filingState } from "./upstream-engines";

const issue = filings.find(
  (f) =>
    f.tracker === "github" && f.repo === "nodejs/node" && f.number === 67484,
);
if (issue?.tracker !== "github")
  throw new Error("nodejs/node#67484 is missing");

const closedAs = (
  closeReason: "completed" | "not_planned" | "duplicate",
): UpstreamFiling => ({
  ...issue,
  state: "closed",
  fixedIn: null,
  closeReason,
});

describe("filingState", () => {
  it("says a bug closed as completed, with no release yet, still happens", () => {
    expect(filingState(closedAs("completed"))).toBe(
      "Still happens: fixed upstream, not yet in a release",
    );
  });

  it("never reads an issue closed as not planned or duplicate as fixed upstream", () => {
    expect(filingState(closedAs("not_planned"))).toBe("Closed without a fix");
    expect(filingState(closedAs("duplicate"))).toBe("Closed without a fix");
  });

  it("reads a merged pull request as fixed upstream", () => {
    expect(
      filingState({
        ...issue,
        kind: "pr",
        state: "closed",
        fixedIn: null,
        closeReason: null,
        mergedAt: "2027-01-02",
      }),
    ).toBe("Still happens: fixed upstream, not yet in a release");
  });

  it("reads a pull request closed without a merge as closed without a fix", () => {
    expect(
      filingState({
        ...issue,
        kind: "pr",
        state: "closed",
        fixedIn: null,
        closeReason: null,
        mergedAt: null,
      }),
    ).toBe("Closed without a fix");
  });
});
