/**
 * @vitest-environment jsdom
 *
 * Buddhist Year Check as a reader uses it.
 */
import { screen } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  expectNoAxeViolations,
  setRange,
  widgetFixture,
} from "~/test/render-widget";
import { ORDER_HINT } from "./calendar-systems";
import { HOLY_DAY_NOTE } from "~/data/southeast-asian-lunar";
import { PRINTED_NOTE } from "./buddhist-year-check-template";

installJsdomShims();

const { mount } = widgetFixture(
  WIDGET_REGISTRY["showBuddhistYearCheck"] as AnyWidgetEntry,
);
const summary = () => screen.getByRole("status", { name: "Summary" });
const dateField = () => screen.getByRole("textbox", { name: "Date (ISO)" });
const button = (name: string) => screen.getByRole("button", { name });
const shows = (text: string) =>
  vi.waitFor(() => expect(summary()).toHaveTextContent(text));
const readyTo = (name: string) =>
  vi.waitFor(() =>
    expect(button(name)).not.toHaveAttribute("aria-disabled", "true"),
  );

async function open(preset: string) {
  const view = await mount({ preset });
  await shows("Next change:");
  return view;
}

describe("Buddhist Year Check", () => {
  it("reads the four numbers, with the notes the page always shows", async () => {
    const view = await open("january-2026");
    expect(summary()).toHaveTextContent(
      "2026-01-15. Cambodia 2569. Laos 2568. Thailand 2569. Software calendar 2569.",
    );
    for (const note of [HOLY_DAY_NOTE, ORDER_HINT, PRINTED_NOTE]) {
      expect(screen.getByText(note)).toBeVisible();
    }
    await expectNoAxeViolations(view.root);
  });

  it("walks the change days forward, over a year end, and back", async () => {
    await open("january-2026");
    const user = userEvent.setup();
    const press = async (name: string, lands: string) => {
      await readyTo(name);
      await user.click(button(name));
      await vi.waitFor(() => expect(dateField()).toHaveValue(lands), {
        timeout: 5000,
      });
    };
    await press("Next change", "2026-04-16");
    await press("Next change", "2026-05-02");
    await press("Next change", "2027-01-01");
    await press("Previous change", "2026-05-02");
  });

  it("moves the chosen day without reading the year again", async () => {
    await open("january-2026");
    await readyTo("Next change");
    setRange(screen.getByRole("slider", { name: "Day slider" }), 121);
    expect(dateField()).toHaveValue("2026-05-01");
    expect(button("Next change")).not.toHaveAttribute("aria-disabled");
    expect(summary()).toHaveTextContent(
      "Next change: 2026-05-02, Khmer lunar.",
    );
  });

  it("names the next change when it falls in the following year", async () => {
    await open("january-2026");
    await userEvent.clear(dateField());
    await userEvent.type(dateField(), "2026-12-23");
    await shows(
      "Next change: 2027-01-01, Thai lunar and the software calendar.",
    );
  });

  it("says typed text that is no date cannot be read", async () => {
    await open("january-2026");
    await userEvent.clear(dateField());
    await userEvent.type(dateField(), "soon");
    await shows("The library cannot read this date.");
  });

  it("steps the year, keeping the month and day", async () => {
    await open("january-2026");
    await userEvent.click(button("Next year"));
    expect(dateField()).toHaveValue("2027-01-15");
    await shows("2027-01-15.");
  });
});
