/**
 * @vitest-environment jsdom
 *
 * Four Moon Days Planner as a reader uses it.
 */
import { screen, within } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { HOLY_DAY_NOTE } from "~/data/southeast-asian-lunar";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  expectNoAxeViolations,
  setRange,
  widgetFixture,
} from "~/test/render-widget";

installJsdomShims();

const { mount } = widgetFixture(
  WIDGET_REGISTRY["showFourMoonDaysPlanner"] as AnyWidgetEntry,
);
const summary = () => screen.getByRole("status", { name: "Summary" });
const year = () => screen.getByRole("textbox", { name: "Lunar year" });
const calendar = () => screen.getByRole("combobox", { name: "Calendar" });
const shows = (text: string) =>
  vi.waitFor(() => expect(summary()).toHaveTextContent(text));
/** The lines the copy button puts on the clipboard. */
async function copied(): Promise<string[]> {
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Copy the list" }));
  return (await navigator.clipboard.readText()).split("\n");
}

async function open(preset: string, says: string) {
  const view = await mount({ preset });
  await shows(says);
  return view;
}

describe("Four Moon Days Planner", () => {
  it("opens on a preset year with its counts, list and note", async () => {
    const view = await open("thai-2569", "52 moon days in 13 months");
    expect(summary()).toHaveTextContent("This year has month 8 twice.");
    expect(year()).toHaveValue("2569");
    expect(calendar()).toHaveDisplayValue("Thai lunar");
    expect(screen.getByText(HOLY_DAY_NOTE)).toBeVisible();
    const lines = await copied();
    expect(lines).toHaveLength(53);
    expect(lines.at(-1)).toBe(HOLY_DAY_NOTE);
    await expectNoAxeViolations(view.root);
  });

  it("pages through the months, four days a page", async () => {
    await open("lao-2571", "48 moon days in 12 months");
    const tab = (name: string) => screen.getByRole("tab", { name });
    expect(tab("Month M01")).toHaveAttribute("aria-selected", "true");
    await userEvent.click(
      screen.getByRole("button", { name: "Next: Month M02" }),
    );
    expect(tab("Month M02")).toHaveAttribute("aria-selected", "true");
    const page = screen.getByRole("tabpanel", { name: /^Month M02,/ });
    expect(within(page).getAllByRole("listitem")).toHaveLength(4);
  });

  it("keeps the days on screen when the calendar changes", async () => {
    await open("khmer-2569", "48 moon days");
    await userEvent.selectOptions(calendar(), "Khmer lunar");
    await userEvent.clear(year());
    await userEvent.type(year(), "2570");
    await shows("52 moon days");
    const [first] = await copied();
    await userEvent.selectOptions(calendar(), "Thai lunar");
    await shows("Lunar year 2569: 52 moon days");
    expect(year()).toHaveValue("2569");
    expect((await copied())[0]).toBe(first);
  });

  it("ends on the last of quick year changes", async () => {
    await open("thai-2569", "52 moon days");
    const slider = screen.getByRole("slider", { name: "Lunar year slider" });
    for (const next of [2570, 2571, 2572]) setRange(slider, next);
    await shows("Lunar year 2572:");
    expect(year()).toHaveValue("2572");
  });

  it("says there is no date before the calendar starts", async () => {
    await open("thai-2569", "52 moon days");
    await userEvent.clear(year());
    await userEvent.type(year(), "2534");
    await shows("Lunar year 2534: no date in this calendar.");
    expect(await copied()).toEqual([HOLY_DAY_NOTE]);
  });

  it("says NO SIGNAL for a cleared year", async () => {
    const view = await open("thai-2569", "52 moon days");
    await userEvent.clear(year());
    await shows("The library cannot read this year.");
    expect(within(view.root).getAllByText(/NO SIGNAL/).length).toBeGreaterThan(
      0,
    );
  });
});
