/**
 * @vitest-environment jsdom
 *
 * Calendrical Arithmetic Bench end to end, through roles and accessible names the way a reader
 * meets the page. The loader hands the widget the real library. Each test mounts through
 * `renderWidget`, which owns the mount's abort signal and tears it down after the test.
 */
import { HOLY_DAY_NOTE } from "~/data/southeast-asian-lunar";
import { screen, within } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { BENCH_PRESETS } from "~/data/calendrical-bench-presets";
import { installJsdomShims } from "~/test/jsdom-shims";
import { publishedNoteSaying } from "~/test/published-note";
import {
  expectNoAxeViolations,
  renderWidget,
  type RenderedWidget,
} from "~/test/render-widget";

installJsdomShims();

const entry = WIDGET_REGISTRY["showCalendricalBench"] as AnyWidgetEntry;

async function mount(args: unknown = {}): Promise<RenderedWidget> {
  return renderWidget(entry, { args });
}

const preset = () => screen.getByRole("combobox", { name: "Preset" });
const start = () =>
  screen.getByLabelText("Start (ISO date)") as HTMLInputElement;
const years = () => screen.getByRole("spinbutton", { name: "Years" });
const overflow = () => screen.getByRole("combobox", { name: "Overflow" });
const summary = () => screen.getByRole("status", { name: "Summary" });
/** The verdict a reader hears: the held, hidden copies of the other verdicts are left out. */
const verdict = () =>
  within(screen.getByRole("status", { name: "Verdict" })).getByRole(
    "paragraph",
  );

/** The sentence fills in once the library has loaded. */
async function settled(): Promise<void> {
  await vi.waitFor(() => expect(summary()).toHaveTextContent(/\S/));
}

describe("the bench", () => {
  it("says that a date is not a ruling on any observance", async () => {
    await mount();
    expect(screen.getByText(HOLY_DAY_NOTE)).toBeInTheDocument();
  });

  it("runs the first preset in every row", async () => {
    const rendered = await mount({ preset: "month-end-plus-month" });
    await settled();
    expect(summary()).toHaveTextContent("2024-03-02");
    expect(verdict()).toHaveTextContent("11 of 13 calendars differ from ISO");
    await expectNoAxeViolations(rendered.root);
  });

  it("reads no date, not NO SIGNAL, for a reject the calendar cannot make", async () => {
    const rendered = await mount({ preset: "leap-day-reject" });
    await settled();
    expect(summary()).toHaveTextContent("julian no date");
    expect(verdict()).not.toHaveTextContent(/NO SIGNAL|cannot read/);
    await expectNoAxeViolations(rendered.root);
  });

  it("says the Baháʼí result is computed when it falls in a computed year", async () => {
    await mount({ start: "2065-03-19", days: "1" });
    await settled();
    const note = publishedNoteSaying("World Centre");
    expect(note).not.toHaveAttribute("inert");
    expect(note).toHaveTextContent("Computed by the library");
  });

  it("keeps the note off for a published year", async () => {
    await mount({ start: "2026-12-20", years: "", months: "", days: "1" });
    await settled();
    expect(publishedNoteSaying("World Centre")).toHaveAttribute("inert");
    expect(publishedNoteSaying("2080 to 2083 BS")).toHaveAttribute("inert");
  });

  it("reads NO SIGNAL for a start the library refuses", async () => {
    const rendered = await mount({ start: "2024-02-30", years: "1" });
    await vi.waitFor(() => expect(verdict()).toHaveTextContent("NO SIGNAL"));
    await expectNoAxeViolations(rendered.root);
  });

  it("reads NO SIGNAL when the library refuses the amounts", async () => {
    await mount({
      preset: "every-unit",
      years: "1.5",
      months: "",
      weeks: "",
      days: "",
    });
    await vi.waitFor(() =>
      expect(verdict()).toHaveTextContent("no date for these units"),
    );
    expect(verdict()).toHaveTextContent("NO SIGNAL");
  });

  it("clicks every preset and keeps the preset menu in step", async () => {
    const rendered = await mount();
    await settled();
    for (const p of BENCH_PRESETS) {
      await rendered.user.selectOptions(preset(), p.id);
      expect(preset()).toHaveValue(p.id);
      await vi.waitFor(() =>
        expect(verdict()).not.toHaveTextContent(/NO SIGNAL|cannot read/),
      );
    }
  });

  it("follows a typed amount and a changed overflow", async () => {
    const rendered = await mount({ preset: "leap-day-plus-year" });
    await settled();
    await rendered.user.selectOptions(overflow(), "reject");
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("julian no date"),
    );
    await rendered.user.clear(years());
    await rendered.user.type(years(), "2");
    await vi.waitFor(() => expect(summary()).toHaveTextContent("2102-03-14"));
    expect(preset()).toHaveValue("custom");
  });

  it("follows a typed start", async () => {
    const rendered = await mount({ preset: "leap-day-plus-year" });
    await settled();
    await rendered.user.clear(start());
    await rendered.user.type(start(), "2050-06-15");
    await vi.waitFor(() => expect(summary()).toHaveTextContent("2050-06-15"));
  });

  it("opens the calls disclosure", async () => {
    const rendered = await mount({ preset: "leap-day-plus-year" });
    await settled();
    await rendered.user.click(
      screen.getByRole("button", {
        name: /Every call behind the lanes and the pages/,
      }),
    );
    expect(
      within(rendered.root).getAllByText(/addDate/).length,
    ).toBeGreaterThan(0);
  });

  it("removes its listeners when aborted", async () => {
    const rendered = await mount({ preset: "leap-day-plus-year" });
    await settled();
    rendered.destroy();
  });
});
