/**
 * @vitest-environment jsdom
 *
 * The Calendar Round Finder end to end against the built library: the template, the mount, the
 * buttons, the status line, and focus surviving typing.
 */
import { screen } from "@testing-library/dom";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  expectNoAxeViolations,
  flushWidget,
  renderWidget,
  type RenderedWidget,
} from "~/test/render-widget";
import {
  mountCalendarRoundFinder,
  renderCalendarRoundFinderTemplate,
} from "./calendar-round-finder-mount";

installJsdomShims();

const entry = {
  renderTemplate: renderCalendarRoundFinderTemplate,
  mount: mountCalendarRoundFinder,
};

let page: RenderedWidget | null = null;
afterEach(() => {
  page?.destroy();
  page = null;
});

async function open(args: Record<string, unknown> = {}) {
  page = await renderWidget(entry as never, { args });
  await flushWidget();
  return page;
}

describe("Calendar Round Finder", () => {
  it("reads the first preset into the three headline plates", async () => {
    await open();
    expect(screen.getByText("Latest Tzolkʼin")).toBeInTheDocument();
    expect(screen.getAllByText("2026-07-01").length).toBeGreaterThan(0);
    expect(screen.getAllByText("1980-03-24").length).toBeGreaterThan(0);
    await expectNoAxeViolations(page!.root);
  });

  it("says a pair that never occurs in words, not as NO SIGNAL", async () => {
    await open({ preset: "never-pair" });
    expect(
      screen.getAllByText("No date: this pair never occurs").length,
    ).toBeGreaterThan(0);
    expect(
      screen.getByRole("status", { name: "Summary" }),
    ).not.toHaveTextContent(/NO SIGNAL|cannot read/);
  });

  it("steps one Calendar Round earlier, then disables the step at the range start", async () => {
    const { user } = await open();
    const date = screen.getByRole("textbox", { name: "On or before" });
    await user.click(
      screen.getByRole("button", { name: "One Calendar Round earlier" }),
    );
    expect(date).toHaveValue("1975-01-04");
    await open({ preset: "range-start" });
    const [, second] = screen.getAllByRole("button", {
      name: "One Calendar Round earlier",
    });
    expect(second).toBeDisabled();
  });

  it("fills the four fields from the On or before date", async () => {
    const { user } = await open({ preset: "today" });
    const number = screen.getByRole("textbox", { name: "Tzolkʼin number" });
    expect(number).not.toHaveValue("");
    await user.clear(number);
    await user.click(
      screen.getByRole("button", { name: "Read from the On or before date" }),
    );
    expect(number).not.toHaveValue("");
  });

  it("keeps focus in a field while it is typed in, and names a field that is not a number", async () => {
    const { user } = await open();
    const day = screen.getByRole("textbox", { name: "Haabʼ day" });
    await user.click(day);
    await user.clear(day);
    await user.type(day, "x");
    expect(day).toHaveFocus();
    expect(day).toBeInvalid();
    expect(screen.getByRole("status", { name: "Summary" })).toHaveTextContent(
      "Haabʼ day: not a number",
    );
  });

  it("reads NO SIGNAL for a refused Tzolkʼin number and marks that field alone", async () => {
    const { user } = await open();
    const number = screen.getByRole("textbox", { name: "Tzolkʼin number" });
    await user.clear(number);
    await user.type(number, "14");
    expect(number).toBeInvalid();
    expect(
      screen.getByRole("textbox", { name: "Tzolkʼin name number" }),
    ).toBeValid();
    expect(screen.getByRole("status", { name: "Summary" })).toHaveTextContent(
      /NO SIGNAL — Tzolkʼin number refused/,
    );
  });
});
