/** How a test reaches one of the published-dates notes of a page that has more than one. */
import { screen } from "@testing-library/dom";

/** The one published-dates note whose sentence holds `words`: two calendars each have one. */
export const publishedNoteSaying = (words: string): HTMLElement =>
  screen
    .getAllByRole("note", { name: "Published dates", hidden: true })
    .find((note) => note.textContent.includes(words))!;
