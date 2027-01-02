/**
 * The rows of the /upstream/ engine table: every filing that names `engines`, then the bugs we
 * have no filing for (`engineBugs`). The table (`EngineBugs.astro`) and the text surfaces
 * (`mdx-jsx-upstream.ts`) both read it.
 */
import {
  engineBugs,
  filingRef,
  filings,
  type Engine,
  type EngineBug,
  type UpstreamFiling,
} from "../data/upstream-filings";

export const ENGINE_COLUMNS = [
  "Bug",
  "Engines",
  "State",
  "Who reported it",
] as const;

const ENGINE_NAMES: Readonly<Record<Engine, string>> = {
  node: "Node",
  chromium: "Chromium",
  firefox: "Firefox",
  webkit: "WebKit",
  deno: "Deno",
  bun: "Bun",
};

const REPORTERS = {
  us: "reported by us",
  "by-others": "reported by others",
  no: "not reported by us",
} as const;

export interface EngineRow {
  /** One sentence, with code in backticks. */
  effect: string;
  engines: string;
  state: string;
  reporter: (typeof REPORTERS)[keyof typeof REPORTERS];
  /** The report; `null` when there is none to link. */
  ref: { label: string; href: string } | null;
  /** Every engine listed ships the fix. */
  fixed: boolean;
}

type Release = EngineBug["fixedIn"] | null;

const releaseName = (r: NonNullable<Release>): string =>
  `${ENGINE_NAMES[r.package as Engine] ?? r.package} ${r.version}`;

const fixedInEvery = (engines: readonly Engine[], r: Release): boolean =>
  engines.length > 0 && engines.every((e) => e === r?.package);

const engineList = (engines: readonly Engine[]): string =>
  engines.length === 0
    ? "The standard itself"
    : engines.map((e) => ENGINE_NAMES[e]).join(", ");

/**
 * Whether the tracker itself says a closed report was fixed: a merged PR, an issue GitHub closed
 * as completed, or a Jira or Bugzilla resolution of fixed. The Chromium endpoint we read gives no
 * reason, so a closed Chromium report counts as fixed, as it did before GitHub's reason was read.
 */
function closedAsFixed(f: UpstreamFiling): boolean {
  switch (f.tracker) {
    case "github":
      return f.mergedAt !== null || f.closeReason === "completed";
    case "jira":
    case "bugzilla":
      return f.resolution?.toLowerCase() === "fixed";
    case "chromium":
      return true;
  }
}

/** A closed report is not a shipped fix: until a release has it, the bug still happens. */
export function filingState(f: UpstreamFiling): string {
  if (f.fixedIn) return `Fixed in ${releaseName(f.fixedIn)}`;
  if (f.state === "open") return "Open";
  return closedAsFixed(f)
    ? "Still happens: fixed upstream, not yet in a release"
    : "Closed without a fix";
}

/** The short name of another project's report, from its address. */
function reportLabel(url: string): string {
  const github = /github\.com\/([^/]+\/[^/]+)\/(?:issues|pull)\/(\d+)/.exec(
    url,
  );
  if (github) return `${github[1]}#${github[2]}`;
  const mozilla = /bugzilla\.mozilla\.org\/show_bug\.cgi\?id=(\d+)/.exec(url);
  if (mozilla) return `Mozilla ${mozilla[1]}`;
  return url.slice(url.lastIndexOf("/") + 1);
}

function filingRow(f: UpstreamFiling): EngineRow {
  const engines = f.engines ?? [];
  return {
    effect: f.effect ?? "",
    engines: engineList(engines),
    state: filingState(f),
    reporter: REPORTERS[f.role === "contributor" ? "by-others" : "us"],
    ref: { label: filingRef(f), href: f.contributionUrl ?? f.url },
    fixed: fixedInEvery(engines, f.fixedIn),
  };
}

function bugRow(bug: EngineBug): EngineRow {
  return {
    effect: bug.effect,
    engines: engineList(bug.engines),
    state: bug.fixedIn
      ? `Fixed in ${releaseName(bug.fixedIn)}`
      : "Still happens",
    reporter: REPORTERS[bug.reported],
    ref: bug.url ? { label: reportLabel(bug.url), href: bug.url } : null,
    fixed: fixedInEvery(bug.engines, bug.fixedIn),
  };
}

export const engineRows: readonly EngineRow[] = [
  ...filings.filter((f) => f.engines).map(filingRow),
  ...engineBugs.map(bugRow),
];

export const currentEngineRows = engineRows.filter((row) => !row.fixed);
export const fixedEngineRows = engineRows.filter((row) => row.fixed);
