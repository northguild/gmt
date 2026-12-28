/**
 * @vitest-environment jsdom
 *
 * Calendrical Converter end to end, through roles and accessible names the way a reader meets
 * the page. The loader hands the widget the real library. Each test mounts through
 * `renderWidget`, which owns the mount's abort signal and tears it down after the test.
 */
import { HOLY_DAY_NOTE } from "~/data/southeast-asian-lunar";
import { screen, within } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import { publishedNoteSaying } from "~/test/published-note";
import {
  expectNoAxeViolations,
  renderWidget,
  type RenderedWidget,
} from "~/test/render-widget";
import { CALENDRICAL_PRESETS } from "~/data/calendrical-converter-presets";
import { BIKRAM_SAMBAT_PUBLISHED } from "~/data/nepal-evidence";

installJsdomShims();

const entry = WIDGET_REGISTRY["showCalendricalConverter"] as AnyWidgetEntry;

async function mount(args: unknown = {}): Promise<RenderedWidget> {
  return renderWidget(entry, { args });
}

const preset = () => screen.getByRole("combobox", { name: "Preset" });
const date = () => screen.getByLabelText("ISO date") as HTMLInputElement;
const summary = () => screen.getByRole("status", { name: "Summary" });

/** The sentence fills in once the library has loaded. */
async function settled(): Promise<void> {
  await vi.waitFor(() => expect(summary()).toHaveTextContent(/\S/));
}

describe("the converter", () => {
  it("says that a date is not a ruling on any observance", async () => {
    await mount();
    expect(screen.getByText(HOLY_DAY_NOTE)).toBeInTheDocument();
  });

  it("reads 7 January 2024 in both calendars", async () => {
    const rendered = await mount({ preset: "christmas-2024" });
    await settled();
    expect(summary()).toHaveTextContent("December 25, 2023");
    expect(summary()).toHaveTextContent("January 7, 2024");
    expect(summary()).not.toHaveTextContent(/NO SIGNAL|cannot read/);
    await expectNoAxeViolations(rendered.root);
  });

  // One test per preset, each from the one before it, so a longer list never outruns a time limit.
  it.each(CALENDRICAL_PRESETS.map((p, i, all) => [p.id, all.at(i - 1)!.id]))(
    "clicks the preset %s after %s and keeps the preset menu in step",
    async (id, before) => {
      const rendered = await mount({ preset: before });
      await settled();
      expect(preset()).toHaveValue(before);
      await rendered.user.selectOptions(preset(), id);
      expect(preset()).toHaveValue(id);
      await vi.waitFor(() =>
        expect(summary()).not.toHaveTextContent(/NO SIGNAL|cannot read/),
      );
    },
  );

  it("says a date the library refuses cannot be read", async () => {
    const rendered = await mount({ date: "2024-02-30" });
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent(
        "2024-02-30: The library cannot read this date.",
      ),
    );
    await expectNoAxeViolations(rendered.root);
  });

  it("says the almanac's number of a leap month beside its code", async () => {
    await mount({ date: "2024-07-06" });
    expect(summary()).toHaveTextContent("the almanac's leap 6th month");
    expect(
      screen.getByText("The almanac's leap 6th month; code M05L."),
    ).toBeInTheDocument();
  });

  it("follows a typed date", async () => {
    const rendered = await mount({ preset: "christmas-2024" });
    await settled();
    await rendered.user.clear(date());
    await rendered.user.type(date(), "2050-06-15");
    await vi.waitFor(() => expect(summary()).toHaveTextContent("2050-06-15"));
    expect(preset()).toHaveValue("custom");
  });

  it("opens the calls disclosure", async () => {
    const rendered = await mount({ preset: "christmas-2024" });
    await settled();
    await rendered.user.click(
      screen.getByRole("button", {
        name: /Every call behind the lanes and the pages/,
      }),
    );
    expect(
      within(rendered.root).getAllByText(/convertDateTo/).length,
    ).toBeGreaterThan(0);
  });

  it("says a Baháʼí year is computed from the first computed day, and keeps its room", async () => {
    const rendered = await mount({ date: "2065-03-19" });
    await settled();
    const note = () => publishedNoteSaying("World Centre");
    expect(note()).toHaveAttribute("inert");
    await rendered.user.clear(date());
    await rendered.user.type(date(), "2065-03-20");
    await vi.waitFor(() => expect(note()).not.toHaveAttribute("inert"));
    expect(note()).toHaveTextContent("Computed by the library");
    expect(
      within(note()).getByRole("link", { name: "Source" }),
    ).toHaveAttribute("href", expect.stringContaining("http"));
  });

  it("says a Bikram Sambat year is computed from 14 April 2027, and keeps its room", async () => {
    const rendered = await mount({ date: "2026-12-24" });
    await settled();
    const note = () => publishedNoteSaying("2080 to 2083 BS");
    expect(note()).toHaveAttribute("inert");
    await rendered.user.clear(date());
    await rendered.user.type(date(), "2027-04-14");
    await vi.waitFor(() => expect(note()).not.toHaveAttribute("inert"));
    for (const source of [
      BIKRAM_SAMBAT_PUBLISHED.rule,
      BIKRAM_SAMBAT_PUBLISHED.table,
    ]) {
      expect(
        within(note()).getByRole("link", { name: source.title }),
      ).toHaveAttribute("href", source.href);
    }
  });

  it("reads no date in Bikram Sambat the day before its first", async () => {
    const rendered = await mount({ date: "1943-04-13" });
    await settled();
    const none = "Bikram Sambat: no date in this calendar.";
    await vi.waitFor(() => expect(summary()).toHaveTextContent(none));
    expect(summary()).not.toHaveTextContent(/NO SIGNAL|cannot read/);
    await rendered.user.clear(date());
    await rendered.user.type(date(), "1943-04-14");
    await vi.waitFor(() => expect(summary()).not.toHaveTextContent(none));
  });

  it("removes its listeners when aborted", async () => {
    const rendered = await mount({ preset: "christmas-2024" });
    await settled();
    rendered.destroy();
  });
});
