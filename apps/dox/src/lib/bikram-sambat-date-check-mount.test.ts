/**
 * @vitest-environment jsdom
 */
import { screen, within } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  argsOfLink,
  expectNoAxeViolations,
  expectPresetKept,
  renderWidget,
} from "~/test/render-widget";
import { BIKRAM_PRESETS } from "~/data/bikram-sambat-date-check-presets";
import type { BikramSambatDateCheckArgs } from "./bikram-sambat-date-check";

installJsdomShims();

const entry = WIDGET_REGISTRY["showBikramSambatDateCheck"] as AnyWidgetEntry;

let live: Awaited<ReturnType<typeof renderWidget>> | null = null;
afterEach(() => {
  live?.destroy();
  live = null;
});

async function mount(args: BikramSambatDateCheckArgs = {}) {
  live = await renderWidget(entry, { args });
  return live;
}

const year = () =>
  screen.getByRole<HTMLInputElement>("textbox", {
    name: "Bikram Sambat year",
  });
const month = () => screen.getByRole("combobox", { name: "Month" });
const day = () =>
  screen.getByRole<HTMLInputElement>("textbox", { name: "Day" });
const date = () => screen.getByLabelText<HTMLInputElement>("ISO date");
const until = () =>
  screen.getByLabelText<HTMLInputElement>(
    "Years up to this ISO date (optional)",
  );
const preset = () => screen.getByRole("combobox", { name: /Preset/ });
/** The text on show: a slot also holds hidden samples that fix its size. */
const shown = (text: string | RegExp) =>
  screen.getByText(text, {
    ignore: "[aria-hidden], [aria-hidden] *, li, script, style",
  });
const grid = () => screen.getByRole("img", { name: /Days in each month/ });

describe("the Bikram Sambat Date Check", () => {
  it("opens on the date of a document, with its ISO date and year", async () => {
    const w = await mount();
    expect(year()).toHaveValue("2083");
    expect(month()).toHaveDisplayValue("M09 Poush");
    expect(day()).toHaveValue("9");
    expect(date()).toHaveValue("2026-12-24");
    expect(shown(/^Official: the months of this year/)).toBeInTheDocument();
    expect(shown("2083 BS, 365 days")).toBeInTheDocument();
    expect(grid()).toHaveAccessibleName(/Ashadh 32/);
    await expectNoAxeViolations(w.root);
  });

  it.each(BIKRAM_PRESETS.map((p) => [p.id, p] as const))(
    "sets and keeps preset %s",
    async (id, p) => {
      const { user } = await mount();
      const input = p.input;
      await expectPresetKept(
        user,
        preset(),
        id,
        "date" in input
          ? [[date(), input.date]]
          : [
              [year(), input.year],
              [day(), input.day],
            ],
      );
      expect(argsOfLink(live!.permalink())).toEqual(input);
    },
  );

  it("takes the side the reader edits last as the source", async () => {
    const { user } = await mount();
    await user.clear(day());
    await user.type(day(), "10");
    expect(date()).toHaveValue("2026-12-25");
    await user.clear(date());
    await user.type(date(), "2027-04-14");
    expect(year()).toHaveValue("2084");
    expect(month()).toHaveDisplayValue("M01 Vaishakh");
    expect(day()).toHaveValue("1");
    expect(shown(/^Prediction: no official calendar/)).toBeInTheDocument();
    expect(shown("2084 BS, 366 days, a prediction")).toBeInTheDocument();
    expect(argsOfLink(live!.permalink())).toEqual({ date: "2027-04-14" });
  });

  it("says why there is no date, and keeps what was typed", async () => {
    const { user } = await mount({ preset: "no-day-32-2083" });
    expect(shown("Shrawan 2083 has 31 days.")).toBeInTheDocument();
    expect(day()).toHaveValue("32");
    await user.clear(year());
    await user.type(year(), "1999");
    expect(
      shown(
        "No date in this calendar. This calendar has dates from 1943-04-14 to 2123-04-15.",
      ),
    ).toBeInTheDocument();
    await user.clear(year());
    await user.type(year(), "20x");
    expect(shown("⟨ NO SIGNAL — invalid input ⟩")).toBeInTheDocument();
    expect(year()).toHaveValue("20x");
  });

  it("counts the years to a second date", async () => {
    const { user } = await mount({ date: "2025-04-14" });
    await user.type(until(), "2026-04-14");
    expect(
      shown("Years up to the second date: 1 year in this calendar"),
    ).toBeInTheDocument();
  });

  it("chooses a day by a press on the grid", async () => {
    const { user } = await mount();
    // A day of the picture has no role or name of its own, so the press is aimed at its cell.
    /* oxlint-disable dox-test/no-class-query, testing-library/no-node-access */
    const row = within(grid()).getByText("M01 Vaishakh").parentElement!;
    const first = row.querySelector("[data-face]")!;
    /* oxlint-enable dox-test/no-class-query, testing-library/no-node-access */
    await user.click(first);
    expect(month()).toHaveDisplayValue("M01 Vaishakh");
    expect(day()).toHaveValue("1");
    expect(date()).toHaveValue("2026-04-14");
  });

  it("marks a month that starts on its published date", async () => {
    await mount({ date: "2017-02-12" });
    expect(within(grid()).getByText("M11 Falgun · published")).toBeVisible();
    expect(
      shown(
        "This month starts on its published date, 2017-02-12. The rule gives 2017-02-13.",
      ),
    ).toBeInTheDocument();
  });

  it("says how many published starts differ when the month has none", async () => {
    await mount();
    expect(
      shown(
        /^\d+ months from \d{4} to \d{4} BS start on a published date that is a day from the rule's\.$/,
      ),
    ).toBeInTheDocument();
  });

  it("opens its calls by their own button", async () => {
    const { user } = await mount();
    const toggle = screen.getByRole("button", {
      name: "Every call behind this date",
    });
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
  });

  it("shows the page of the year's band, with links to decisions by number", async () => {
    const { user } = await mount({ date: "2017-02-12" });
    await user.click(
      screen.getByRole("button", {
        name: "Months that start a day from the rule",
      }),
    );
    const links = screen.getAllByRole("link", { name: /^Decision \d+$/ });
    expect(links).toHaveLength(20);
  });
});
