/**
 * @vitest-environment jsdom
 *
 * Javanese Month Starts end to end, through roles and accessible names the way a reader meets the
 * page. The loader hands the widget the real libraries, and the test holds the slicer's turns so a
 * reading can be stopped half way with no real wait.
 */
import { screen, within } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { seedFromLocation } from "~/lib/widget-permalink";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  expectNoAxeViolations,
  setRange,
  widgetFixture,
} from "~/test/render-widget";

const turns = vi.hoisted(() => ({
  held: false,
  waiting: [] as (() => void)[],
}));

vi.mock("./yield-to-main", () => ({
  createSlicer: () => ({
    turn: () =>
      turns.held
        ? new Promise<void>((resolve) => turns.waiting.push(resolve))
        : Promise.resolve(),
  }),
}));

installJsdomShims();

const entry = WIDGET_REGISTRY["showJavaneseMonthStarts"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);

const release = (): void => {
  turns.held = false;
  turns.waiting.splice(0).forEach((resume) => resume());
};

afterEach(release);

const preset = () => screen.getByRole("combobox", { name: "Preset" });
const yearBox = () => screen.getByRole("textbox", { name: "Javanese year" });
const announced = () =>
  screen.getByRole("textbox", { name: "Announced start, typed by you" });
const options = () => screen.getByRole("button", { name: "More options" });
const row = (name: RegExp) => screen.getByRole("group", { name });
const summary = () => screen.getByRole("status", { name: "Summary" });
const note = (name: string) => screen.getByRole("note", { name });
const agreeing = () => note("Months that agree");
const moves = () => note("What your start moves");
const holder = () => note("The month of the typed date");
const tab = (name: string) =>
  screen.getByRole("tab", { name: new RegExp(`\\b${name}$`) });
const page = (month: string) =>
  screen.getByRole("table", { name: new RegExp(`^${month}\\b`) });

const says = (element: () => HTMLElement, text: string | RegExp) =>
  vi.waitFor(() => expect(element()).toHaveTextContent(text));

const PASA =
  "Pasa, year 1959: Asapon 2026-02-18; Aboge 2026-02-19; 2.76° and 6.4°, western Sumatra, computed 2026-02-19.";
const AGREE =
  "Asapon and the Islamic rule begin the same day in 7 of 12 months.";
const MOVES = "Ruwah then has 29 days, and Sawal moves to 2026-03-20.";

describe("javanese month starts", () => {
  it("opens on a preset with its three first days", async () => {
    const view = await mount({ preset: "both-ways" });
    await says(summary, PASA);
    expect(preset()).toHaveValue("both-ways");
    expect(yearBox()).toHaveValue("1959");
    expect(screen.getByRole("tab", { selected: true })).toHaveTextContent(
      "Pasa",
    );
    expect(page("Pasa")).toHaveTextContent("2026-02-18Wednesday Legi");
    expect(options()).toHaveAttribute("aria-expanded", "false");
    const pasa = row(/^Pasa, 1 day apart$/);
    for (const mark of [
      "Asapon 2026-02-18",
      "Aboge 2026-02-19",
      "Islamic rule 2026-02-19",
    ]) {
      expect(within(pasa).getByRole("img", { name: mark })).toBeVisible();
    }
    expect(agreeing()).toHaveTextContent(AGREE);
    expect(moves()).toHaveTextContent(/^$/);
    await view.user.click(options());
    expect(announced()).toHaveValue("");
    await expectNoAxeViolations(view.root);
  });

  it.each([
    ["abc", /^No signal\. abc is not a year the tool can read\.$/],
    ["", /^No signal\. There is no year to read\.$/],
  ])("says it has no year to read for %j", async (year, sentence) => {
    const view = await mount({ preset: "both-ways" });
    await says(summary, PASA);
    await view.user.clear(yearBox());
    if (year !== "") await view.user.type(yearBox(), year);
    await vi.waitFor(() => expect(summary()).toHaveTextContent(sentence));
  });

  it("steps the year with the buttons, and stops at the last one", async () => {
    const view = await mount({ preset: "both-ways" });
    await says(summary, PASA);
    await view.user.click(
      screen.getByRole("button", { name: "Previous year" }),
    );
    await says(summary, "Pasa, year 1958:");
    expect(yearBox()).toHaveValue("1958");
    setRange(screen.getByRole("slider", { name: "Year slider" }), 1986);
    await says(summary, "Pasa, year 1986:");
    expect(screen.getByRole("button", { name: "Next year" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("takes a typed start, labels it as typed and says what moves", async () => {
    const view = await mount({ preset: "typed-start" });
    await says(moves, MOVES);
    expect(announced()).toHaveValue("2026-02-18");
    expect(announced()).toHaveAccessibleDescription(/Accepted\./);
    expect(page("Pasa")).toHaveTextContent("announced start, typed by you");
    expect(screen.getByRole("tabpanel", { name: /^Pasa/ })).toHaveTextContent(
      "Computed start: 2026-02-19",
    );
    expect(summary()).toHaveTextContent(
      "announced start, typed by you 2026-02-18. Accepted.",
    );
    expect(options()).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getByRole("img", {
        name: "Islamic rule, typed by you 2026-02-18",
      }),
    ).toBeVisible();
    await view.user.click(tab("Sawal"));
    await says(summary, "Sawal,");
    expect(page("Sawal")).toHaveTextContent(
      "computed, from the start you typed",
    );
    await expectNoAxeViolations(view.root);
  });

  it("refuses a start with the reason, and never draws the date", async () => {
    const view = await mount({ preset: "both-ways" });
    await says(summary, PASA);
    await view.user.click(options());
    await view.user.type(announced(), "2026-02-17");
    await says(moves, "Not accepted, so nothing moves.");
    expect(announced()).toHaveFocus();
    expect(announced()).toHaveAccessibleDescription(
      /Not accepted\. The month before would have 28 days\./,
    );
    expect(announced()).not.toBeInvalid();
    expect(page("Pasa")).not.toHaveTextContent("2026-02-17");

    await view.user.clear(announced());
    await view.user.type(announced(), "2026-02-30");
    await says(moves, "The text typed is no date, so nothing moves.");
    expect(announced()).toBeInvalid();
    expect(announced()).toHaveAccessibleDescription(/NO SIGNAL/);

    await view.user.clear(announced());
    await vi.waitFor(() => expect(moves()).toHaveTextContent(/^$/));
    expect(announced()).not.toBeInvalid();
    expect(summary()).toHaveTextContent(PASA);
  });

  it("says a typed computed start is the computed one", async () => {
    const view = await mount({ preset: "both-ways" });
    await says(summary, PASA);
    await view.user.click(options());
    await view.user.type(announced(), "2026-02-19");
    await says(moves, "is the computed one, so nothing moves.");
    expect(announced()).toHaveAccessibleDescription(
      /The same as the computed start\./,
    );
  });

  it("keeps the typed date while paging, and says which month holds it", async () => {
    const view = await mount({ preset: "typed-start" });
    await says(moves, MOVES);
    await view.user.click(tab("Sura"));
    await vi.waitFor(() => expect(announced()).toHaveValue(""));
    expect(holder()).toHaveTextContent(
      "Pasa 1959 holds your date 2026-02-18. A date typed here replaces it.",
    );
    expect(moves()).toHaveTextContent(MOVES);
    await view.user.click(tab("Pasa"));
    await vi.waitFor(() => expect(announced()).toHaveValue("2026-02-18"));
    expect(holder()).toHaveTextContent(
      "For Pasa 1959, Islamic month 9 of 1447.",
    );
  });

  it("clears the typed date for a new year", async () => {
    await mount({ preset: "typed-start" });
    await says(moves, MOVES);
    setRange(screen.getByRole("slider", { name: "Year slider" }), 1962);
    await says(summary, "Pasa, year 1962:");
    expect(announced()).toHaveValue("");
    expect(moves()).toHaveTextContent(/^$/);
    expect(preset()).toHaveValue("custom");
  });

  it("shows only the new year's rows when the year changes mid-reading", async () => {
    await mount({ preset: "both-ways" });
    await says(summary, PASA);
    turns.held = true;
    setRange(screen.getByRole("slider", { name: "Year slider" }), 1960);
    await vi.waitFor(() => expect(turns.waiting.length).toBeGreaterThan(0));
    setRange(screen.getByRole("slider", { name: "Year slider" }), 1956);
    release();
    await says(summary, "Pasa, year 1956:");
    expect(page("Pasa")).toHaveTextContent("year 1956");
    expect(page("Pasa")).not.toHaveTextContent("2026-02-19");
  });

  it("writes nothing after it is torn down during a reading", async () => {
    const view = await mount({ preset: "both-ways" });
    await says(summary, PASA);
    turns.held = true;
    setRange(screen.getByRole("slider", { name: "Year slider" }), 1960);
    await vi.waitFor(() => expect(turns.waiting.length).toBeGreaterThan(0));
    const status = summary();
    view.destroy();
    const heard = status.textContent!;
    release();
    await Promise.resolve();
    expect(status).toHaveTextContent(heard, { normalizeWhitespace: false });
  });

  it("judges a typed date again under a changed rule", async () => {
    const view = await mount({ preset: "typed-start" });
    await says(moves, MOVES);
    await view.user.clear(screen.getByRole("textbox", { name: /altitude/i }));
    await says(moves, "The typed start was not read, so nothing moves.");
    expect(announced()).toHaveValue("2026-02-18");
  });

  it("reopens what its link copies", async () => {
    const view = await mount({ year: "1955", month: "M10" });
    await says(summary, "Sawal, year 1955:");
    await view.user.click(options());
    await view.user.type(announced(), "2022-05-03");
    await says(summary, "Accepted.");
    const heard = summary().textContent!;
    const moved = moves().textContent!;
    const link = view.permalink();
    view.destroy();
    await mount(
      seedFromLocation("javanese-month-starts", link.slice(link.indexOf("?"))),
    );
    await says(summary, heard);
    expect(moves()).toHaveTextContent(moved);
    expect(announced()).toHaveValue("2022-05-03");
  });

  it("seeds a changed rule from a link with its disclosure open", async () => {
    await mount({ year: "1959", month: "M09", example: "kuala-lumpur" });
    await says(summary, "Pasa, year 1959:");
    expect(options()).toHaveAttribute("aria-expanded", "true");
    expect(preset()).toHaveValue("custom");
  });
});
