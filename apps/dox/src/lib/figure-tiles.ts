/**
 * One headline figure, and a list of them as Markdown. `FigureTiles.astro` draws the list on a
 * page and `tilesMarkdown` prints it on the text surfaces, so the two read the same list.
 */
export interface Figure {
  value: string;
  label: string;
  /** Where the tile links, when a section gives the detail. */
  href?: string;
}

/** Each figure with what it counts, one bullet each. */
export function tilesMarkdown(figures: readonly Figure[]): string {
  return ["", ...figures.map((f) => `- **${f.value}** ${f.label}`), ""].join(
    "\n",
  );
}
