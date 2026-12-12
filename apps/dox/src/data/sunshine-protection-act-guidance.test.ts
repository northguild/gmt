import type { FigureVisual } from "./clock-change-figure";
import { partsText, type KeyBlock, type KeyPart } from "./clock-change-text";
import {
  GENERAL_HEADING,
  SOFTWARE_HEADING,
  US_GENERAL,
  US_SOFTWARE,
} from "./sunshine-protection-act-guidance";
import { STATES } from "./sunshine-protection-act-proposals";
import { STANCES, stanceCounts } from "./sunshine-protection-act-studies";

/** The cells of a table-like visual's rows; none for any other visual. */
const rowsOf = (visual: FigureVisual): KeyPart[][][] => {
  if (visual.kind === "table") return visual.rows;
  if (visual.kind === "pages") return visual.twin.rows;
  if (visual.kind === "stances")
    return visual.rows.map((row) => [[row.name], [row.what], row.finding]);
  return [];
};

/** The runs of text a block holds: paragraphs, list items, and the cells of a table's rows. */
const runsOf = (block: KeyBlock): KeyPart[][] => {
  if (block.kind === "p") return [block.parts];
  if (block.kind === "ol") return block.items;
  return rowsOf(block.visual).map((r) => r.flat());
};

const US_GUIDANCE = [...US_GENERAL, ...US_SOFTWARE];

const text = (): string[] =>
  US_GUIDANCE.flatMap((card) => [
    card.heading,
    ...card.blocks.flatMap((block) =>
      block.kind === "visual" && rowsOf(block.visual).length > 0
        ? rowsOf(block.visual).map((row) =>
            row.map((cell) => partsText(cell)).join(" | "),
          )
        : runsOf(block).map((parts) => partsText(parts)),
    ),
  ]);

/** Blocks that state no claim of their own: the pointer to the checkers and the site's own tools. */
const CLAIM_FREE: ReadonlySet<string> = new Set([
  "sunshine-notice:1",
  "sunshine-saved:0",
  "sunshine-find-and-fix:0",
]);

describe("US_GUIDANCE", () => {
  it("links a source in every block that states a claim", () => {
    const missing: string[] = [];
    for (const card of US_GUIDANCE)
      card.blocks.forEach((block, index) => {
        const runs = runsOf(block);
        const claimFree = CLAIM_FREE.has(`${card.id}:${index}`);
        for (const parts of runs) {
          const linked = parts.some(
            (part) =>
              typeof part === "object" &&
              "href" in part &&
              part.href.startsWith("https://"),
          );
          if (!claimFree && !linked)
            missing.push(`${card.id}:${index} ${partsText(parts)}`);
        }
      });
    expect(missing).toEqual([]);
  });

  it("has three cards for everyone and three for software, under two headings", () => {
    expect(US_GENERAL).toHaveLength(3);
    expect(US_SOFTWARE).toHaveLength(3);
    expect(GENERAL_HEADING).toBe("If the clocks stop changing");
    expect(SOFTWARE_HEADING).toBe("What it changes for software");
  });

  it("names no law, bill or legislature", () => {
    for (const line of text()) {
      expect(line).not.toMatch(
        /\b(Congress|Senate|House|Act|bill|statute|section|exempt|compliant|legal)\b/i,
      );
    }
  });

  it("counts and names the states that wait on other states from the data", () => {
    expect(text()).toContain(
      "Seven states tie their switch to other states: Delaware, Oregon, Idaho, Utah, Wyoming, Montana and Colorado. See research notes on the 19 states.",
    );
    const tied = STATES.filter(
      (row) => row.kind === "adopted" && "waitsOn" in row && row.waitsOn,
    );
    expect(tied).toHaveLength(7);
  });

  it("counts the research sources by position, then names the review that finds both ways", () => {
    const health = US_GENERAL.find((card) => card.id === "sunshine-health");
    const [plates, review] = health?.blocks ?? [];
    if (plates?.kind !== "visual" || plates.visual.kind !== "plates")
      throw new Error("the research card has no plates");
    expect(plates.visual.plates.map((plate) => plate.caption)).toEqual([
      ...STANCES,
    ]);
    expect(plates.visual.plates.map((plate) => plate.value)).toEqual(
      stanceCounts().map(String),
    );
    // Each plate wears its position's series colour, the colour of that position's marker in the table.
    expect(plates.visual.plates.map((plate) => plate.series)).toEqual([
      1, 2, 3, 4,
    ]);
    if (review?.kind !== "p") throw new Error("no review sentence");
    expect(partsText(review.parts)).toMatch(/157 studies/);
  });
});
