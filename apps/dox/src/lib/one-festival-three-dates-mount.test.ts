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
import { renderHtml } from "~/widgets/test-fixture";
import {
  mountOneFestivalThreeDates,
  renderOneFestivalThreeDatesTemplate,
  type FestivalArgs,
} from "./one-festival-three-dates-mount";

installJsdomShims();

const entry = WIDGET_REGISTRY["showOneFestivalThreeDates"] as AnyWidgetEntry;
const tool: LoadedWidget<FestivalArgs> = {
  renderTemplate: renderOneFestivalThreeDatesTemplate,
  mount: mountOneFestivalThreeDates,
};

let live: Awaited<ReturnType<typeof renderWidget>> | null = null;
afterEach(() => {
  live?.destroy();
  live = null;
});

async function mount(args: FestivalArgs = {}) {
  live = await renderWidget(tool as LoadedWidget<never>, { args });
  await waitFor(() =>
    expect(chart()).toHaveAccessibleName(/1800 to 2200\. Shahenshahi/),
  );
  return live;
}

const festival = () => screen.getByRole("combobox", { name: "Festival" });
const month = () => screen.getByRole("combobox", { name: "Month" });
const day = () => screen.getByRole("textbox", { name: "Day" });
const year = () => screen.getByRole("textbox", { name: "ISO year" });
const slider = () => screen.getByRole("slider", { name: "ISO year slider" });
const preset = () => screen.getByRole("combobox", { name: /Preset/ });
const status = () => screen.getByRole("status");
const chart = () => screen.getByRole("img", { name: /1800 to 2200/ });

describe("One Festival, Three Dates", () => {
  it("opens on the new year of 2026", async () => {
    const w = await mount();
    expect(preset()).toHaveDisplayValue("New year, 2026");
    expect(status()).toHaveTextContent("Shahenshahi: 2026-08-15.");
    expect(status()).toHaveTextContent("From the first to the last: 147 days.");
    expect(
      screen.getByRole("heading", { name: "2. Three dates in 2026" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("table", {
        name: "Shahenshahi, 8 years of New year (Navroz)",
      }),
    ).toHaveTextContent("15 Aug");
    await expectNoAxeViolations(w.root);
  });

  it("is the chat rail's widget, opened on a preset", async () => {
    live = await renderWidget(entry, { args: { preset: "mehergan-2136" } });
    expect(year()).toHaveValue("2136");
    expect(status()).toHaveTextContent("this day twice in 2136");
  });

  it("follows the festival, then the reader's own month and day", async () => {
    const { user } = await mount();
    await user.selectOptions(festival(), "tirgan");
    expect(month()).toHaveDisplayValue("M04 Tir");
    expect(day()).toHaveValue("13");
    await waitFor(() => expect(chart()).toHaveAccessibleName(/^Tirgan/));

    await user.clear(day());
    await user.type(day(), "20");
    expect(festival()).toHaveDisplayValue("Another day");
    expect(preset()).toHaveDisplayValue("Custom");
    await waitFor(() =>
      expect(chart()).toHaveAccessibleName(/^M04 Tir, day 20,/),
    );
  });

  it("answers a year typed or dragged to", async () => {
    const { user } = await mount();
    await user.clear(year());
    await user.type(year(), "1800");
    expect(status()).toHaveTextContent("202 days");
    expect(screen.getByText(/are projected back/)).toBeInTheDocument();

    setRange(slider(), 2100);
    await waitFor(() => expect(status()).toHaveTextContent("129 days"));
    expect(year()).toHaveValue("2100");
  });

  it("says the chart's span for a year outside it", async () => {
    const { user } = await mount();
    await user.clear(year());
    await user.type(year(), "2300");
    expect(
      screen.getByText("The chart covers 1800 to 2200."),
    ).toBeInTheDocument();
    expect(status()).toHaveTextContent("Shahenshahi: 2300-");
  });

  it("reads NO SIGNAL for text that is no year, and asks for an empty day", async () => {
    const { user } = await mount();
    await user.clear(year());
    await user.type(year(), "abcd");
    expect(screen.getAllByText(/NO SIGNAL/).length).toBeGreaterThan(0);
    expect(status()).toHaveTextContent("No signal.");

    await user.clear(day());
    await user.clear(year());
    await user.type(year(), "2026");
    expect(status()).toHaveTextContent("Give a month and a day.");
    expect(within(status()).queryByText(/NO SIGNAL/)).not.toBeInTheDocument();
  });

  it("writes nothing more once its signal is aborted during the scan", async () => {
    const controller = new AbortController();
    const fixture = renderHtml(renderOneFestivalThreeDatesTemplate("t", {}));
    const root = fixture.first();
    try {
      const mounted = mountOneFestivalThreeDates(root, {}, controller.signal);
      await waitFor(() => expect(root).toHaveAttribute("aria-busy", "true"));
      controller.abort();
      await mounted;
      // Every slice already queued runs before this timer does.
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(within(root).getByRole("img")).toHaveAccessibleName(
        /Nothing read\./,
      );
    } finally {
      controller.abort();
    }
  });
});
