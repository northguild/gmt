import { filingRef, filings } from "../data/upstream-filings";
import { renderMdxComponents } from "./mdx-jsx";
import { cardTitle } from "./upstream-cards";
import { engineRows } from "./upstream-engines";
import { upstreamFigures } from "./upstream-figures";

/**
 * The Markdown twin of `/upstream/`: the figures, the cards and the engine table. The rows come from
 * the same lists the page renders, so no count is typed here.
 */
const twin = (tag: string): string => renderMdxComponents(`<${tag} />`);

describe("/upstream/ as Markdown", () => {
  it("holds the six figures with their labels", () => {
    expect(upstreamFigures).toHaveLength(6);
    const out = twin("UpstreamFigures");
    for (const { value, label } of upstreamFigures) {
      expect(out).toMatch(new RegExp(`${value}\\W+${label}`));
    }
  });

  it("holds every card's title and link", () => {
    const lines = twin("UpstreamTracker").split("\n");
    for (const filing of filings) {
      const line = lines.find((l) => l.includes(`](${filing.url}) (`));
      expect(line, filingRef(filing)).toBeDefined();
      expect(line!.replaceAll("\\", "")).toContain(
        cardTitle(filing).replaceAll("\\", ""),
      );
    }
  });

  it("holds every engine row", () => {
    const lines = twin("EngineBugs").split("\n");
    expect(engineRows.length).toBeGreaterThan(0);
    for (const row of engineRows) {
      expect(
        lines.some(
          (l) =>
            l.startsWith(`| ${row.effect}`) &&
            l.endsWith(`| ${row.engines} | ${row.state} | ${row.reporter} |`),
        ),
        row.effect,
      ).toBe(true);
    }
  });

  it("lists the Deno report as a card and as an engine row", () => {
    expect(twin("UpstreamTracker")).toContain(
      "](https://github.com/denoland/rusty_v8/issues/2123)",
    );
    const rows = twin("EngineBugs")
      .split("\n")
      .map((line) => line.replaceAll("\\", ""))
      .filter((line) => line.includes("[rusty_v8 #2123]("));
    expect(rows).toHaveLength(1);
    expect(rows[0]!.split(" | ")).toContain("Deno");
  });
});
