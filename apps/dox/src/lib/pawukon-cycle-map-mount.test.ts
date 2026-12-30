/**
 * @vitest-environment jsdom
 *
 * The Pawukon Cycle Map end to end, through roles and accessible names the way a reader meets the
 * page. The loader hands the widget the real library. Every mount names its date, so none reads
 * the clock. `widgetFixture` owns the mount's abort signal and tears it down after each test.
 */
import { screen, within } from "@testing-library/dom";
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
import { summary } from "~/test/summary-status";

installJsdomShims();

const entry = WIDGET_REGISTRY["showPawukonCycleMap"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);

const date = () => screen.getByLabelText("Date");
const slider = () => screen.getByRole("slider", { name: "Day of the cycle" });
const first = () => screen.getByRole("combobox", { name: "A day of one week" });
const second = () =>
  screen.getByRole("combobox", { name: "And a day of another" });
const previous = () => screen.getByRole("button", { name: "Previous match" });
const next = () => screen.getByRole("button", { name: "Next match" });

/** The mounted tool on the published Kajeng Kliwon of 13 April, once it has read. */
async function onKajengKliwon() {
  const view = await mount({ preset: "kajeng-kliwon" });
  await vi.waitFor(() => expect(summary()).toHaveTextContent("2026-04-13"));
  return view;
}

/** What the reader sees of the chosen day: the field, the slider and the sentence. */
const expectDay = async (iso: string, day: number) => {
  await vi.waitFor(() =>
    expect(summary()).toHaveTextContent(`${iso}, day ${day} of the cycle.`),
  );
  expect(date()).toHaveValue(iso);
  expect(slider()).toHaveAttribute(
    "aria-valuetext",
    expect.stringContaining(`day ${day} of the cycle`),
  );
};

describe("the Pawukon cycle map", () => {
  it("opens on a preset with both week days chosen and counted", async () => {
    const view = await onKajengKliwon();
    expect(first()).toHaveDisplayValue("3-day week: 3 Kajeng");
    expect(second()).toHaveDisplayValue("5-day week: 5 Kliwon");
    expect(summary()).toHaveTextContent("14 days in this cycle");
    expect(screen.getByRole("img", { name: /14 days/ })).toBeVisible();
    expect(
      within(screen.getByRole("list", { name: "Marked days" })).getAllByText(
        /falls on your week days/,
      ),
    ).toHaveLength(14);
    await expectNoAxeViolations(view.root);
  });

  it("speaks the count once for each change", async () => {
    await onKajengKliwon();
    expect(summary().textContent!.match(/14 days/g)).toHaveLength(1);
  });

  it("gives the same state from a match step, a slider move and a pressed cell", async () => {
    const view = await onKajengKliwon();
    await view.user.click(next());
    await expectDay("2026-04-28", 24);
    expect(summary()).toHaveTextContent("14 days in this cycle");

    setRange(slider(), 0);
    await expectDay("2026-04-05", 1);
    setRange(slider(), 23);
    await expectDay("2026-04-28", 24);

    await view.user.click(previous());
    await expectDay("2026-04-13", 9);

    const image = screen.getByRole("img", { name: /Pawukon cycle/ });
    // oxlint-disable-next-line testing-library/no-node-access -- the grid is one image: its cells take a pointer and have no role; the date field, slider and match buttons are the keyboard paths
    const row = within(image).getByText(/Anggara$/).parentElement!;
    // oxlint-disable-next-line testing-library/no-node-access, dox-test/no-class-query -- as above
    await view.user.click(row.querySelectorAll("[data-face]")[3]!);
    await expectDay("2026-04-28", 24);
    expect(first()).toHaveDisplayValue(/Kajeng/);
    expect(second()).toHaveDisplayValue(/Kliwon/);
  });

  it("chooses the week days of a preset", async () => {
    const view = await onKajengKliwon();
    await view.user.selectOptions(
      screen.getByRole("combobox", { name: "Preset" }),
      "never-meet",
    );
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("These two never fall on one day."),
    );
    expect(first()).toHaveDisplayValue("3-day week: 1 Pasah");
    expect(previous()).toHaveAttribute("aria-disabled", "true");
    expect(next()).toHaveAttribute("aria-disabled", "true");
  });

  it("stops the match buttons at both ends", async () => {
    await onKajengKliwon();
    setRange(slider(), 0);
    await expectDay("2026-04-05", 1);
    expect(previous()).toHaveAttribute("aria-disabled", "true");
    setRange(slider(), 209);
    await expectDay("2026-10-31", 210);
    expect(next()).toHaveAttribute("aria-disabled", "true");
  });

  it("says a date the library refuses cannot be read, and recovers", async () => {
    const view = await mount({ date: "2026-13-01" });
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("The library cannot read this date."),
    );
    expect(previous()).toHaveAttribute("aria-disabled", "true");
    expect(next()).toHaveAttribute("aria-disabled", "true");
    expect(
      within(screen.getByRole("list", { name: "Marked days" })).queryAllByRole(
        "listitem",
      ),
    ).toHaveLength(0);
    await view.user.clear(date());
    await view.user.type(date(), "2026-04-13");
    await expectDay("2026-04-13", 9);
  });

  it("visits all fourteen Kajeng Kliwon days by keyboard", async () => {
    const view = await mount({ date: "2026-04-05", first: "", second: "" });
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("Choose a week day to mark it"),
    );
    first().focus();
    await view.user.selectOptions(first(), "3-day week: 3 Kajeng");
    await view.user.tab();
    expect(second()).toHaveFocus();
    await view.user.selectOptions(second(), "5-day week: 5 Kliwon");
    await view.user.tab();
    await view.user.tab();
    expect(next()).toHaveFocus();

    const seen: string[] = [];
    while (next().getAttribute("aria-disabled") !== "true") {
      await view.user.keyboard("{Enter}");
      seen.push((date() as HTMLInputElement).value);
    }
    expect(seen).toHaveLength(14);
    expect(new Set(seen).size).toBe(14);
    expect(seen).toContain("2026-04-28");
  });
});
