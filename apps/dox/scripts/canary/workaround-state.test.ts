import { workaroundState } from "../../../../scripts/lib/workaround-state.mjs";
import { WORKAROUNDS } from "../../../../scripts/lib/workarounds.mjs";

/**
 * The state of a workaround group on the engine a run is on. A failing probe is evidence on any
 * engine; passing probes prove the defect gone only on an engine in the group's scope.
 */
describe("workaroundState", () => {
  it.each`
    group                        | state             | branch
    ${{ probes: 2, failing: 1 }} | ${"still-needed"} | ${"a failing probe"}
    ${{ probes: 0, failing: 0 }} | ${"still-needed"} | ${"no probes cannot be judged removable"}
    ${{ probes: 2, failing: 0 }} | ${"removable"}    | ${"all pass"}
  `("$branch: is $state", ({ group, state }) => {
    expect(workaroundState(group)).toEqual({ state });
  });

  it.each`
    group                                              | engine       | state             | branch
    ${{ probes: 1, failing: 0, engines: ["firefox"] }} | ${"v8"}      | ${"out-of-scope"} | ${"all pass on an engine outside the scope"}
    ${{ probes: 1, failing: 0, engines: ["firefox"] }} | ${undefined} | ${"out-of-scope"} | ${"the default engine is v8"}
    ${{ probes: 1, failing: 0, engines: ["firefox"] }} | ${"firefox"} | ${"removable"}    | ${"all pass on an engine in the scope"}
    ${{ probes: 1, failing: 1, engines: ["firefox"] }} | ${"v8"}      | ${"still-needed"} | ${"a failing probe is evidence on any engine"}
    ${{ probes: 0, failing: 0, engines: ["firefox"] }} | ${"v8"}      | ${"still-needed"} | ${"no probes cannot be judged"}
    ${{ probes: 1, failing: 0 }}                       | ${"v8"}      | ${"removable"}    | ${"no engine scope"}
  `("$branch: engine $engine is $state", ({ group, engine, state }) => {
    expect(workaroundState(group, engine)).toEqual({ state });
  });

  const releases = "some Node 22 releases";

  it.each`
    failing | engine       | state             | branch
    ${0}    | ${"v8"}      | ${"out-of-scope"} | ${"a Node without the defect"}
    ${0}    | ${"firefox"} | ${"out-of-scope"} | ${"a browser"}
    ${1}    | ${"v8"}      | ${"still-needed"} | ${"a Node with the defect"}
  `(
    "a group scoped to releases, on $branch: is $state",
    ({ failing, engine, state }) => {
      expect(workaroundState({ probes: 1, failing, releases }, engine)).toEqual(
        { state },
      );
    },
  );

  it("never calls the ISO 8601 month names removable from passing probes", () => {
    const group = WORKAROUNDS.find((w) => w.defects.includes("D39"));
    expect(group?.releases).toBe(releases);
  });
});
