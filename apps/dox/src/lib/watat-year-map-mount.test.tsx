/**
 * @vitest-environment jsdom
 *
 * Watat Year Map end to end, through roles and accessible names the way a reader meets the page.
 * The loader hands the widget the real library. `widgetFixture` owns the mount's abort signal and
 * tears it down after each test.
 */
import { screen } from "@testing-library/dom";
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
import { ROW_WIDTH } from "./watat-year-map";

installJsdomShims();

const entry = WIDGET_REGISTRY["showWatatYearMap"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);

const firstYear = () =>
  screen.getByRole("textbox", { name: "First year of the window (ME)" });
const chosen = () => screen.getByRole("textbox", { name: "Chosen year (ME)" });
const summary = () => screen.getByRole("status", { name: "Summary" });

describe("watat year map", () => {
  it("reads the window and the chosen year of a preset", async () => {
    const view = await mount({ preset: "since-1312" });
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("Years 1292 to 1481"),
    );
    expect(summary()).toHaveTextContent("Year 1377 is a big watat year");
    expect(summary()).not.toHaveTextContent(/NO SIGNAL|cannot read/);
    await expectNoAxeViolations(view.root);
  });

  it("names every year of the grid for a screen reader", async () => {
    await mount({ preset: "since-1312" });
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("Years 1292 to 1481"),
    );
    expect(screen.getByText(/year 1377: .*Big watat year/)).toBeInTheDocument();
  });

  it("chooses another year when it is typed", async () => {
    const view = await mount({ preset: "since-1312" });
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("Years 1292 to 1481"),
    );
    await view.user.clear(chosen());
    await view.user.type(chosen(), "1380");
    await vi.waitFor(() => expect(summary()).toHaveTextContent("Year 1380 is"));
  });

  it("moves the window a row at a time with the year slider", async () => {
    await mount({ preset: "since-1312" });
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("Years 1292 to 1481"),
    );
    const slider = screen.getByRole("slider", { name: "Year slider" });
    expect(slider).toHaveAttribute("step", String(ROW_WIDTH));
    setRange(slider, 1292 + ROW_WIDTH);
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent(
        `Years ${1292 + ROW_WIDTH} to ${1481 + ROW_WIDTH}`,
      ),
    );
  });

  it("reads years before the first the library reads as no date, not NO SIGNAL", async () => {
    await mount({ preset: "first-years" });
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("Years 1216 to 1405"),
    );
    expect(summary()).not.toHaveTextContent(/NO SIGNAL|cannot read/);
  });

  it("says text the library refuses cannot be read, and recovers", async () => {
    const view = await mount({ preset: "since-1312", year: "abc" });
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("The library cannot read this year."),
    );
    await view.user.clear(chosen());
    await view.user.type(chosen(), "1377");
    await vi.waitFor(() => expect(summary()).toHaveTextContent("Year 1377 is"));
    expect(summary()).not.toHaveTextContent(/NO SIGNAL|cannot read/);
  });

  it("says a first year that is no whole number cannot be read", async () => {
    await mount({ firstYear: "abc", year: "1377" });
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("The library cannot read this year."),
    );
    expect(firstYear()).toHaveValue("abc");
  });
});
