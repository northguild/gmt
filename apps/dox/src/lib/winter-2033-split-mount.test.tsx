/**
 * @vitest-environment jsdom
 *
 * Winter 2033 Split end to end, through roles and accessible names, with the real library.
 * `renderWidget` owns the mount's abort signal and tears it down after each test.
 */
import { screen, within } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { WINTER_PRESETS } from "~/data/winter-2033-split-presets";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  expectNoAxeViolations,
  renderWidget,
  setRange,
  type RenderedWidget,
} from "~/test/render-widget";

installJsdomShims();

const loaded = WIDGET_REGISTRY["showWinter2033Split"] as AnyWidgetEntry;
let view: RenderedWidget | null = null;
afterEach(() => {
  view?.destroy();
  view = null;
});

const slider = () => screen.getByRole("slider", { name: "Day in the figure" });
const dateBox = () => screen.getByRole("textbox", { name: "ISO date" });
const preset = () => screen.getByRole("combobox", { name: "Preset" });

const mount = async (args: Record<string, unknown> = {}) => {
  view = await renderWidget(loaded, { args });
  await vi.waitFor(() => expect(view!.root).toHaveTextContent("2033-07-26"));
  return view;
};

describe("Winter 2033 Split", () => {
  it("opens on 22 December 2033 with three month codes", async () => {
    const { root } = await mount();
    expect(dateBox()).toHaveValue("2033-12-22");
    expect(slider()).toHaveAttribute("aria-valuetext", "2033-12-22");
    expect(root).toHaveTextContent("M11L");
    expect(root).toHaveTextContent(
      'convertDateToJapaneseLunisolarCalendar("2033-12-22", "leap-month-7")',
    );
    await expectNoAxeViolations(root);
  });

  it("fills the date field from the day the slider is on", async () => {
    await mount();
    setRange(slider(), 1);
    expect(dateBox()).toHaveValue("2033-07-27");
    expect(slider()).toHaveAttribute("aria-valuetext", "2033-07-27");
  });

  it("reads a typed date inside the figure, and one outside it", async () => {
    const { root } = await mount();
    await userEvent.clear(dateBox());
    await userEvent.type(dateBox(), "2033-08-25");
    expect(slider()).toHaveAttribute("aria-valuetext", "2033-08-25");
    expect(root).not.toHaveTextContent("outside this figure");

    await userEvent.clear(dateBox());
    await userEvent.type(dateBox(), "2025-07-25");
    expect(
      screen
        .getAllByRole("status")
        .filter((el) => el.textContent?.includes("is outside this figure.")),
    ).toHaveLength(1);
    expect(root).toHaveTextContent("2025-07-25 is outside this figure.");
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      "2025-07-25, outside the figure",
    );
  });

  it("says NO SIGNAL for a date the library refuses", async () => {
    const { root } = await mount({ date: "soon" });
    expect(root).toHaveTextContent("NO SIGNAL");
  });

  it("reads a lunar date, with the slider inert", async () => {
    const { root } = await mount();
    await userEvent.click(
      screen.getByRole("radio", { name: "From a lunar date" }),
    );
    expect(slider()).toBeDisabled();
    expect(root).toHaveTextContent("2033-09-08");
    expect(root).toHaveTextContent("2033-10-07");
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Month code" }),
      "M11L",
    );
    const day = screen.getByRole("textbox", { name: "Lunar day" });
    await userEvent.clear(day);
    await userEvent.type(day, "1");
    expect(root).toHaveTextContent("2033-12-22");
    expect(root).toHaveTextContent("no date");
    await expectNoAxeViolations(root);
  });

  it("opens each preset from the menu, and writes its id to the link", async () => {
    const view = await mount();
    for (const p of WINTER_PRESETS) {
      await userEvent.selectOptions(preset(), p.id);
      expect(preset()).toHaveValue(p.id);
      expect(view.permalink()).toContain(p.id);
    }
  });

  it("keeps a typed date and a lunar date in the link", async () => {
    const view = await mount();
    await userEvent.clear(dateBox());
    await userEvent.type(dateBox(), "2033-10-01");
    expect(preset()).toHaveValue("custom");
    expect(decodeURIComponent(view.permalink())).toContain("2033-10-01");

    await userEvent.click(
      screen.getByRole("radio", { name: "From a lunar date" }),
    );
    const day = screen.getByRole("textbox", { name: "Lunar day" });
    await userEvent.clear(day);
    await userEvent.type(day, "2");
    const link = decodeURIComponent(view.permalink());
    expect(link).toContain("lunar");
    expect(link).toContain("M08");
  });

  it("lists the month starts of one resolution at a time", async () => {
    await mount();
    const rows = screen.getByRole("table", {
      name: "Month starts in the split, leap month 11",
    });
    expect(within(rows).getAllByRole("row")).toHaveLength(8);
    expect(rows).toHaveTextContent("2033-08-25");
    expect(rows).toHaveTextContent("2034 M01");
  });

  it("stops listening when the mount is torn down", async () => {
    const view = await mount();
    const box = dateBox() as HTMLInputElement;
    const range = slider();
    view.destroy();
    setRange(range, 0);
    expect(box.value).not.toBe("2033-07-26");
  });
});
