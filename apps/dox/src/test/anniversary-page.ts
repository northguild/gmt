/** What a reader reaches on an anniversary tool's page, by role and name. */
import { screen, within } from "@testing-library/dom";
import { argsOfLink } from "./render-widget";

export function anniversaryPage(yearName: string) {
  const select = (name: string | RegExp) =>
    screen.getByRole("combobox", { name });
  return {
    select,
    preset: () => select(/Preset/),
    year: () =>
      screen.getByRole<HTMLInputElement>("textbox", { name: yearName }),
    slider: () =>
      screen.getByRole<HTMLInputElement>("slider", {
        name: `${yearName} slider`,
      }),
    day: () => screen.getByRole<HTMLInputElement>("textbox", { name: "Day" }),
    said: () => screen.getByRole("status"),
    marked: () =>
      within(screen.getByRole("list", { name: "Marked days" }))
        .queryAllByRole("listitem")
        .map((li) => li.textContent),
    linkArgs: (name: string) =>
      argsOfLink(screen.getByRole("link", { name }).getAttribute("href")!),
  };
}
