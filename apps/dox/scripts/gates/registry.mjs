/**
 * The gates the runner (`scripts/gates.mjs`) knows, as data. One entry per gate:
 *
 *   id            the name on the screen, in `--only`, and in the log file names
 *   script        the file in `apps/dox/scripts/` that runs it
 *   browsers      the engines the gate can run in; a requested browser outside it is dropped
 *   fullBrowsers  under `--all`, the browsers that get every page (the others get the sample);
 *                 null means all of them
 *   themes        true runs the gate once per theme with `--theme`
 *
 * and, where the script departs from the common contract:
 *
 *   pages         "dist" when the gate lists every built page (`a11y-axe`), so the runner reads
 *                 `dist` itself; the default asks the script with `--list-pages`
 *
 * The page lists are not here: the runner asks each script with `--list-pages`, so nothing is
 * copied out of a gate. The set is closed (`context/dox/built/tier-2-gates.md`).
 */

/** The pages every sampled run covers; each must exist in `dist` (`registry.test.ts`). */
export const SAMPLE = [
  "/",
  "/why-gmt/",
  "/tools/dwell-ledger/",
  "/tools/dst-inspector/",
  "/check/canada-2026-clock-change/",
  "/dox/",
];

const ENGINES = ["chromium", "webkit", "firefox"];

/**
 * @typedef {object} Gate
 * @property {string} id
 * @property {string} script
 * @property {string[]} browsers
 * @property {string[] | null} fullBrowsers
 * @property {boolean} themes
 * @property {"dist"} [pages]
 */

/** @type {Gate[]} */
export const GATES = [
  {
    id: "data-credits-check",
    script: "data-credits-check.mjs",
    browsers: ENGINES,
    fullBrowsers: null,
    themes: false,
  },
  {
    id: "rendered-links",
    script: "rendered-links.mjs",
    browsers: ["chromium"],
    fullBrowsers: ["chromium"],
    themes: false,
  },
  {
    id: "a11y-axe",
    script: "a11y-axe.mjs",
    browsers: ENGINES,
    fullBrowsers: ["chromium"],
    themes: true,
    pages: "dist",
  },
];

/** `{ "a11y-axe.mjs": "a11y-axe", … }` for `select.mjs`. */
export function scriptIndex() {
  return Object.fromEntries(GATES.map((g) => [g.script, g.id]));
}

/**
 * A data file a gate reads, mapped to that gate, so a change to it runs the gate on the sample.
 * The axe exclusion list is the only one: editing it changes what `a11y-axe` reports.
 */
export function inputIndex() {
  return { "a11y-axe-exclusions.json": "a11y-axe" };
}
