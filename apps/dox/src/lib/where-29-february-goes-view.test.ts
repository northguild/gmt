/**
 * @vitest-environment jsdom
 */
import { screen } from "@testing-library/dom";
import { installJsdomShims } from "~/test/jsdom-shims";
import { renderHtml } from "~/widgets/test-fixture";
import { leapFacts, yearReading } from "./where-29-february-goes";
import { loadLeapLib, type LeapLib } from "./where-29-february-goes-lib";
import {
  answerOf,
  captionOf,
  lanesContent,
  linksOf,
  sentenceOf,
  summaryOf,
} from "./where-29-february-goes-view";

installJsdomShims();

let lib: LeapLib;

beforeAll(async () => {
  lib = await loadLeapLib();
});

/** The day as the ISO text, so a test reads which day a sentence names. */
const day = (iso: string) => iso;

const sentence = (year: number, calendar: string) => {
  const reading = yearReading(lib, year);
  const at = lib.lanes.findIndex((l) => l.label === calendar);
  return sentenceOf(reading.lanes[at]!, reading.dates, day);
};

/** The text a reader gets; a reserved line also holds hidden samples of other answers. */
const shown = (words: string) => screen.getByText(words, { selector: "*" });

describe("sentenceOf", () => {
  it.each([
    [
      "Nanakshahi",
      "From 2024-03-14 every day here reads as it did the year before.",
    ],
    ["Armenian", "Dates here still read differently on 2024-04-20."],
    ["Revised Julian", "Every other day here reads as it did the year before."],
  ])("describes %s in 2024", (calendar, words) => {
    expect(sentence(2024, calendar)).toBe(words);
  });

  it("says a calendar with no date in the window has none", () => {
    expect(sentence(1896, "Bikram Sambat")).toBe(
      "This calendar has no date here.",
    );
  });
});

describe("the answer and the caption", () => {
  it("answers a leap year", () => {
    renderHtml(answerOf(leapFacts(lib, { year: "2024" })));
    expect(shown("2024 has a 29 February.")).toBeInTheDocument();
  });

  it("answers a common year and says which year the lanes keep", () => {
    const common = leapFacts(lib, { year: "2100" });
    renderHtml(answerOf(common));
    expect(shown("2100 has no 29 February.")).toBeInTheDocument();
    renderHtml(captionOf(common));
    expect(
      shown(
        "The days from 2096-02-20 to 2096-04-20, in the last leap year read.",
      ),
    ).toBeInTheDocument();
  });

  it("is NO SIGNAL for text that is no year", () => {
    renderHtml(answerOf(leapFacts(lib, { year: "14x" })));
    expect(screen.getAllByText(/NO SIGNAL/).length).toBeGreaterThan(0);
  });
});

describe("lanesContent", () => {
  it("draws 29 February clear of the month codes in every lane", () => {
    const { lanes } = lanesContent(
      lib.lanes,
      leapFacts(lib, { year: "2024" }),
      day,
    );
    expect(lanes).toHaveLength(lib.lanes.length);
    for (const lane of lanes) {
      const leap = lane.marks!.filter((mark) => mark.emphasis === true);
      expect(leap, lane.label).toEqual([
        expect.objectContaining({ label: "29 February 2024", under: true }),
      ]);
    }
  });
});

describe("a calendar's page", () => {
  it("keeps the last leap year's dates in a common year, as the lanes do", () => {
    const facts = leapFacts(lib, { year: "2100" });
    const { pages } = lanesContent(lib.lanes, facts, day);
    renderHtml(pages.find((page) => page.label === "Nanakshahi")!.body);
    const headers = screen.getAllByRole("columnheader");
    expect(headers.map((h) => h.textContent)).toEqual(["Day", "2096", "2095"]);
    expect(
      shown("From 2096-03-14 every day here reads as it did the year before."),
    ).toBeInTheDocument();
  });
});

describe("linksOf", () => {
  it("starts each tool from 29 February of the year drawn", () => {
    renderHtml(linksOf(leapFacts(lib, { year: "2100" })));
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(4);
    for (const link of links) {
      expect(decodeURIComponent(link.getAttribute("href")!)).toMatch(
        /2096-02-29|--02-29/,
      );
    }
  });
});

describe("summaryOf", () => {
  it("reports every calendar", () => {
    const summary = summaryOf(lib.lanes, leapFacts(lib, { year: "2024" }));
    for (const lane of lib.lanes) expect(summary).toContain(`${lane.label}:`);
  });

  it("counts no days for a calendar with none to compare", () => {
    const summary = summaryOf(lib.lanes, leapFacts(lib, { year: "2000" }));
    expect(summary).toContain("Baháʼí: no date, no day to compare.");
  });

  it("names the year the lanes show for a common year", () => {
    expect(summaryOf(lib.lanes, leapFacts(lib, { year: "2100" }))).toBe(
      "2100 has no 29 February. The lanes show 2096.",
    );
  });
});
