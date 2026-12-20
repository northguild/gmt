/**
 * How the week-year sweep reads a child process it ran with `spawnSync`. Node reports
 * `status: null` both for a child ended by a signal (a V8 abort is SIGTRAP) and for a child its own
 * `timeout` killed (then `error.code` is `ETIMEDOUT`); only the first is a finding about the
 * engine. Pure, no side effect on import.
 */

/**
 * @param {{ status: number | null, signal?: string | null,
 *   error?: { code?: string } }} run  a `spawnSync` result
 * @returns {{ state: "ok" | "failed" | "timeout" | "error", text: string }}
 */
export function childReading(run) {
  if (run.error?.code === "ETIMEDOUT") {
    return { state: "timeout", text: "timed out" };
  }
  if (run.error) {
    return {
      state: "error",
      text: `could not run (${run.error.code ?? "spawn error"})`,
    };
  }
  if (run.status === 0) return { state: "ok", text: "" };
  return {
    state: "failed",
    text: run.signal ? `signal ${run.signal}` : `exit ${run.status}`,
  };
}

/**
 * The sweep's exit code: 1 on any real failure, else 2 when a child could not run, else 0.
 * @param {number} failures
 * @param {number} unrun  children that timed out or could not start
 */
export function sweepExitCode(failures, unrun) {
  if (failures > 0) return 1;
  return unrun > 0 ? 2 : 0;
}
