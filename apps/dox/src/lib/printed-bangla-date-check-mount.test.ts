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
import { PRINTED_PRESETS } from "~/data/printed-bangla-date-check-presets";
import type { PrintedBanglaDateCheckArgs } from "./printed-bangla-date-check";

installJsdomShims();

const entry = WIDGET_REGISTRY["showPrintedBanglaDateCheck"] as AnyWidgetEntry;

let live: Awaited<ReturnType<typeof renderWidget>> | null = null;
afterEach(() => {
  live?.destroy();
  live = null;
});

async function mount(args: PrintedBanglaDateCheckArgs = {}) {
  live = await renderWidget(entry, { args });
  return live;
}

const year = () =>
  screen.getByRole<HTMLInputElement>("textbox", { name: "Bangla year" });
const month = () => screen.getByRole("combobox", { name: "Month" });
const day = () =>
  screen.getByRole<HTMLInputElement>("textbox", { name: "Day" });
const date = () =>
  screen.getByLabelText<HTMLInputElement>("ISO date on the paper (optional)");
const preset = () => screen.getByRole("combobox", { name: /Preset/ });
/** The sentence on show: the answer line also holds hidden samples that fix its size. */
const answer = (sentence: string) =>
  within(screen.getByRole("status")).getByText(sentence, {
    ignore: "[aria-hidden]",
  });

describe("the Printed Bangla Date Check", () => {
  it("opens on the pair two rules give", async () => {
    const w = await mount();
    expect(year()).toHaveValue("1430");
    expect(month()).toHaveDisplayValue("M11 Falgun");
    expect(day()).toHaveValue("30");
    expect(date()).toHaveValue("2024-03-14");
    expect(
      answer("The 1988 and 2019 rules give this pair."),
    ).toBeInTheDocument();
    await expectNoAxeViolations(w.root);
  });

  it.each(PRINTED_PRESETS.map((p) => [p.id, p] as const))(
    "sets and keeps preset %s",
    async (id, p) => {
      const { user } = await mount();
      await expectPresetKept(user, preset(), id, [
        [year(), p.year],
        [day(), p.day],
        [date(), p.date],
      ]);
      expect(argsOfLink(live!.permalink())).toEqual({
        year: p.year,
        monthCode: p.monthCode,
        day: p.day,
        date: p.date,
      });
    },
  );

  it("answers each edit, and returns to the lines with no ISO date", async () => {
    const { user } = await mount();
    await user.clear(date());
    expect(answer("The rules give two ISO dates.")).toBeInTheDocument();
    await user.selectOptions(month(), "M12");
    await user.clear(day());
    await user.type(day(), "31");
    expect(answer("No rule has this day in 1430.")).toBeInTheDocument();
    await user.clear(year());
    await user.type(year(), "14x");
    expect(answer("⟨ NO SIGNAL — invalid input ⟩")).toBeInTheDocument();
    expect(preset()).toHaveDisplayValue("Custom");
  });

  it("shows a refused ISO date on its own field", async () => {
    await mount({ year: 1430, monthCode: "M11", day: 30, date: "2024-02-30" });
    expect(date()).toBeInvalid();
    expect(date()).toHaveAccessibleDescription("⟨ NO SIGNAL — date refused ⟩");
  });
});
