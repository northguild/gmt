/**
 * The /upstream/ cards' filter and "Show all" button. Every card is in the HTML, so the page reads
 * without JavaScript; this only hides. The controls start hidden and are shown here, so a page
 * without the script offers no button that does nothing.
 *
 * A filter button is a toggle (`aria-pressed`): pressing it shows its group, pressing it again
 * shows every card. The count line is a polite live region.
 */

/** How many cards show before "Show all". Kept here, as `upstream-cards.ts` loads every filing. */
export const FIRST_CARDS = 12;

export function mountUpstreamFilter(
  root: HTMLElement,
  { signal }: { signal: AbortSignal },
): void {
  const controls = root.querySelector<HTMLElement>("[data-controls]");
  const count = root.querySelector<HTMLElement>("[data-count]");
  const showAll = root.querySelector<HTMLButtonElement>(
    "[data-show-all] button",
  );
  const buttons = [
    ...root.querySelectorAll<HTMLButtonElement>("[data-filters] button"),
  ];
  const cards = [...root.querySelectorAll<HTMLElement>("[data-filter]")];
  if (!controls || !count || !showAll) {
    throw new Error("upstream cards markup is missing a control");
  }

  let selected: string | null = null;
  let expanded = false;

  const render = (): void => {
    const matches = cards.filter(
      (card) => selected === null || card.dataset.filter === selected,
    );
    const shown = new Set(expanded ? matches : matches.slice(0, FIRST_CARDS));
    for (const card of cards) card.hidden = !shown.has(card);
    for (const button of buttons) {
      button.setAttribute(
        "aria-pressed",
        String(button.id === `upstream-filter-${selected}`),
      );
    }
    showAll.textContent = `Show all ${matches.length}`;
    showAll.hidden = shown.size === matches.length;
    count.textContent = `Showing ${shown.size} of ${matches.length} reports.`;
  };

  for (const button of buttons) {
    button.addEventListener(
      "click",
      () => {
        const id = button.id.replace("upstream-filter-", "");
        selected = selected === id ? null : id;
        expanded = false;
        render();
      },
      { signal },
    );
  }
  showAll.addEventListener(
    "click",
    () => {
      const next = cards.filter((card) => card.hidden);
      expanded = true;
      render();
      // The button is now hidden, so focus goes to the first card it revealed.
      next
        .find((card) => !card.hidden)
        ?.querySelector("a")
        ?.focus();
    },
    { signal },
  );

  controls.hidden = false;
  render();
}
