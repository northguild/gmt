/**
 * @vitest-environment jsdom
 */
import { screen, within } from "@testing-library/dom";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  argsOfLink,
  expectNoAxeViolations,
  renderWidget,
  setRange,
} from "~/test/render-widget";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
  type LoadedWidget,
} from "~/components/ask/widget-registry";
import {
  createEightYearWinduMount,
  renderEightYearWinduTemplate,
  type EightYearWinduArgs,
} from "./eight-year-windu-mount";

installJsdomShims();

const fixed: LoadedWidget<EightYearWinduArgs> = {
  renderTemplate: renderEightYearWinduTemplate,
  mount: createEightYearWinduMount(() => "2026-12-23"),
};

let live: Awaited<ReturnType<typeof renderWidget>> | null = null;
afterEach(() => {
  live?.destroy();
  live = null;
});

async function mount(args: EightYearWinduArgs = {}) {
  live = await renderWidget(entry, { args });
  return live;
}

/** The registry's entry with the fixed day, so `permalink()` knows the widget's kind. */
const entry: AnyWidgetEntry = {
  ...(WIDGET_REGISTRY["showEightYearWindu"] as AnyWidgetEntry),
  load: () => Promise.resolve(fixed as LoadedWidget<never>),
};

const year = () =>
  screen.getByRole<HTMLInputElement>("textbox", { name: "Javanese year" });
const slider = () =>
  screen.getByRole("slider", { name: "Javanese year slider" });
const preset = () => screen.getByRole("combobox", { name: /Preset/ });
const radio = (name: string) => screen.getByRole("radio", { name });
const status = () => screen.getByRole("status");
const step = (word: "Previous" | "Next") =>
  screen.getByRole("button", { name: new RegExp(`^${word} windu`) });
const marks = () =>
  within(screen.getByRole("list", { name: "Marked days" }))
    .queryAllByRole("listitem")
    .map((li) => li.textContent);
const lanes = () => screen.getAllByRole("group", { name: /^\d{4} / });
const laneNames = () => lanes().map((l) => l.getAttribute("aria-label"));

describe("The Eight-Year Windu", () => {
  it("opens on the reader's Javanese year, in the Asapon count", async () => {
    const w = await mount();
    expect(year()).toHaveValue("1960");
    expect(preset()).toHaveDisplayValue("This windu");
    expect(radio("Asapon")).toBeChecked();
    expect(status()).toHaveTextContent(
      "1960, year 6 of 8, Be. 1 Sura is 2026-06-17 in Asapon. 1 Sura is 2026-06-18 in Aboge.",
    );
    expect(marks()).toHaveLength(16);
    await expectNoAxeViolations(w.root);
  });

  it.each([
    ["first-asapon-windu", "1867", "Asapon"],
    ["last-asapon-windu", "1986", "Asapon"],
    ["aboge-goes-on", "1987", "Aboge"],
    ["this-windu", "1960", "Asapon"],
  ])("opens the preset %s on year %s", async (id, expected, count) => {
    const { user } = await mount({ year: "1900" });
    await user.selectOptions(preset(), id);
    expect(year()).toHaveValue(expected);
    expect(radio(count)).toBeChecked();
    expect(preset()).toHaveValue(id);
  });

  it("opens a link on its year and count, and writes them back", async () => {
    const w = await mount({ year: "1987", kurup: "aboge" });
    expect(year()).toHaveValue("1987");
    expect(radio("Aboge")).toBeChecked();
    expect(screen.getByText(/Asapon has no date for this year/)).toBeVisible();
    expect(argsOfLink(w.permalink())).toEqual({ year: "1987", kurup: "aboge" });
  });

  it("changes the lanes with the count, and nothing in the grid or the plates", async () => {
    const { user } = await mount();
    const before = { marks: marks(), line: screen.getAllByText("2026-06-17") };
    const monthRow = () =>
      within(
        screen.getByRole("table", { name: /^Months of 1960 Be/, hidden: true }),
      ).getAllByRole("row", { hidden: true })[1];
    expect(monthRow()).toHaveTextContent("Sura2026-06-17");
    await user.click(radio("Aboge"));
    expect(monthRow()).toHaveTextContent("Sura2026-06-18");
    expect(marks()).toEqual(before.marks);
    expect(screen.getByText("2026-06-17")).toBeVisible();
  });

  it("steps a windu either way, keeping the year's place", async () => {
    const { user } = await mount();
    await user.click(step("Next"));
    expect(year()).toHaveValue("1968");
    expect(status()).toHaveTextContent("year 6 of 8, Be.");
    expect(step("Previous")).toHaveAccessibleName(
      "Previous windu, 1955 to 1962",
    );
    await user.click(step("Previous"));
    await user.click(step("Previous"));
    expect(year()).toHaveValue("1952");
    expect(laneNames()).toContain("1947 Alip");
  });

  it("moves the year by the slider and by a lane", async () => {
    const { user } = await mount();
    setRange(slider(), 1986);
    expect(year()).toHaveValue("1986");
    expect(laneNames()).toEqual([
      "1979 Alip",
      "1980 Ehe",
      "1981 Jimawal",
      "1982 Je",
      "1983 Dal",
      "1984 Be",
      "1985 Wawu",
      "1986 Jimakir",
    ]);
    await user.click(screen.getByRole("tab", { name: "1982 Je" }));
    expect(year()).toHaveValue("1982");
    expect(status()).toHaveTextContent("year 4 of 8, Je.");
  });

  it("shows NO SIGNAL for text that is no year", async () => {
    const { user, ...w } = await mount();
    await user.clear(year());
    expect(status()).toHaveTextContent("No signal.");
    expect(screen.getAllByText(/NO SIGNAL/).length).toBeGreaterThan(0);
    expect(marks()).toEqual([]);
    expect(step("Next")).toBeDisabled();
    expect(argsOfLink(w.permalink())).toEqual({ year: "", kurup: "asapon" });
  });
});
