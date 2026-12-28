/**
 * @vitest-environment jsdom
 *
 * Balinese Birthday end to end, through roles and accessible names the way a reader meets the
 * page. The loader hands the widget the real library, and the mount is given a fixed today, so no
 * test reads the clock.
 */
import { screen, within } from "@testing-library/dom";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  expectNoAxeViolations,
  renderWidget,
  type RenderedWidget,
} from "~/test/render-widget";
import {
  createBalineseBirthdayMount,
  renderBalineseBirthdayTemplate,
  type BalineseBirthdayArgs,
} from "./balinese-birthday-mount";
import { reads } from "~/test/summary-status";

installJsdomShims();

let view: RenderedWidget | null = null;
afterEach(() => {
  view?.destroy();
  view = null;
});

const returns = () =>
  within(screen.getByRole("list", { name: "Your Pawukon day" })).getAllByRole(
    "listitem",
  );
const birthdays = () =>
  within(
    screen.getByRole("list", { name: "Your calendar birthday" }),
  ).getAllByRole("listitem");
const sunrise = () =>
  screen.getByRole("switch", { name: "Born before sunrise" });

async function mount(args: BalineseBirthdayArgs = {}, until = "Read as") {
  view = await renderWidget(
    {
      mount: createBalineseBirthdayMount(() => "2026-12-26"),
      renderTemplate: renderBalineseBirthdayTemplate,
    },
    { args },
  );
  await reads(until);
  return view;
}

describe("Balinese Birthday", () => {
  it("lists four returns beside the calendar birthdays", async () => {
    const { root } = await mount({ preset: "galungan-2026" });
    expect(returns()).toHaveLength(4);
    expect(
      screen.getByRole("heading", { name: "4. The calls" }),
    ).toBeInTheDocument();
    expect(returns()[0]).toHaveTextContent("Wednesday");
    expect(returns()[0]).toHaveTextContent("2027-01-13");
    expect(returns()[0]).toHaveTextContent("210 days after your day");
    expect(birthdays()[0]).toHaveTextContent("2027-06-17");
    expect(birthdays()[0]).toHaveTextContent("Pawukon day");
    await expectNoAxeViolations(root);
  });

  it("says why a calendar row holds no date", async () => {
    await mount({ preset: "galungan-2026" });
    expect(birthdays()).toHaveLength(3);
    expect(birthdays()[2]).toHaveTextContent(
      "No further calendar birthday before the last return",
    );
  });

  it("changes the day, the read line and the returns from the switch", async () => {
    const w = await mount({ preset: "galungan-2026" });
    sunrise().focus();
    await w.user.keyboard(" ");
    expect(sunrise()).toBeChecked();
    await reads("Read as 2026-06-16, the day before");
    expect(returns()[0]).toHaveTextContent("2027-01-12");
    expect(returns()[0]).not.toHaveTextContent("2027-01-13");
  });

  it("takes a birth date typed into the field", async () => {
    const w = await mount();
    const birth = screen.getByLabelText("Date of birth");
    await w.user.clear(birth);
    await w.user.type(birth, "2026-06-17");
    await reads("Read as 2026-06-17");
    expect(returns()[0]).toHaveTextContent("2027-01-13");
  });

  it("says a refused birth cannot be read, with blank lists", async () => {
    const { root } = await mount(
      { birth: "2026-02-30" },
      "The library cannot read this date.",
    );
    expect(returns()[0]).not.toHaveTextContent(/\d/);
    await expectNoAxeViolations(root);
  });

  it("keeps the day and reads NO SIGNAL returns for a refused from date", async () => {
    await mount({ birth: "2026-06-17", from: "soon" });
    expect(returns()[0]).toHaveTextContent("NO SIGNAL");
  });

  it("says no date, not NO SIGNAL, before the first date held", async () => {
    await mount(
      { birth: "-271821-04-19", beforeSunrise: true },
      "Read as no date",
    );
    expect(returns()[0]).toHaveTextContent("no date");
    expect(returns()[0]).not.toHaveTextContent(/NO SIGNAL|cannot read/);
  });

  it("hands the day read to the Cycle Map and Ten Weeks", async () => {
    await mount({ preset: "leap-day-before-sunrise" });
    for (const name of [/Pawukon Cycle Map/, /Ten Weeks Side by Side/]) {
      expect(screen.getByRole("link", { name })).toHaveAttribute(
        "href",
        expect.stringContaining("2000-02-28"),
      );
    }
  });
});
