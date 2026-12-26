/** What the tests of a printed date check read on its page. Import only from a jsdom file. */
import { screen, within } from "@testing-library/dom";
import type { PrintedPreset } from "~/lib/printed-date-check";
import { argsOfLink, expectPresetKept } from "./render-widget";

export function printedFields(yearLabel: string) {
  const textbox = (name: string) =>
    screen.getByRole<HTMLInputElement>("textbox", { name });
  return {
    year: () => textbox(yearLabel),
    month: () => screen.getByRole("combobox", { name: "Month" }),
    day: () => textbox("Day"),
    date: () =>
      screen.getByLabelText<HTMLInputElement>(
        "ISO date on the paper (optional)",
      ),
    preset: () => screen.getByRole("combobox", { name: /Preset/ }),
    /** The sentence on show: the answer line also holds hidden samples that fix its size. */
    answer: (sentence: string) =>
      within(screen.getByRole("status")).getByText(sentence, {
        ignore: "[aria-hidden]",
      }),
  };
}

/** Chooses the preset and expects its values in the fields and in the permalink. */
export async function expectPrintedPreset(
  page: {
    user: Parameters<typeof expectPresetKept>[0];
    permalink(): string;
  },
  fields: ReturnType<typeof printedFields>,
  { id, year, monthCode, day, date }: PrintedPreset,
): Promise<void> {
  await expectPresetKept(page.user, fields.preset(), id, [
    [fields.year(), year],
    [fields.day(), day],
    [fields.date(), date],
  ]);
  expect(argsOfLink(page.permalink())).toEqual({ year, monthCode, day, date });
}
