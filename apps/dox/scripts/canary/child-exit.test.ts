import {
  childReading,
  sweepExitCode,
} from "../../../../scripts/lib/child-exit.mjs";

/**
 * How the week-year sweep reads the status of a child process it ran with `spawnSync`. Node
 * reports `status: null` both for a child ended by a signal and for the child its own timeout
 * killed; only the first is a finding about the engine. Expected readings come from the
 * documented `spawnSync` fields (`status`, `signal`, `error.code`), not from running a child.
 */
describe("childReading", () => {
  it.each`
    label                     | run                                                                  | state        | text
    ${"exit 0"}               | ${{ status: 0, signal: null }}                                       | ${"ok"}      | ${""}
    ${"a non-zero exit"}      | ${{ status: 3, signal: null }}                                       | ${"failed"}  | ${"exit 3"}
    ${"a V8 abort by signal"} | ${{ status: null, signal: "SIGTRAP" }}                               | ${"failed"}  | ${"signal SIGTRAP"}
    ${"the timeout"}          | ${{ status: null, signal: "SIGTERM", error: { code: "ETIMEDOUT" } }} | ${"timeout"} | ${"timed out"}
    ${"a spawn error"}        | ${{ status: null, signal: null, error: { code: "ENOENT" } }}         | ${"error"}   | ${"could not run (ENOENT)"}
  `("$label reads as $state", ({ run, state, text }) => {
    expect(childReading(run)).toEqual({ state, text });
  });
});

describe("sweepExitCode", () => {
  it.each`
    label                                   | failures | unrun | code
    ${"nothing wrong"}                      | ${0}     | ${0}  | ${0}
    ${"a failure"}                          | ${2}     | ${0}  | ${1}
    ${"only a child that could not run"}    | ${0}     | ${3}  | ${2}
    ${"a failure and a child that did not"} | ${1}     | ${3}  | ${1}
  `("$label exits $code", ({ failures, unrun, code }) => {
    expect(sweepExitCode(failures, unrun)).toBe(code);
  });
});
