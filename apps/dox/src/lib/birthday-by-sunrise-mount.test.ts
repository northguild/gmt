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
  mountBirthdayBySunrise,
  renderBirthdayBySunriseTemplate,
  type BirthdayArgs,
} from "./birthday-by-sunrise-mount";

installJsdomShims();

const entry = WIDGET_REGISTRY["showBirthdayBySunrise"] as AnyWidgetEntry;
const tool: LoadedWidget<BirthdayArgs> = {
  renderTemplate: renderBirthdayBySunriseTemplate,
  mount: mountBirthdayBySunrise,
};

let live: Awaited<ReturnType<typeof renderWidget>> | null = null;
afterEach(() => {
  live?.destroy();
  live = null;
});

async function mount(args: BirthdayArgs = {}) {
  live = await renderWidget(tool as LoadedWidget<never>, { args });
  return live;
}

const date = () => screen.getByLabelText("Birth date");
const sunrise = () => screen.getByLabelText("Time of birth");
const first = () =>
  screen.getByRole("textbox", { name: "First birthday shown" });
const slider = () =>
  screen.getByRole("slider", { name: "First birthday shown slider" });
const preset = () => screen.getByRole("combobox", { name: /Preset/ });
const status = () => screen.getByRole("status");
const lane = (name: string) => screen.getByRole("group", { name });

describe("Birthday by Sunrise", () => {
  it("opens on a birth after sunrise", async () => {
    const w = await mount();
    expect(preset()).toHaveDisplayValue("16 July 1980, after sunrise");
    expect(status()).toHaveTextContent(
      "The day began at sunrise on 1980-07-16.",
    );
    expect(status()).toHaveTextContent(
      "The Shahenshahi and Kadmi birthdays always fall on the same ISO date.",
    );
    expect(
      within(lane("Zoroastrian day")).getByRole("img", { name: "Your birth" }),
    ).toBeInTheDocument();
    await expectNoAxeViolations(w.root);
  });

  it("is the chat rail's widget, opened on a preset", async () => {
    live = await renderWidget(entry, {
      args: { preset: "before-sunrise-1980" },
    });
    expect(sunrise()).toHaveDisplayValue("Before sunrise");
    expect(status()).toHaveTextContent(
      "Before sunrise it is still the day before, 1980-07-15.",
    );
  });

  it("takes the day before when the birth is before sunrise", async () => {
    const { user } = await mount();
    await user.selectOptions(sunrise(), "Before sunrise");
    expect(preset()).toHaveDisplayValue("16 July 1980, before sunrise");
    expect(status()).toHaveTextContent("born 1349 M11 24");
  });

  it("answers a birthday number typed or dragged to", async () => {
    const { user } = await mount();
    await user.clear(first());
    await user.type(first(), "1");
    expect(preset()).toHaveDisplayValue("Custom");
    expect(status()).toHaveTextContent("The 1st birthday.");

    setRange(slider(), 120);
    await waitFor(() =>
      expect(status()).toHaveTextContent("The 120th birthday."),
    );
    expect(first()).toHaveValue("120");
  });

  it("keeps a leap-day birthday as the reader chooses", async () => {
    const { user } = await mount({ preset: "leap-day-2000" });
    expect(status()).toHaveTextContent("Fasli: born 1369 M13 6");
    expect(status()).toHaveTextContent("fifth Gatha day");
    await user.selectOptions(
      screen.getByLabelText("If the day does not exist"),
      "Give no date",
    );
    expect(status()).toHaveTextContent("Fasli has no such day in this year.");
  });

  it("asks for an empty date and number", async () => {
    const { user } = await mount();
    await user.clear(first());
    expect(status()).toHaveTextContent("Give a birthday number.");
    await user.clear(date());
    expect(status()).toHaveTextContent("Give a birth date.");
    expect(within(status()).queryByText(/NO SIGNAL/)).not.toBeInTheDocument();
  });

  it("reads NO SIGNAL for a seeded date that is no date", async () => {
    await mount({ date: "last spring" });
    expect(screen.getAllByText(/NO SIGNAL/).length).toBeGreaterThan(0);
    expect(status()).toHaveTextContent("No signal.");
  });
});
