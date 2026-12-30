/**
 * @vitest-environment jsdom
 */
import { screen, within } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import { html, setHtml, type SafeHtml } from "~/widgets/builders";
import { loadJapaneseLib, type JapaneseLib } from "./japanese-lib";
import { rokuyoMonth } from "./rokuyo-calendar";
import {
  caption,
  dayName,
  figureOf,
  links,
  lunarRuns,
  pageOf,
} from "./rokuyo-calendar-view";

let lib: JapaneseLib;
beforeAll(async () => {
  lib = await loadJapaneseLib();
});

const month = (date: string) => rokuyoMonth(lib, date)!;
const dayOf = (iso: string) => month(iso).days.find((d) => d.iso === iso)!;

let host: HTMLElement;
afterEach(() => host?.remove());
function show(markup: SafeHtml): void {
  host = document.createElement("div");
  document.body.append(host);
  setHtml(host, html`${markup}`);
}

const lane = (name: string | RegExp) =>
  within(screen.getByRole("group", { name }));

describe("dayName", () => {
  it("says one name, both names with their resolutions, or no date", () => {
    expect(dayName(dayOf("2017-02-27"))).toBe(
      "Monday 27 February 2017, senbu 先負",
    );
    expect(dayName(dayOf("2033-09-23"))).toBe(
      "Friday 23 September 2033, differs: senbu with leap month 11 and leap month 1, tomobiki with leap month 7",
    );
    expect(dayName(dayOf("1888-02-11"))).toBe(
      "Saturday 11 February 1888, no date in this calendar",
    );
  });
});

describe("caption and runs", () => {
  it("says where the cycle breaks, or why it does not", () => {
    expect(caption(month("2017-02-27"))).toBe(
      "A new lunar month starts on 2017-02-26, so the cycle breaks.",
    );
    expect(caption(month("2033-09-23"))).toBe(
      "The three resolutions name these days differently.",
    );
    expect(caption(month("1888-01-01"))).toBe(
      "No day of this ISO month has a date in this calendar. This calendar has dates from 1888-02-12 to 2103-02-06.",
    );
    expect(caption(null)).toBe("");
  });

  it("runs the lunar months by code, with no date and differing codes apart", () => {
    expect(
      lunarRuns(month("1888-02-12").days).map((r) => [r.from, r.to, r.text]),
    ).toEqual([
      [0, 10, "no date in this calendar"],
      [11, 28, "M01"],
    ]);
    expect(lunarRuns(month("2033-09-23").days).map((r) => r.text)).toEqual([
      "differs",
    ]);
  });
});

describe("pageOf", () => {
  it("names every day and selects one, and is blank before there is a month", async () => {
    show(pageOf(month("2017-02-27"), "2017-02-27"));
    expect(screen.getByRole("grid", { name: "February 2017" })).toBeVisible();
    expect(
      screen.getByRole("gridcell", { name: /27 February 2017, senbu/ }),
    ).toHaveAttribute("aria-selected", "true");
    await expectNoAxeViolations(host);
    host.remove();

    show(pageOf(null, ""));
    expect(screen.getByRole("grid", { name: "Month" })).toBeVisible();
    expect(
      screen.queryByRole("gridcell", { name: /February/ }),
    ).not.toBeInTheDocument();
  });
});

describe("figureOf", () => {
  it("draws a lane per name and one for the month, with the picked day ringed", async () => {
    show(figureOf(month("2017-02-27"), "2017-02-27"));
    expect(screen.getAllByRole("group")).toHaveLength(7);
    expect(lane("senbu 先負").getByRole("img", { name: "2017-02-27" }));
    expect(
      lane("senbu 先負").getByRole("img", { name: "The date, 2017-02-27" }),
    ).toHaveAttribute("aria-current", "true");
    expect(
      lane("Lunar month").getByRole("img", {
        name: "M02, 2017-02-26 to 2017-02-28",
      }),
    ).toBeVisible();
    await expectNoAxeViolations(host);
  });

  it("says which resolutions give each mark of a split day", () => {
    show(figureOf(month("2033-09-23"), "2033-09-23"));
    expect(
      lane("tomobiki 友引").getByRole("img", {
        name: "2033-09-23, with leap month 7",
      }),
    ).toBeVisible();
  });

  it("keeps seven lanes with no marks before there is a month", () => {
    show(figureOf(null, ""));
    expect(screen.getAllByRole("group")).toHaveLength(7);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});

describe("links", () => {
  const argsOf = (name: RegExp): unknown => {
    const url = new URL(
      screen.getByRole("link", { name }).getAttribute("href")!,
      "https://example.test",
    );
    return JSON.parse(url.searchParams.get("wa")!);
  };

  it("sends the date to the split and the year and name to the finder", () => {
    show(links("2017-02-27", 2017, dayOf("2017-02-27").reading));
    expect(argsOf(/Winter 2033 Split/)).toEqual({
      mode: "date",
      date: "2017-02-27",
    });
    expect(argsOf(/Day Finder/)).toEqual({ year: "2017", rokuyo: "senbu" });
  });

  it("sends the year alone on a split day, and nothing for refused text", () => {
    show(links("2033-09-23", 2033, dayOf("2033-09-23").reading));
    expect(argsOf(/Day Finder/)).toEqual({ year: "2033" });
    host.remove();
    show(links("", null, { kind: "refused", iso: "" }));
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
