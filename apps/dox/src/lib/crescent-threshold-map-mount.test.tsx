/**
 * @vitest-environment jsdom
 *
 * Crescent Threshold Map's mount, on a stand-in library whose start is a step function of the two
 * values, so a trace costs nothing and every call can be counted.
 */
import { screen } from "@testing-library/dom";
import * as plain from "@northguild/gmt/plain";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  argsOfLink,
  expectNoAxeViolations,
  flushWidget,
  setRange,
  widgetFixture,
} from "~/test/render-widget";

const calls: { month: string; elongation: number; altitude: number }[] = [];

const start = (
  _year: number,
  month: string,
  _day: number,
  criterion: { minimumElongation: number; minimumAltitude: number },
): string => {
  const { minimumElongation: elongation, minimumAltitude: altitude } =
    criterion;
  calls.push({ month, elongation, altitude });
  const later = elongation > 8 || altitude > 5;
  return `2026-${month.slice(1)}-${later ? "02" : "01"}`;
};

vi.mock("~/lib/crescent-lib", () => ({
  loadCrescentLib: async () => ({
    crescent: { buildDateFromIslamicCrescentCalendarYear: start },
    plain,
  }),
}));

installJsdomShims();
beforeEach(() => (calls.length = 0));
afterEach(() => vi.restoreAllMocks());

const entry = WIDGET_REGISTRY["showCrescentThresholdMap"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);

const summary = () => screen.getByRole("status", { name: "Summary" });
const drawn = () =>
  vi.waitFor(() => expect(summary()).not.toHaveTextContent("drawing the map"));
const slider = (name: RegExp) => screen.getByRole("slider", { name });
const box = (name: RegExp) => screen.getByRole("textbox", { name });
const monthsRead = () => new Set(calls.map((call) => call.month));

describe("Crescent Threshold Map", () => {
  it("opens on the preset, with its date, the next change and the map", async () => {
    const view = await mount({});
    await drawn();
    expect(summary()).toHaveTextContent("M09 Ramadan starts on 2026-09-01.");
    expect(summary()).toHaveTextContent(
      "Next change: 2026-09-02, with elongation raised to 8.1°.",
    );
    expect(
      screen.getByRole("img", { name: /2026-09-01, 2026-09-02/ }),
    ).toBeInTheDocument();
    await expectNoAxeViolations(view.root);
  });

  it("makes no more than a call a step, and no trace, for a drag of ten", async () => {
    await mount({});
    await drawn();
    calls.length = 0;
    for (let i = 1; i <= 10; i += 1) {
      setRange(slider(/^Altitude at least/), 3 + i / 10);
    }
    await flushWidget();
    expect(calls.length).toBeGreaterThan(0);
    expect(calls.length).toBeLessThanOrEqual(10);
    expect(calls.at(-1)).toMatchObject({ altitude: 4 });
  });

  it("shows one value on the point, the slider and the field", async () => {
    const view = await mount({});
    await drawn();
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 200,
      height: 150,
    } as DOMRect);
    await view.user.pointer({
      keys: "[MouseLeft]",
      target: screen.getByRole("img"),
      coords: { clientX: 100, clientY: 90 },
    });
    expect(box(/^Elongation at least/)).toHaveValue("10");
    expect(box(/^Altitude at least/)).toHaveValue("6");
    expect(slider(/^Altitude at least/)).toHaveValue("6");
    expect(summary()).toHaveTextContent("starts on 2026-09-02.");
  });

  it("reads a typed value beyond the axes, and says it is off the map", async () => {
    const view = await mount({});
    await drawn();
    await view.user.clear(box(/^Elongation at least/));
    await view.user.type(box(/^Elongation at least/), "25");
    expect(summary()).toHaveTextContent("starts on 2026-09-02.");
    expect(summary()).toHaveTextContent("Next change: outside this map.");
    expect(screen.getByText("This pair is outside this map.")).toBeVisible();
  });

  it("marks the one field that is empty", async () => {
    const view = await mount({});
    await drawn();
    const altitude = box(/^Altitude at least/);
    await view.user.clear(altitude);
    await vi.waitFor(() => expect(altitude).toBeInvalid());
    expect(altitude).toHaveAccessibleDescription(/Nothing entered/);
    await view.user.type(altitude, "x");
    await vi.waitFor(() =>
      expect(altitude).toHaveAccessibleDescription(/Not a number/),
    );
    await view.user.clear(altitude);
    await view.user.type(altitude, "3");
    const zone = box(/^Time zone/);
    await view.user.clear(zone);
    await vi.waitFor(() => expect(zone).toBeInvalid());
    expect(zone).toHaveAccessibleDescription(/Nothing entered/);
    expect(altitude).toBeValid();
  });

  it("leaves the older trace when the month changes", async () => {
    const view = await mount({});
    await drawn();
    const month = screen.getByRole("combobox", { name: "Month" });
    calls.length = 0;
    await view.user.selectOptions(month, "M10");
    await view.user.selectOptions(month, "M11");
    await drawn();
    await flushWidget();
    expect(
      screen.getByRole("img", { name: /2026-11-01, 2026-11-02/ }),
    ).toBeInTheDocument();
    expect(monthsRead()).toContain("M11");
    const last = calls.map((call) => call.month).lastIndexOf("M10");
    expect(last).toBeLessThan(calls.map((c) => c.month).lastIndexOf("M11"));
  });

  it("reads nothing more once it is taken away during a trace", async () => {
    const view = await mount({});
    await drawn();
    await view.user.selectOptions(
      screen.getByRole("combobox", { name: "Month" }),
      "M10",
    );
    const status = summary();
    const said = status.textContent;
    view.destroy();
    const made = calls.length;
    await flushWidget();
    expect(calls.length).toBe(made);
    expect(status).toHaveTextContent(said);
  });

  it("comes back from its own link", async () => {
    const view = await mount({ month: "M10", altitude: "4" });
    await drawn();
    expect(argsOfLink(view.permalink())).toMatchObject({
      month: "M10",
      altitude: "4",
    });
  });
});
