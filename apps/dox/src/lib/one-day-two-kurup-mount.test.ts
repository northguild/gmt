/**
 * @vitest-environment jsdom
 */
import { screen } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
  type LoadedWidget,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import { plateTexts } from "~/test/plate-texts";
import {
  expectNoAxeViolations,
  renderWidget,
  setRange,
} from "~/test/render-widget";
import {
  createOneDayTwoKurupMount,
  renderOneDayTwoKurupTemplate,
  type TwoKurupArgs,
} from "./one-day-two-kurup-mount";

installJsdomShims();

const entry = WIDGET_REGISTRY["showOneDayTwoKurup"] as AnyWidgetEntry;
const fixed: LoadedWidget<TwoKurupArgs> = {
  renderTemplate: renderOneDayTwoKurupTemplate,
  mount: createOneDayTwoKurupMount(() => "2026-12-25"),
};

let live: Awaited<ReturnType<typeof renderWidget>> | null = null;
afterEach(() => {
  live?.destroy();
  live = null;
});

async function mount(args: TwoKurupArgs = {}) {
  live = await renderWidget(fixed as LoadedWidget<never>, { args });
  return live;
}

const date = () => screen.getByLabelText<HTMLInputElement>("Date");
const day = () =>
  screen.getByRole<HTMLInputElement>("slider", { name: "Day of the month" });
const preset = () => screen.getByRole("combobox", { name: /Preset/ });
const status = () => screen.getByRole("status");

describe("One Day, Two Kurup", () => {
  it("opens on the reader's day with the preset Today", async () => {
    const w = await mount();
    expect(date()).toHaveValue("2026-12-25");
    expect(preset()).toHaveDisplayValue("Today");
    expect(status()).toHaveTextContent("2026-12-25, Friday");
    await expectNoAxeViolations(w.root);
  });

  it.each([
    ["new-year-2026", "2026-06-17", "1 Sura 1960", "30 Besar 1959"],
    ["asapon-begins", "1936-03-24", "1 Sura 1867", "30 Besar 1866"],
    ["asapon-ends", "2052-08-25", "29 Besar 1986", "28 Besar 1986"],
    ["after-asapon", "2052-08-26", "no date", "29 Besar 1986"],
  ])("is the chat rail's widget on %s", async (id, iso, asapon, aboge) => {
    live = await renderWidget(entry, { args: { preset: id } });
    expect(date()).toHaveValue(iso);
    const [first, second] = plateTexts();
    expect(first).toContain(`Asapon | ${asapon}`);
    expect(second).toContain(`Aboge | ${aboge}`);
  });

  it("gives the year of the windu and the weton both counts share", async () => {
    await mount({ date: "2026-06-17" });
    expect(plateTexts()).toEqual([
      "Asapon | 1 Sura 1960 | Year 6 of the windu, Be",
      "Aboge | 30 Besar 1959 | Year 5 of the windu, Dal",
    ]);
    expect(
      screen.getByText("Wednesday Kliwon in both counts."),
    ).toBeInTheDocument();
  });

  it("shows NO SIGNAL in both plates for a date the library refuses", async () => {
    await mount({ date: "" });
    for (const plate of plateTexts()) expect(plate).toContain("NO SIGNAL");
    expect(status()).toHaveTextContent("The text is not a date.");
    expect(screen.getByRole("img", { name: /not read$/ })).toBeInTheDocument();
  });

  it("moves by the slider and by the month arrows", async () => {
    const w = await mount({ date: "2026-06-17" });
    setRange(day(), 17);
    expect(date()).toHaveValue("2026-06-18");
    expect(status()).toHaveTextContent("Asapon: 2 Sura 1960");
    await w.user.click(screen.getByRole("button", { name: "Next month" }));
    expect(date()).toHaveValue("2026-07-18");
    await w.user.click(screen.getByRole("button", { name: "Previous month" }));
    expect(date()).toHaveValue("2026-06-18");
    await w.user.selectOptions(preset(), "asapon-begins");
    expect(date()).toHaveValue("1936-03-24");
  });

  it("links each count's source", async () => {
    await mount();
    for (const name of [
      "Yogyakarta palace's article",
      "Antara report",
      "Mubarok thesis",
    ]) {
      expect(screen.getByRole("link", { name })).toHaveAttribute("href");
    }
  });
});
