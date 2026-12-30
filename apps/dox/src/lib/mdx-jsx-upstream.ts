/**
 * The Markdown of the /upstream/ components, for the `.md` twin, `llms-full.txt` and the retrieval
 * chunks. Each renders the same list its component does.
 */
import {
  filedByUs,
  filedPrs,
  filingRef,
  filings,
  handledInGmt,
  unaffectingGmt,
} from "../data/upstream-filings";
import { tilesMarkdown } from "./figure-tiles";
import { escapeMarkdownInline } from "./mdx-jsx-escape";
import { cardTitle } from "./upstream-cards";
import {
  currentEngineRows,
  ENGINE_COLUMNS,
  fixedEngineRows,
  type EngineRow,
} from "./upstream-engines";
import { upstreamFigures } from "./upstream-figures";
import {
  contributionClause,
  coverageClause,
  unguardedClause,
} from "./upstream-summary";
import { stateBadge } from "./upstream-badges";

export const renderUpstreamFigures = (): string =>
  tilesMarkdown(upstreamFigures);

/** `<UpstreamTracker />`: the tally sentence, then every card's title and link. */
export function renderUpstreamTracker(): string {
  const cards = filings.map(
    (f) =>
      `- [${escapeMarkdownInline(cardTitle(f))}](${f.url}) (${filingRef(f)}, ${stateBadge(f).text})`,
  );
  return [
    `\n**So far we have sent ${filedByUs} reports and fixes to Temporal and the projects it builds on, ${filedPrs} of them as ready-to-merge code changes${contributionClause}. ${coverageClause}: ${handledInGmt} through its own built-in fix, and ${unaffectingGmt} because the bug is in code GMT doesn't use.${unguardedClause}**\n`,
    ...cards,
    "",
  ].join("\n");
}

function engineTable(rows: readonly EngineRow[]): string[] {
  return [
    `| ${ENGINE_COLUMNS.join(" | ")} |`,
    `| ${ENGINE_COLUMNS.map(() => "---").join(" | ")} |`,
    ...rows.map((row) => {
      const link = row.ref ? ` [${row.ref.label}](${row.ref.href})` : "";
      return `| ${row.effect}${link} | ${row.engines} | ${row.state} | ${row.reporter} |`;
    }),
  ];
}

export function renderEngineBugs(): string {
  const fixed =
    fixedEngineRows.length === 0
      ? []
      : ["", "Fixed in current versions:", "", ...engineTable(fixedEngineRows)];
  return ["", ...engineTable(currentEngineRows), ...fixed, ""].join("\n");
}
