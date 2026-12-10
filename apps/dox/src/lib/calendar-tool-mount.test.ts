/**
 * @vitest-environment jsdom
 *
 * What the shared calendar mount does with a reader who acts while the library loads: the
 * preset they chose is kept, and the widget draws the table for it.
 */
import { screen, within } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
  type LoadedWidget,
} from "~/components/ask/widget-registry";
import { calendarLib } from "~/test/calendar-lib";
import { installJsdomShims } from "~/test/jsdom-shims";
import { renderWidget } from "~/test/render-widget";
import type { CalendarLib } from "./calendar-lib";

const gate = vi.hoisted(() => ({ open: () => {}, now: false }));

vi.mock("./calendar-lib", () => ({
  loadCalendarLib: () =>
    new Promise<CalendarLib>((done) => {
      gate.open = () => done(calendarLib as unknown as CalendarLib);
      if (gate.now) gate.open();
    }),
}));

installJsdomShims();

const entry = WIDGET_REGISTRY["showLunarBirthday"] as AnyWidgetEntry;

afterEach(() => {
  gate.now = false;
});

describe("a reader who acts before the library has loaded", () => {
  it("keeps the preset they chose instead of the first one", async () => {
    await entry.load();
    const mounting = renderWidget(entry, { args: {} });
    const preset = await screen.findByRole("combobox", { name: "Preset" });
    await userEvent.selectOptions(preset, "leap-second");

    gate.open();
    const rendered = await mounting;
    try {
      expect(preset).toHaveValue("leap-second");
      expect(
        within(
          screen.getByRole("table", {
            name: "The birthday in eight consecutive years",
          }),
        ).getAllByRole("row"),
      ).toHaveLength(9);
    } finally {
      rendered.destroy();
    }
  });

  it("keeps a preset chosen before the page script ran", async () => {
    const loaded = await entry.load();
    gate.now = true;
    const early: LoadedWidget<never> = {
      renderTemplate: loaded.renderTemplate,
      mount: async (root, args, signal) => {
        // What the reader did to the server-rendered page before this script started.
        within(root).getByRole<HTMLSelectElement>("combobox", {
          name: "Preset",
        }).value = "leap-second";
        return loaded.mount(root, args, signal);
      },
    };
    const rendered = await renderWidget(early, { args: {} });
    try {
      expect(screen.getByRole("combobox", { name: "Preset" })).toHaveValue(
        "leap-second",
      );
    } finally {
      rendered.destroy();
    }
  });
});
