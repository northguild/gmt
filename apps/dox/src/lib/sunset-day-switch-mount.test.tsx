/**
 * @vitest-environment jsdom
 *
 * The Sunset Day Switch end to end, through roles and accessible names the way a reader meets the
 * page. `widgetFixture` owns the mount's abort signal and tears it down after each test.
 */
import { screen } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import { expectNoAxeViolations, widgetFixture } from "~/test/render-widget";

installJsdomShims();

const entry = WIDGET_REGISTRY["showSunsetDaySwitch"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);

const preset = () => screen.getByRole("combobox", { name: "Preset" });
const momentBox = () => screen.getByRole("textbox", { name: "Local moment" });
const sunsetBox = () =>
  screen.getByRole("textbox", { name: "Sunset that day, local time" });
/** The texts a reader perceives: the held room of the other states is hidden from them. */
const heard = (text: string | RegExp) =>
  screen.queryAllByText(text, { ignore: "[aria-hidden]" });
const summary = () => screen.getByRole("status", { name: "Summary" });

describe("the sunset day switch", () => {
  it("opens on the first preset and reads the day before sunset", async () => {
    const view = await mount({});
    await vi.waitFor(() => expect(summary()).toHaveTextContent("183 M15 9"));
    expect(summary()).toHaveTextContent("before sunset");
    await expectNoAxeViolations(view.root);
  });

  it("reads the new day at sunset and after it", async () => {
    await mount({ preset: "at-sunset" });
    await vi.waitFor(() => expect(summary()).toHaveTextContent("183 M15 10"));
    expect(summary()).toHaveTextContent("at sunset");
    expect(heard(/one day behind/).length).toBeGreaterThan(0);
  });

  it("changes the preset and fills both fields", async () => {
    const view = await mount({});
    await vi.waitFor(() => expect(summary()).toHaveTextContent("183 M15 9"));
    await view.user.selectOptions(preset(), "evening");
    await vi.waitFor(() => expect(summary()).toHaveTextContent("183 M15 10"));
    expect(momentBox()).toHaveValue("2026-12-20T23:00:00+00:00[Europe/London]");
    expect(sunsetBox()).toHaveValue("15:53");
  });

  it("asks for the sunset time, and is not NO SIGNAL, when it is cleared", async () => {
    const view = await mount({});
    await vi.waitFor(() => expect(summary()).toHaveTextContent("183 M15 9"));
    await view.user.clear(sunsetBox());
    await vi.waitFor(() =>
      expect(heard("Enter the sunset time.")).toHaveLength(1),
    );
    expect(summary()).not.toHaveTextContent(/NO SIGNAL|cannot read/);
  });

  it.each(["25:00", "sunset"])(
    "says it cannot read the sunset %s, and recovers",
    async (text) => {
      const view = await mount({});
      await vi.waitFor(() => expect(summary()).toHaveTextContent("183 M15 9"));
      await view.user.clear(sunsetBox());
      await view.user.type(sunsetBox(), text);
      await vi.waitFor(() =>
        expect(summary()).toHaveTextContent(
          "The library cannot read that sunset time.",
        ),
      );
      expect(summary()).not.toHaveTextContent("183");
      await view.user.clear(sunsetBox());
      await view.user.type(sunsetBox(), "15:53");
      await vi.waitFor(() => expect(summary()).toHaveTextContent("183 M15 9"));
    },
  );

  it("says it cannot read a moment with no time zone", async () => {
    const view = await mount({});
    await vi.waitFor(() => expect(summary()).toHaveTextContent("183 M15 9"));
    await view.user.clear(momentBox());
    await view.user.type(momentBox(), "2026-12-20T23:00:00");
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent(
        "The library cannot read that moment.",
      ),
    );
  });
});

describe("a moment with no zone", () => {
  it("says the same from a permalink as from the field", async () => {
    await mount({ moment: "2026-12-20T23:00:00", sunset: "15:53" });
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent(
        "The library cannot read that moment.",
      ),
    );
  });
});

describe("the sunset field", () => {
  it("has no value and no placeholder outside a preset", async () => {
    await mount({ moment: "2026-12-20T23:00:00+00:00[Europe/London]" });
    await vi.waitFor(() =>
      expect(heard("Enter the sunset time.")).toHaveLength(1),
    );
    expect(sunsetBox()).not.toHaveAttribute("value");
    expect(sunsetBox()).not.toHaveAttribute("placeholder");
    expect(sunsetBox()).toHaveValue("");
    expect(sunsetBox()).toHaveAccessibleDescription(
      "Use a time you trust for your place and date. The library does not work out sunset.",
    );
  });

  it("names the example while a preset filled it", async () => {
    await mount({ preset: "evening" });
    await vi.waitFor(() => expect(summary()).toHaveTextContent("183 M15 10"));
    expect(sunsetBox()).toHaveValue("15:53");
    expect(sunsetBox()).not.toHaveAttribute("placeholder");
    expect(sunsetBox()).toHaveAccessibleDescription(
      /The library does not work out sunset\..*Example time/,
    );
  });

  it("has no Clear button, slider or live clock", async () => {
    await mount({});
    expect(
      screen.queryByRole("button", { name: /clear/i }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
