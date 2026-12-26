/**
 * @vitest-environment jsdom
 */
import { screen, waitFor, within } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
  type LoadedWidget,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  expectNoAxeViolations,
  renderWidget,
  setRange,
} from "~/test/render-widget";
import {
  mountDaysBeforeNewYear,
  renderDaysBeforeNewYearTemplate,
  type DaysArgs,
} from "./days-before-new-year-mount";

installJsdomShims();

const entry = WIDGET_REGISTRY["showDaysBeforeNewYear"] as AnyWidgetEntry;
const tool: LoadedWidget<DaysArgs> = {
  renderTemplate: renderDaysBeforeNewYearTemplate,
  mount: mountDaysBeforeNewYear,
};

let live: Awaited<ReturnType<typeof renderWidget>> | null = null;
afterEach(() => {
  live?.destroy();
  live = null;
});

async function mount(args: DaysArgs = {}) {
  live = await renderWidget(tool as LoadedWidget<never>, { args });
  return live;
}

const year = () => screen.getByRole("textbox", { name: "ISO year" });
const slider = () => screen.getByRole("slider", { name: "ISO year slider" });
const preset = () => screen.getByRole("combobox", { name: /Preset/ });
const status = () => screen.getByRole("status");
const lane = (name: string) => screen.getByRole("group", { name });
const table = (name: string) =>
  screen.getByRole("table", { name: new RegExp(`^${name}`), hidden: true });

describe("The Days Before New Year", () => {
  it("opens on 2024, where only Fasli has a sixth day", async () => {
    const w = await mount();
    expect(preset()).toHaveDisplayValue("2024, with a leap day");
    expect(status()).toHaveTextContent(
      "Shahenshahi: 5 Gatha days from 2024-08-10, new year 2024-08-15.",
    );
    expect(status()).toHaveTextContent(
      "Fasli: 6 Gatha days from 2024-03-15, new year 2024-03-21.",
    );
    expect(status()).toHaveTextContent(
      "Fasli has a sixth day in 2024: 2024-03-20.",
    );
    expect(
      screen.getByRole("heading", { name: "2. How the year ends in 2024" }),
    ).toBeInTheDocument();
    expect(
      within(lane("Fasli")).getByRole("img", {
        name: "Gatha day 6, Leap day (Avardad), 2024-03-20",
      }),
    ).toBeInTheDocument();
    expect(
      within(lane("Shahenshahi")).queryByRole("img", { name: /^Gatha day 6/ }),
    ).not.toBeInTheDocument();
    expect(table("Shahenshahi")).toHaveTextContent("2024-08-14");
    await expectNoAxeViolations(w.root);
  });

  it("is the chat rail's widget, opened on a preset", async () => {
    live = await renderWidget(entry, { args: { preset: "century-2100" } });
    expect(year()).toHaveValue("2100");
    expect(status()).toHaveTextContent(
      "All three calendars have five Gatha days in 2100.",
    );
  });

  it("answers a year typed or dragged to", async () => {
    const { user } = await mount();
    await user.clear(year());
    await user.type(year(), "1900");
    expect(preset()).toHaveDisplayValue("Custom");
    expect(status()).toHaveTextContent("new year 1900-09-15");
    expect(screen.getByText(/projected back/)).toBeInTheDocument();

    setRange(slider(), 2100);
    await waitFor(() =>
      expect(status()).toHaveTextContent("new year 2100-07-28"),
    );
    expect(year()).toHaveValue("2100");
  });

  it("reads NO SIGNAL for text that is no year, and asks for an empty one", async () => {
    const { user } = await mount();
    await user.clear(year());
    await user.type(year(), "abcd");
    expect(screen.getAllByText(/NO SIGNAL/).length).toBeGreaterThan(0);
    expect(status()).toHaveTextContent("No signal.");

    await user.clear(year());
    expect(status()).toHaveTextContent("Give a year.");
    expect(within(status()).queryByText(/NO SIGNAL/)).not.toBeInTheDocument();
  });
});
