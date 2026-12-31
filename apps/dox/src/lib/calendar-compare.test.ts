import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import {
  calendarFigures,
  GMT_CALENDARS,
  libraryCalendars,
} from "../data/calendar-coverage";
import { CALENDAR_SURVEY, CALENDAR_SURVEY_DATE } from "../data/calendar-survey";
import {
  calendarSurveyParagraphs,
  computedCalendarRegions,
  computedCalendarsIntro,
  shortRange,
  temporalCalendarsTable,
} from "./calendar-compare";
import { cellHtml } from "./compare-table";
import { pageExpressionValues } from "./page-expression-values";
import { stripMdx } from "./page-markdown";

const table = temporalCalendarsTable();
const regions = computedCalendarRegions();
const temporal = GMT_CALENDARS.filter((c) => !c.computed);
const inOrder = (names: string[]) =>
  [...names].sort((a, b) => a.localeCompare(b, "en"));

describe("the table of the calendars Temporal defines", () => {
  it("has one column for GMT and each measured library", () => {
    expect(table.head).toEqual([
      "Calendar",
      "GMT",
      ...libraryCalendars.map((l) => l.name),
      "Dates GMT gives",
    ]);
  });

  it("has one row for each Temporal calendar, in alphabetical order", () => {
    const names = table.rows.map((row) => row[0].text);
    expect(names).toEqual(inOrder(temporal.map((c) => c.name)));
  });

  it("says in each cell what the measurement says", () => {
    for (const row of table.rows) {
      const { id } = temporal.find((c) => c.name === row[0].text)!;
      libraryCalendars.forEach((library, i) => {
        const expected = library.convertAndArithmetic.includes(id)
          ? "Works in it"
          : library.formatOnly.includes(id)
            ? "Writes dates"
            : "No";
        expect(row[i + 2].text, `${library.name} ${id}`).toBe(expected);
      });
    }
  });

  it("writes the word of every mark, so nothing is told by colour alone", () => {
    expect(cellHtml({ text: "No", mark: "none" })).toContain(">No<");
  });
});

describe("the calendars Temporal does not define", () => {
  it("lists every other GMT calendar once, so the two lists hold them all", () => {
    const listed = [
      ...table.rows.map((row) => row[0].text),
      ...regions.flatMap((r) => r.calendars.map((c) => c.name)),
    ];
    expect(inOrder(listed)).toEqual(inOrder(GMT_CALENDARS.map((c) => c.name)));
  });

  it("puts regions, and the calendars in each, in alphabetical order", () => {
    const names = regions.map((r) => r.name);
    expect(names).toEqual(inOrder(names));
    for (const region of regions) {
      const calendars = region.calendars.map((c) => c.name);
      expect(calendars).toEqual(inOrder(calendars));
    }
  });

  it("links each calendar to its reference page", () => {
    const routes = readFileSync(
      resolve(import.meta.dirname, "../generated/reference/route-manifest.ts"),
      "utf8",
    );
    for (const { href } of regions.flatMap((r) => r.calendars)) {
      expect(routes).toContain(`"${href.replace(/\/$/, "")}"`);
    }
  });

  it("states what a range leaves out", () => {
    const byId = new Map(
      regions.flatMap((r) => r.calendars).map((c) => [c.id, c]),
    );
    expect(byId.get("maya")).toMatchObject({
      range: "any date",
      limit: "converts only",
    });
    expect(byId.get("islamic-crescent")?.limit).toBe(
      "needs a visibility rule from you",
    );
    expect(shortRange("chinese")).toBe("1900 to 2100, approximate outside");
    expect(computedCalendarsIntro()).toContain("alphabetical order");
  });
});

describe("the survey of packages the page does not compare", () => {
  it("keeps GMT ahead on date arithmetic, as the page says", () => {
    const gmt = Number(calendarFigures().withArithmetic);
    for (const p of CALENDAR_SURVEY) {
      expect(p.arithmetic, p.name).toBeLessThan(gmt);
    }
  });

  it("prints every package with its version, and the survey's date", () => {
    const text = calendarSurveyParagraphs().join(" ");
    for (const p of CALENDAR_SURVEY) {
      expect(text).toContain(`\`${p.name}\` ${p.version}`);
    }
    expect(text).toContain(`on ${CALENDAR_SURVEY_DATE}`);
  });

  it("says a package with a longer list has one", () => {
    const total = Number(calendarFigures().total);
    const text = calendarSurveyParagraphs();
    for (const p of CALENDAR_SURVEY.filter((s) => s.listed > total)) {
      expect(text.find((t) => t.includes(p.name))).toContain(
        `lists more calendars than GMT, ${p.listed} by its own list`,
      );
    }
  });
});

describe("the .md twin of /compare", () => {
  const twin = stripMdx(
    readFileSync(
      resolve(import.meta.dirname, "../content/docs/compare.mdx"),
      "utf8",
    ),
    { gmtVersion: "1.0.0", values: pageExpressionValues() },
  );

  it("holds the table, the list and the limits", () => {
    expect(twin).toContain(`| ${table.head.join(" | ")} |`);
    for (const region of regions) {
      expect(twin).toContain(`#### ${region.name}`);
      for (const c of region.calendars) expect(twin).toContain(`[${c.name}]`);
    }
    expect(twin).toContain(calendarFigures().limits);
    expect(twin).toContain(calendarSurveyParagraphs()[0]);
  });
});
