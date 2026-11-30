/**
 * How a gate finds things on a Dox page, without naming a style class or a role attribute.
 *
 * - A structural part that has no role or name: `gate(...parts)`, the `data-gate` hook the mount
 *   puts on it. The hooks and what each marks are in `context/dox/built/tier-2-platform.md`,
 *   "Gate hooks".
 * - A page's misses against a list of asks: `resolveMisses`.
 *
 * A class name is a style detail; the component kit renames it, and the gate must not notice.
 */

import { locatorCountProblem } from "../gate-checks.mjs";

/** A selector for any of the named `data-gate` parts. */
export const gate = (...parts) =>
  parts.map((part) => `[data-gate~="${part}"]`).join(", ");

/**
 * The misses a page has against a list of asks, for a gate's `--resolve-only`. An ask is
 * `{ name, sel | loc, min, max }`: a CSS selector or a Playwright locator, and how many matches
 * it must have: exactly one by default, `min` alone means "at least that many", `min` and `max`
 * together a range.
 */
export async function resolveMisses(page, asks) {
  const miss = [];
  for (const ask of asks) {
    const problem = locatorCountProblem(
      ask.name,
      await (ask.loc ?? page.locator(ask.sel)).count(),
      ask.min !== undefined && ask.max === undefined
        ? { ...ask, max: Number.POSITIVE_INFINITY }
        : ask,
    );
    if (problem) miss.push(problem);
  }
  return miss;
}
