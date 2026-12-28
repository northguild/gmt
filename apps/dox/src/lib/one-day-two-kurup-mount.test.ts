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
import { expectNoAxeViolations, renderWidget } from "~/test/render-widget";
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

const date = () => screen.getByLabelText<HTMLInputElement>("Day");
/** A day of the month, by the start of its accessible name. */
const cell = (day: string) =>
  screen.getByRole("gridcell", { name: new RegExp(`^${day},`) });
const press = (name: string) => screen.getByRole("button", { name });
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
      screen.getByText("Wednesday Kliwon in both counts"),
    ).toBeInTheDocument();
  });

  it("shows NO SIGNAL in both plates and no days for a date the library refuses", async () => {
    await mount({ date: "" });
    for (const plate of plateTexts()) expect(plate).toContain("NO SIGNAL");
    expect(status()).toHaveTextContent("The text is not a date.");
    expect(screen.getByText("Choose a day above.")).toBeInTheDocument();
    expect(
      screen.queryByRole("gridcell", { name: /Asapon/ }),
    ).not.toBeInTheDocument();
    for (const name of ["Previous month", "Next month"]) {
      expect(press(name)).toHaveAttribute("aria-disabled", "true");
    }
  });

  it("titles the month and keys which number belongs to which count", async () => {
    const w = await mount({ date: "2026-12-27" });
    const title = screen.getByRole("heading", { name: "December 2026" });
    for (const words of ["Asapon, upper number", "Aboge, lower number"]) {
      expect(screen.getByText(words)).toBeInTheDocument();
    }
    await w.user.click(press("Next month"));
    expect(title).toHaveTextContent("January 2027");
  });

  it("names each day of the month in both counts", async () => {
    const w = await mount({ date: "2026-12-27" });
    expect(cell("11 December 2026")).toHaveAccessibleName(
      "11 December 2026, Friday Pahing. Asapon 1 Rejeb 1960. Aboge 29 Jumadilakhir 1960",
    );
    expect(cell("27 December 2026")).toHaveAttribute("aria-selected", "true");
    for (const line of [
      "Asapon: Jumadilakhir, then Rejeb from 11 December",
      "Aboge: Jumadilakhir, then Rejeb from 12 December",
    ]) {
      expect(screen.getByText(line)).toBeInTheDocument();
    }
    await expectNoAxeViolations(w.root);
  });

  it("picks a day pressed in the month, and moves by the keyboard", async () => {
    const w = await mount({ date: "2026-12-27" });
    await w.user.click(cell("11 December 2026"));
    expect(date()).toHaveValue("2026-12-11");
    expect(plateTexts()[0]).toContain("1 Rejeb 1960");
    await w.user.keyboard("{ArrowRight}{Enter}");
    expect(date()).toHaveValue("2026-12-12");
  });

  it("moves by a day beside the field and by a month on the calendar title row", async () => {
    const w = await mount({ date: "2026-06-17" });
    await w.user.click(press("Next day"));
    expect(date()).toHaveValue("2026-06-18");
    expect(status()).toHaveTextContent("Asapon: 2 Sura 1960");
    await w.user.click(press("Previous day"));
    await w.user.click(press("Next month"));
    expect(date()).toHaveValue("2026-07-17");
    await w.user.click(press("Previous month"));
    expect(date()).toHaveValue("2026-06-17");
    await w.user.selectOptions(preset(), "asapon-begins");
    expect(date()).toHaveValue("1936-03-24");
  });

  it("says why a count has no date", async () => {
    await mount({ date: "2052-08-26" });
    expect(plateTexts()[0]).toBe(
      "Asapon | no date | Runs 24 March 1936 to 25 August 2052.",
    );
    expect(
      screen.getByText("Asapon: Besar, then no date from 26 August"),
    ).toBeInTheDocument();
  });

  it("links each count's source and the other three Javanese tools", async () => {
    await mount();
    for (const name of [
      "Yogyakarta palace's article",
      "Antara report",
      "Mubarok thesis",
      "The Eight-Year Windu",
      "Weton Wheel",
      "Javanese Month Starts",
    ]) {
      expect(screen.getByRole("link", { name })).toHaveAttribute("href");
    }
  });
});
