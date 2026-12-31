/**
 * Why a worker is not the runtime a run is for, or `null` when it is, or when the run names none.
 * `versions` is `process.versions`, which has a key for each runtime the worker is. `process.version`
 * proves nothing: Bun reports a Node version there.
 *
 * @internal
 */
export function runtimeProblem(
  expected: string | undefined,
  versions: Readonly<Record<string, string | undefined>>,
): string | null {
  if (!expected || versions[expected] !== undefined) return null;
  return `this worker is not on ${expected}: it is Node ${versions.node}`;
}
