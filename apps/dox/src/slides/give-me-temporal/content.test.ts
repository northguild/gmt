import { monthGrid } from "~/lib/slides/calendar-figures";
import { codeText, gmtSteps } from "~/lib/slides/gmt-call";
import { resolveLocal } from "@northguild/gmt/instant/convert";
import { convertUtcToZoned } from "@northguild/gmt/utc/convert";
import { experimentViews, zoneProbe } from "~/data/zone-probe";
import {
  DATE_DAY,
  DATE_HOUR,
  EXPERIMENT_LABELS,
  HIDDEN_BUGS,
  SOURCES,
  VISUALS,
  newMoonFacts,
  WHAT_TEMPORAL,
  reproScript,
} from "./content";
import { findFiling } from "~/lib/slides/filing";
import { GMT_CALLS } from "./gmt-calls";
import { REPORTS } from "./reports";

describe("what the bug slides draw", () => {
  it("runs each filing's own reproduction, with what it printed and what the filing expects", () => {
    const { crash, weekYear, engines } = VISUALS.runs;
    for (const [run, report, want] of [
      [crash, REPORTS.abort[0], REPORTS.abort[0].expected],
      [weekYear, REPORTS.abort[1], REPORTS.abort[1].repro.want],
      [engines, REPORTS.engines[0], REPORTS.engines[0].repro.want],
    ] as const) {
      expect(run.steps).toEqual([
        {
          code: report.repro.code,
          out: report.repro.output,
          outcome: "wrong",
          want,
        },
      ]);
    }
  });

  it("prints the next year where the calendar year belongs, as the report says", () => {
    const { repro, observed } = REPORTS.abort[1];
    expect(observed).toContain("week-of-year year");
    expect(repro.code).toContain("Date.UTC(2024,11,30)"); // date-ban: reads the quoted command
    expect(repro.output).toEqual([repro.want.replace("2024", "2025")]);
  });

  it("lands the Persian board on the dates and sources the report gives", () => {
    const { tehran } = VISUALS.counters;
    expect(REPORTS.years[1].expected).toContain(
      `${tehran.expected.value}, as ${tehran.expected.label}`,
    );
    expect(REPORTS.years[1].observed).toContain(
      `${tehran.observed.label} gave ${tehran.observed.value}`,
    );
    expect(tehran.input).toBe(REPORTS.years[1].repro.code);
  });

  it("lands the Japanese board on the era and year the report gives", () => {
    const { tokyo } = VISUALS.counters;
    expect(REPORTS.years[3].expected).toContain(
      `${tokyo.expected.label} ${tokyo.expected.value}`,
    );
    expect(REPORTS.years[3].observed).toContain(
      `${tokyo.observed.label} ${tokyo.observed.value}`,
    );
  });

  it("puts the Kolkata pages one day apart, as the report says", () => {
    const { kolkata } = VISUALS.calendars;
    expect(REPORTS.dayOff[0].observed).toContain(kolkata.caption);
    expect(kolkata.observed.day - kolkata.expected.day).toBe(1);
  });

  it("marks the Shanghai month page on the two dates the report gives", () => {
    const { shanghai } = VISUALS.calendars;
    const { month } = monthGrid(shanghai.month);
    expect(REPORTS.dayOff[1].observed).toContain(
      `${shanghai.month.slice(0, 4)} on ${shanghai.observed.day} ${month}`,
    );
    expect(REPORTS.dayOff[1].expected).toContain(
      `${shanghai.expected.day} ${month}`,
    );
    expect(REPORTS.dayOff[1].observed).toContain(shanghai.caption);
  });

  it("adds one month to a whole year rounded to months, as the report says", () => {
    const { repro, observed } = REPORTS.engines[0];
    expect(observed).toContain("until() or round()");
    expect(repro.code).toContain(".until(");
    expect(repro.code).toContain('smallestUnit: "months"');
    expect(repro.want).toBe('"P1Y"');
    expect(repro.output).toEqual(['"P1Y1M"']);
  });
});

describe("what each GMT step says the filed bug gives", () => {
  it("quotes each filing's own value or words", () => {
    const [date, parts] = GMT_CALLS.abort;
    expect(date.bug.gives).toBe(`"${REPORTS.abort[1].repro.output[0]}"`);
    expect(parts.bug.gives).toBe(REPORTS.abort[0].observed);
    expect(GMT_CALLS.years[1].bug.gives).toBe(REPORTS.years[3].observed);
    const [kolkata, shanghai] = GMT_CALLS.dayOff;
    expect(kolkata.bug.gives).toBe(REPORTS.dayOff[0].repro.output[0]);
    expect(shanghai.bug.gives).toBe(REPORTS.dayOff[1].repro.output[0]);
    expect(GMT_CALLS.engines[0].bug.gives).toBe(
      REPORTS.engines[0].repro.output[0],
    );
  });

  it("restates the Persian and Manila filings with their own dates", () => {
    const [persian] = GMT_CALLS.years;
    const { code } = REPORTS.years[1].repro;
    expect(code).toContain("year: 1503");
    expect(persian.bug.gives).toBe("2124-03-21");
    expect(REPORTS.years[1].observed).toContain(persian.bug.gives);
    const skipped = GMT_CALLS.manila[0];
    expect(REPORTS.manila[0].repro.code).toContain(
      skipped.args[0].slice(0, 10),
    );
    expect(skipped.bug.gives).toBe(REPORTS.manila[0].repro.output[0]);
  });

  it("shows each bug's own code, the report's reproduction", () => {
    for (const [slide, reports] of [
      ["abort", REPORTS.abort],
      ["years", REPORTS.years],
      ["dayOff", REPORTS.dayOff],
      ["manila", REPORTS.manila],
      ["engines", REPORTS.engines],
    ] as const) {
      const shown = GMT_CALLS[slide].flatMap((call) =>
        "bug" in call && call.bug ? [call.bug.code] : [],
      );
      const repros = reports.flatMap((r) =>
        "repro" in r && r.repro ? [r.repro.code] : [],
      );
      for (const code of shown) {
        expect(
          repros.some((r) => r === code || reproScript(r) === code),
          `${slide}: ${code}`,
        ).toBe(true);
      }
    }
  });

  it("builds the Persian bug's source from its fix release", () => {
    const { fixedIn } = findFiling("fullcalendar/temporal-polyfill#127");
    expect(GMT_CALLS.years[0].bug.by).toBe(
      `${fixedIn!.package} before ${fixedIn!.version}`,
    );
  });

  it("derives the Kolkata wanted date from the report's, in the Indian calendar", () => {
    const want = JSON.parse(REPORTS.dayOff[0].repro.want) as string;
    expect(GMT_CALLS.dayOff[0].want).toBe(`${want}[u-ca=indian]`);
  });
});

describe("what each GMT step expects", () => {
  it("expects the Gaelic date, and its parts, to spell the calendar year the Unicode ticket wants", () => {
    const [date, parts] = GMT_CALLS.abort;
    expect(date.want).toBe(REPORTS.abort[1].repro.want);
    expect(parts.want.map((p) => p.value).join("")).toBe(
      REPORTS.abort[1].repro.want,
    );
  });

  it("expects the Persian date native Temporal gives, and the Gregorian era for 1870", () => {
    const [persian, japanese] = GMT_CALLS.years;
    expect(REPORTS.years[1].expected).toContain(persian.args[0]);
    // The code is broken over lines to fit the stage, so compare it on one line.
    expect(REPORTS.years[1].repro.code.replace(/\s+/g, " ")).toContain(
      'year: 1503, monthCode: "M01", day: 1',
    );
    expect(persian.want).toBe("Farvardin 1, 1503 AP");
    expect(REPORTS.years[3].repro.code).toContain(japanese.args[0]);
    expect(REPORTS.years[3].expected).toContain(
      `year ${japanese.want.split(" ")[0]}`,
    );
  });

  it("expects Chinese New Year 2027 on the day the report gives", () => {
    const { shanghai } = VISUALS.calendars;
    expect(GMT_CALLS.dayOff[1].want).toEqual([
      `${shanghai.month}-${String(shanghai.expected.day).padStart(2, "0")}`,
    ]);
  });

  it("expects the whole year the report wants", () => {
    expect(codeText(GMT_CALLS.engines[0].want)).toBe(
      REPORTS.engines[0].repro.want,
    );
  });

  it("asks the Spring Festival second on the day-off step, where the slide's note reads it", () => {
    expect(GMT_CALLS.dayOff[1].name).toBe("holidayDates");
    expect(GMT_CALLS.dayOff[1].want).toEqual(["2027-02-06"]);
  });

  it("gets every expected value", async () => {
    const outcomes = Object.fromEntries(
      await Promise.all(
        Object.entries(GMT_CALLS).map(async ([slide, calls]) => [
          slide,
          (await gmtSteps(calls)).map((s) => s.outcome),
        ]),
      ),
    );
    expect(outcomes).toEqual({
      abort: ["right", "right"],
      years: ["right", "right"],
      dayOff: ["right", "right"],
      manila: ["right"],
      engines: ["right"],
    });
  });
});

describe("the new moon over Shanghai", () => {
  const record = SOURCES.newMoon2027;

  it("holds the figures the Naval Observatory's API returned", () => {
    expect(record.url).toBe(
      "https://aa.usno.navy.mil/api/moon/phases/year?year=2027",
    );
    expect(record.apiVersion).toBe("4.0.1");
    expect(record.retrieved).toBe("2026-11-19");
    expect(record.timeScale).toBe("UT");
    expect(record.phase).toEqual({
      year: 2027,
      month: 2,
      day: 6,
      phase: "New Moon",
      time: "15:56",
    });
  });

  it("states the instant as the record's own date and time", () => {
    expect(record.utc).toBe("2027-02-06T15:56:00Z");
  });

  it("reads Shanghai's clock four minutes before midnight, from gmt", () => {
    const facts = newMoonFacts();
    expect(facts.localTime).toBe("23:56");
    expect(facts.localDay).toBe("6 February");
    expect(facts.minutesToMidnight).toBe(4);
    expect(facts.utcDay).toBe("6 February 2027");
    expect(facts.utcTime).toBe(record.phase.time);
  });

  it("states the month rule and its clock in the Observatory's own words", () => {
    const hko = SOURCES.chineseMonth;
    expect(hko.url).toBe(
      "https://www.hko.gov.hk/en/Observatorys-Blog/101741/Which-day-is-the-Tuen-Ng-Festival-for-this-year-2013",
    );
    expect(hko.quotes[0]).toBe(
      'Each month in the lunar calendar starts with a "New Moon"',
    );
    expect(hko.quotes[1]).toContain("(UTC) plus eight hours");
    expect(hko.offset).toBe("+08:00");
    expect(newMoonFacts().calendarClock).toBe("UTC+8");
  });

  it("puts Shanghai on the calendar's clock at the new moon, from gmt", () => {
    expect(newMoonFacts().zoneOffset).toBe(SOURCES.chineseMonth.offset);
  });

  it("makes no claim about what the timing causes", () => {
    const text = JSON.stringify(newMoonFacts());
    expect(text).not.toMatch(/caus|because|bug/i);
  });
});

describe("the opening slides' own values", () => {
  it("gives Date's hour as gmt's compatible resolution of the skipped time, and the skipped hour", () => {
    expect(DATE_HOUR.expected).toBe("03:30");
    expect(DATE_HOUR.result).toBe(
      convertUtcToZoned(
        resolveLocal("2027-03-28T03:30:00", DATE_HOUR.zone, {
          disambiguation: "compatible",
        }),
        DATE_HOUR.zone,
      ).slice(11, 16),
    );
    expect(DATE_HOUR.result).not.toBe(DATE_HOUR.expected);
    expect(DATE_HOUR.jump).toMatchObject({ from: "03:00", to: "04:00" });
  });

  it("gives the day in UTC and in São Paulo as gmt reads it, and they differ", () => {
    const day = (zone: string) =>
      String(
        Number(convertUtcToZoned("2027-03-27T00:00:00Z", zone).slice(8, 10)),
      );
    expect(DATE_DAY.expected).toBe(day("UTC"));
    expect(DATE_DAY.result).toBe(day("America/Sao_Paulo"));
    expect(DATE_DAY.result).not.toBe(DATE_DAY.expected);
  });
});

describe("what the experiment slides say", () => {
  const views = experimentViews();

  it("labels each experiment in the record, and the calendars", () => {
    expect(Object.keys(EXPERIMENT_LABELS).sort()).toEqual(
      [...zoneProbe.experiments.map((e) => e.id), "calendars"].sort(),
    );
  });

  it("names the clock change on experiments 1 and 2 only", () => {
    expect(EXPERIMENT_LABELS.gaps.season).toBe("spring");
    expect(EXPERIMENT_LABELS.overlaps.season).toBe("fall");
    expect(EXPERIMENT_LABELS.host.season).toBeUndefined();
    expect(EXPERIMENT_LABELS.odd.season).toBeUndefined();
  });

  it("names, in the plain line of experiment 4, only places that experiment feeds", () => {
    const fed = views.find((v) => v.id === "odd")!.fed;
    for (const place of ["Apia", "Lord Howe", "Kathmandu", "Chatham"]) {
      expect(EXPERIMENT_LABELS.odd.plain).toContain(place);
      expect(fed).toContain(place);
    }
    expect(fed).toContain("skipped 30 Dec 2011");
    expect(EXPERIMENT_LABELS.odd.plain).toContain("skipped 30 December 2011");
    expect(EXPERIMENT_LABELS.odd.plain).toContain("UTC+05:45");
    expect(EXPERIMENT_LABELS.odd.plain).toContain("UTC+12:45");
    expect(fed).toContain("+05:45");
    expect(fed).toContain("+12:45");
  });

  it("says what the Apia step crosses only for the input the record gives, and it is true", () => {
    const { crosses } = EXPERIMENT_LABELS.odd;
    expect(crosses?.input).toBe(
      views.find((v) => v.id === "odd")!.example?.input,
    );
    expect(convertUtcToZoned("2010-09-25T23:00:00Z", "Pacific/Apia")).toMatch(
      /-11:00/,
    );
    expect(convertUtcToZoned("2010-09-26T12:00:00Z", "Pacific/Apia")).toMatch(
      /-10:00/,
    );
    expect(crosses?.text).toContain("26 September 2010");
  });

  it("asks experiment 3 about a machine's zone, and the record has the zones that broke", () => {
    expect(EXPERIMENT_LABELS.host.machine).toBe(true);
    expect(views.find((v) => v.id === "host")!.example?.zones).toBeInstanceOf(
      Array,
    );
  });

  it("prints GMT the way JavaScript does, from the recorded instant", async () => {
    const { GMT_JS } = await import("./content");
    expect(GMT_JS.intl.result).toBe("14:00 GMT+2");
    expect(GMT_JS.date.result).toContain("GMT+0200");
  });
});

describe("what Temporal is", () => {
  it("names where it runs from the probe's own record", () => {
    const node = zoneProbe.nodes.find(
      (n) => n.version === zoneProbe.answeredBy.native,
    )!;
    expect(WHAT_TEMPORAL.runs).toContain(`Node ${node.major}`);
    expect(WHAT_TEMPORAL.runs).toContain(zoneProbe.answeredBy.native);
    expect(WHAT_TEMPORAL.runs).not.toMatch(/polyfill/i);
  });

  it("asks the same time of Date and of Temporal, the zone in Temporal's value", () => {
    expect(WHAT_TEMPORAL.date.code).toContain("2027-03-28T15:30:00");
    expect(WHAT_TEMPORAL.temporal.code).toContain(
      "2027-03-28T15:30[Europe/Helsinki]",
    );
  });

  it("asks a time that exists in the zone, so the answer it prints is the time asked", () => {
    const { local, zone } = WHAT_TEMPORAL.asked;
    const instant = resolveLocal(local, zone, { disambiguation: "reject" });
    expect(instant).not.toBe("");
    expect(convertUtcToZoned(instant, zone).slice(0, 19)).toBe(local);
    for (const side of [WHAT_TEMPORAL.date, WHAT_TEMPORAL.temporal])
      expect(side.code).toContain(`// ${local.slice(11, 16)} `);
  });
});

describe("the hidden date bugs slide", () => {
  const row = (zone: string) => HIDDEN_BUGS.zones.find((z) => z.zone === zone)!;

  it("shows Apia and Niue at the same time on different dates", () => {
    expect(row("Pacific/Apia")).toMatchObject({
      offset: "UTC+13:00",
      time: "23:30:00",
      date: "28 Mar 2027",
    });
    expect(row("Pacific/Niue")).toMatchObject({
      offset: "UTC-11:00",
      time: "23:30:00",
      date: "27 Mar 2027",
    });
  });

  it("puts the same four zones in the pipeline as in the table", () => {
    for (const { zone } of HIDDEN_BUGS.zones)
      expect(HIDDEN_BUGS.pipeline).toContain(zone);
  });
});
