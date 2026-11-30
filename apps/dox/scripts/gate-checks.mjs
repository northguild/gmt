/**
 * The pass/fail decisions the browser gates share, as plain functions. They import nothing, so
 * they are tested in `gate-checks.test.ts`.
 *
 * A gate that measures nothing still exits 0, and that is the failure `emptyRunProblem` and
 * `locatorCountProblem` exist to catch: a wrong `--base`, a control that is not on the page, a run
 * that checked zero things. Each function takes what the browser observed and returns the
 * problems, as strings; an empty array is a pass.
 *
 * `blockOffSite` is the one function here that every browser gate calls: a gate measures a local
 * build, so its result must not depend on a host outside it.
 */

/** Zero runs is never a pass. */
export function emptyRunProblem(count, what) {
  return count === 0 ? `no ${what} were run; nothing was checked` : null;
}

/**
 * Keep a gate's pages on the site under test. `target` is a Playwright
 * context or page; `base` is the URL the gate loads from.
 *
 * The production build carries an analytics script from another host, and
 * that script posts back to it. A gate that waits for `networkidle` then
 * settles only as fast as that host answers, and never where it does not, so
 * the same build passes on one machine and times out on another. Every
 * off-site request is answered here instead, with an empty script: nothing
 * leaves the machine.
 *
 * The rule is "not the base's origin", never a list of hosts, so a tag added
 * later cannot bring the fault back. Only off-site requests are routed (by a URL
 * pattern); a same-site request is never intercepted.
 */
export async function blockOffSite(target, base) {
  // A URL pattern, not a function: Playwright's server matches a pattern itself, so a same-site
  // request (the module chunks, the library) never waits for this script to be asked about it.
  const origin = new URL(base).origin.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  await target.route(
    new RegExp(`^(?!${origin}(?:[/?#]|$))https?://`),
    (route) =>
      route.fulfill({ status: 200, contentType: "text/javascript", body: "" }),
  );
}

/**
 * axe: does an exclusion entry cover a result? Rule, selector and page must all match; an entry's
 * `pages` holds site paths or `"*"`.
 */
export function exclusionMatches(entry, { rule, selector, page }) {
  return (
    entry.rule === rule &&
    entry.selector === selector &&
    Array.isArray(entry.pages) &&
    (entry.pages.includes("*") || entry.pages.includes(page))
  );
}

/** Whether any entry of `exclusions` covers the result. */
export function isExcluded(exclusions, result) {
  return exclusions.some((entry) => exclusionMatches(entry, result));
}

/** Problems with the exclusions file itself: an entry without a reason excludes nothing. */
export function exclusionProblems(entries) {
  if (!Array.isArray(entries))
    return ["the exclusions file must hold a JSON array"];
  const problems = [];
  entries.forEach((e, i) => {
    const where = `entry ${i}`;
    if (typeof e?.rule !== "string" || !e.rule)
      problems.push(`${where}: rule is required`);
    if (typeof e?.selector !== "string" || !e.selector)
      problems.push(`${where}: selector is required`);
    if (
      !Array.isArray(e?.pages) ||
      e.pages.length === 0 ||
      e.pages.some((p) => typeof p !== "string")
    ) {
      problems.push(`${where}: pages must list site paths or "*"`);
    }
    if (typeof e?.reason !== "string" || e.reason.trim().length < 20) {
      problems.push(
        `${where}: reason must say, with the measured evidence, why this is a false positive`,
      );
    }
  });
  return problems;
}

/**
 * `--resolve-only`: the problem with one locator's match count, or `null` when it is in range.
 * `min` and `max` default to exactly one; an optional control passes `min: 0`.
 */
export function locatorCountProblem(name, count, { min = 1, max = 1 } = {}) {
  if (count >= min && count <= max) return null;
  const want = min === max ? `${min}` : `${min} to ${max}`;
  return `${name} matched ${count} element(s), expected ${want}`;
}
