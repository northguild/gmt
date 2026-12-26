/**
 * What a reader perceives of each plate of a term list: its caption and values without the
 * hidden width reserves, one string a plate.
 */
import { screen } from "@testing-library/dom";

// oxlint-disable testing-library/no-node-access -- the width reserves are aria-hidden nodes, and a plate has no role of its own to query within
const textOf = (el: Element): string => {
  const copy = el.cloneNode(true) as Element;
  for (const hidden of copy.querySelectorAll("[aria-hidden]")) hidden.remove();
  return copy.textContent!.replace(/\s+/g, " ").trim();
};

export const plateTexts = (): string[] =>
  screen.getAllByRole("term").map((term) =>
    [term, ...screen.getAllByRole("definition")]
      .filter((el) => el.parentElement === term.parentElement)
      .map(textOf)
      .join(" | "),
  );

/** The values drawn with the hatched edge of a difference, as `plateTexts` writes them. */
export const markedPlateValues = (): string[] =>
  screen
    .getAllByRole("definition")
    .filter((value) => value.hasAttribute("data-differs"))
    .map(textOf);
// oxlint-enable testing-library/no-node-access
