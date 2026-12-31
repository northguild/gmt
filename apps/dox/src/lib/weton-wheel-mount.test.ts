/**
 * @vitest-environment jsdom
 *
 * Weton Wheel end to end, through roles and accessible names the way a reader meets the page.
 * The loader hands the widget the real library, and the mount is given a fixed today, so no test
 * reads the clock.
 */
import { screen, within } from "@testing-library/dom";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  expectNoAxeViolations,
  renderWidget,
  setRange,
  type RenderedWidget,
} from "~/test/render-widget";
import { reads, summary } from "~/test/summary-status";
import {
  createWetonWheelMount,
  renderWetonWheelTemplate,
  type WetonWheelArgs,
} from "./weton-wheel-mount";

installJsdomShims();

let view: RenderedWidget | null = null;
afterEach(() => {
  view?.destroy();
  view = null;
});

const returns = () =>
  within(screen.getByRole("list", { name: "The next returns" })).getAllByRole(
    "listitem",
  );
const slider = () => screen.getByRole("slider", { name: "Day of the round" });
const before = () => screen.getByRole("button", { name: "Previous return" });
const after = () => screen.getByRole("button", { name: "Next return" });
const menu = (name: string) => screen.getByRole("combobox", { name });
const valueText = () => slider().getAttribute("aria-valuetext")!;

async function mount(args: WetonWheelArgs = {}, until = "Next returns") {
  view = await renderWidget(
    {
      mount: createWetonWheelMount(() => "2026-12-27"),
      renderTemplate: renderWetonWheelTemplate,
    },
    { args },
  );
  await reads(until);
  return view;
}

describe("Weton Wheel", () => {
  it("opens on the next Tuesday Kliwon with its round and returns", async () => {
    const { root } = await mount();
    expect(summary()).toHaveTextContent("Tuesday Kliwon.");
    expect(screen.getByLabelText("Search from")).toHaveValue("2026-12-27");
    expect(returns()).toHaveLength(8);
    expect(returns()[0]).toHaveTextContent("in 2 days");
    expect(returns()[1]).toHaveTextContent("35 days later");
    expect(screen.getByText("Outer ring: your weekday")).toBeInTheDocument();
    expect(screen.getByText("Inner ring: your pasaran")).toBeInTheDocument();
    expect(screen.getByText(/^This day:/)).toHaveTextContent("Sunday Pon");
    expect(valueText()).toMatch(/^Day \d+ of 35, \w+ \w+, 27 December 2026$/);
    expect(
      screen.getByRole("heading", { name: "5. The calls" }),
    ).toBeInTheDocument();
    await expectNoAxeViolations(root);
  });

  it("turns the month and the picked day with the slider, through one whole round", async () => {
    await mount();
    setRange(slider(), 0);
    const opening = valueText();
    expect(opening).toMatch(/^Day 1 of 35, Tuesday Kliwon, /);
    const first = opening.split(", ").at(-1)!;
    expect(
      screen.getByRole("gridcell", {
        name: `${first}, Tuesday Kliwon, return`,
      }),
    ).toHaveAttribute("aria-selected", "true");
    setRange(slider(), 35);
    expect(valueText()).toMatch(/^Day 1 again, Tuesday Kliwon, /);
    expect(screen.getByText("1 again")).toBeInTheDocument();
    expect(valueText()).not.toBe(opening);
    await reads(valueText().split(", ").at(-1)!);
  });

  it("steps to the return after and back", async () => {
    const w = await mount();
    await w.user.click(after());
    const next = valueText();
    expect(next).toMatch(/^Day 1 of 35, Tuesday Kliwon, /);
    await w.user.click(after());
    expect(valueText()).not.toBe(next);
    await w.user.click(before());
    expect(valueText()).toBe(next);
  });

  it("reads the birth typed and shows its weton in the menus", async () => {
    const w = await mount();
    await w.user.type(screen.getByLabelText("Date of birth"), "1945-08-17");
    await reads("Friday Legi.");
    expect(menu("Weekday")).toHaveDisplayValue("Friday");
    expect(menu("Pasaran")).toHaveDisplayValue("Legi");
    expect(slider()).toBeEnabled();
  });

  it("steps the date of birth a day at a time", async () => {
    const w = await mount({ birth: "1945-08-17" }, "Friday Legi.");
    await w.user.click(
      screen.getByRole("button", { name: "Next day of birth" }),
    );
    await reads("Saturday Pahing.");
    expect(screen.getByLabelText("Date of birth")).toHaveValue("1945-08-18");
    await w.user.click(
      screen.getByRole("button", { name: "Previous day of birth" }),
    );
    await reads("Friday Legi.");
  });

  it("steps the search date a day at a time", async () => {
    const w = await mount();
    await w.user.click(screen.getByRole("button", { name: "Next search day" }));
    await vi.waitFor(() =>
      expect(screen.getByLabelText("Search from")).toHaveValue("2026-12-28"),
    );
  });

  it("reads the day after when the birth is after sunset", async () => {
    const w = await mount({ preset: "leap-day" });
    const born = summary().textContent!;
    await w.user.click(
      screen.getByRole("switch", { name: "Born after sunset" }),
    );
    await vi.waitFor(() => expect(summary()).not.toHaveTextContent(born));
    expect(
      screen.getByText("Read from 2000-03-01, the day after the birth date"),
    ).toBeVisible();
  });

  it("reads a pair chosen from the menus", async () => {
    const w = await mount();
    await w.user.selectOptions(menu("Weekday"), "Friday");
    await w.user.selectOptions(menu("Pasaran"), "Legi");
    await reads("Friday Legi.");
  });

  it("shows no signal for a birth date the library does not accept", async () => {
    await mount({ birth: "2026-02-30" }, "The library cannot read this date.");
    expect(returns()).toHaveLength(8);
    expect(returns()[0]).toHaveTextContent("NO SIGNAL");
    expect(slider()).toBeDisabled();
  });

  it("asks for a search date when it is cleared", async () => {
    const w = await mount();
    await w.user.clear(screen.getByLabelText("Search from"));
    await reads("Enter a date to search from.");
    expect(summary()).toHaveTextContent("Tuesday Kliwon.");
    expect(slider()).toBeDisabled();
  });
});
