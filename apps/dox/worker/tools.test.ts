/**
 * Two things are pinned here:
 *
 * 1. Each tool's `execute` accepts a real call and reports a hallucinated zone
 *    rather than throwing.
 * 2. **The `ai` SDK behaviour the whole execute-vs-execute-less decision rests
 *    on.** That is a claim about a dependency, so it is asserted rather than
 *    written down — an `ai` upgrade that changed it would otherwise reintroduce
 *    a bug that only shows up on a reader's second question.
 */
import { convertToModelMessages, type UIMessage } from "ai";
import {
  DOX_TOOL_DOCS,
  DOX_TOOL_NAMES,
  ENABLED_TOOL_NAMES,
  showCronInAZoneInput,
  showLeapDayBirthdayInput,
  showLunarNewYearFinderInput,
  showCalendarConverterInput,
  showLunarBirthdayInput,
} from "../src/lib/dox-tools";
import { buildWorkerTools, chatDocFor } from "./tools";

/* Every defined tool, not only the offered ones: a pending tool's `execute` is
   worth testing before its widget lands, so enabling it is a one-line change
   rather than a change plus a new test. Production never passes an argument —
   see `buildWorkerTools`. */
const tools = buildWorkerTools(DOX_TOOL_NAMES);

/** Invoke a tool's `execute` the way `streamText` does. */
async function run(name: keyof typeof tools, input: unknown) {
  const tool = tools[name] as {
    execute: (input: unknown, options: unknown) => unknown;
  };
  return (await tool.execute(input, {
    toolCallId: "c1",
    messages: [],
  })) as { ok: boolean; widget: string; note?: string };
}

describe("worker tool execute", () => {
  // A name with no entry is silently never offered to the model.
  it("has an entry for every enabled tool", () => {
    const offered = Object.keys(buildWorkerTools(ENABLED_TOOL_NAMES));
    expect(
      ENABLED_TOOL_NAMES.filter((name) => !offered.includes(name)),
    ).toEqual([]);
  });

  it("accepts a real globe call", async () => {
    const result = await run("showGlobe", { zone: "Asia/Tokyo" });
    expect(result.ok).toBe(true);
    expect(result.widget).toBe("globe");
  });

  it("reports an invented zone instead of throwing", async () => {
    // Shape-valid, semantically nonsense — it clears the zod regex by design.
    const result = await run("showGlobe", { zone: "Mars/Olympus_Mons" });
    expect(result.ok).toBe(false);
    expect(result.note).toContain("Mars/Olympus_Mons");
  });

  it("checks both ends of a conversion", async () => {
    expect(
      (
        await run("showConverterBench", {
          value: "2026-11-01T01:30",
          from: "America/New_York",
          to: "Asia/Tokyo",
        })
      ).ok,
    ).toBe(true);

    expect(
      (
        await run("showConverterBench", {
          value: "2026-11-01T01:30",
          from: "America/New_York",
          to: "Nowhere/Special",
        })
      ).ok,
    ).toBe(false);
  });

  it("validates the DST inspector's zone", async () => {
    expect(
      (await run("showDstInspector", { zone: "America/New_York", year: 2026 }))
        .ok,
    ).toBe(true);
    expect(
      (await run("showDstInspector", { zone: "Fake/Zone", year: 2026 })).ok,
    ).toBe(false);
  });

  it("validates the planner's zones", async () => {
    expect(
      (
        await run("showZonePlanner", {
          zones: ["America/New_York", "Asia/Tokyo"],
        })
      ).ok,
    ).toBe(true);
    const rejected = await run("showZonePlanner", {
      zones: ["America/New_York", "Fake/Zone"],
    });
    expect(rejected.ok).toBe(false);
    expect(rejected.note).toContain("Fake/Zone");
  });

  it("validates the Holiday Rule Builder's zone", async () => {
    expect(await run("showHolidayRuleBuilder", {})).toEqual({
      ok: true,
      widget: "holiday-rule-builder",
    });
    expect(
      await run("showHolidayRuleBuilder", { zone: "Europe/Oslo" }),
    ).toEqual({ ok: true, widget: "holiday-rule-builder" });
    const rejected = await run("showHolidayRuleBuilder", {
      zone: "Fake/Zone",
    });
    expect(rejected.ok).toBe(false);
    expect(rejected.note).toContain("Fake/Zone");
  });

  it("accepts a B/L date stamp for a zone the library cannot read, and for an offset", async () => {
    // Other zone tools reject an unknown zone. This one does not: a place the
    // library does not read is the widget's own NO SIGNAL, with its reason.
    for (const timeZone of ["Mars/Base", "+08:00", "America/New_York"]) {
      const result = await run("showBlDateStamp", {
        value: "2024-06-16T01:00:00Z",
        event: "shippedOnBoard",
        timeZone,
        zone2: "Fake/Zone",
      });
      expect(result, timeZone).toEqual({ ok: true, widget: "bl-date-stamp" });
    }
  });

  it("accepts the Canada checker with no zone or a listed one, and refuses any other", async () => {
    expect(await run("showCanadaClockChange", {})).toEqual({
      ok: true,
      widget: "canada-clock-change",
    });
    expect(
      await run("showCanadaClockChange", { zone: "America/Winnipeg" }),
    ).toEqual({ ok: true, widget: "canada-clock-change" });
    const refused = await run("showCanadaClockChange", {
      zone: "Europe/London",
    });
    expect(refused).toMatchObject({ ok: false, widget: "canada-clock-change" });
  });

  it("accepts the Morocco checker with no zone or a listed one, and refuses any other", async () => {
    expect(await run("showMoroccoClockChange", {})).toEqual({
      ok: true,
      widget: "morocco-clock-change",
    });
    expect(
      await run("showMoroccoClockChange", { zone: "Europe/Madrid" }),
    ).toEqual({ ok: true, widget: "morocco-clock-change" });
    const refused = await run("showMoroccoClockChange", {
      zone: "America/Toronto",
    });
    expect(refused).toMatchObject({
      ok: false,
      widget: "morocco-clock-change",
    });
    expect(refused).toHaveProperty("note");
  });

  it("accepts the Sunshine Protection Act with no place or a listed one, and refuses any other", async () => {
    const ok = { ok: true, widget: "sunshine-protection-act" };
    expect(
      await run("showUsSunshineProtectionAct", { view: { kind: "today" } }),
    ).toEqual(ok);
    expect(
      await run("showUsSunshineProtectionAct", {
        view: { kind: "today", zone: "America/Phoenix" },
      }),
    ).toEqual(ok);
    expect(
      await run("showUsSunshineProtectionAct", {
        view: { kind: "proposals", state: "DE" },
      }),
    ).toEqual(ok);
    for (const view of [
      { kind: "today", zone: "Europe/Madrid" },
      { kind: "proposals", state: "ZZ" },
    ]) {
      const refused = await run("showUsSunshineProtectionAct", { view });
      expect(refused).toMatchObject({
        ok: false,
        widget: "sunshine-protection-act",
      });
      expect(refused).toHaveProperty("note");
    }
  });

  it("rejects a whitespace-only stored-time list in the tool's own schema", () => {
    const schema = (
      tools.showStoredTimeAudit as unknown as {
        inputSchema: {
          safeParse: (v: unknown) => { success: boolean; data?: unknown };
        };
      }
    ).inputSchema;
    for (const values of [" ", "\n", " \t\n "]) {
      expect(schema.safeParse({ values }).success, values).toBe(false);
    }
    const padded = " 2026-03-29T01:30:00+02:00[Europe/London] ";
    const ok = schema.safeParse({ values: padded });
    expect(ok.success).toBe(true);
    expect(ok.data).toEqual({ values: padded });
  });

  describe("showCronInAZone refusals", () => {
    const input = { line: "30 1 * * *", zone: "Europe/London", year: 2024 };

    it("accepts a line the grammar would refuse, because that is the widget's NO SIGNAL", async () => {
      expect(
        (await run("showCronInAZone", { ...input, line: "@reboot" })).ok,
      ).toBe(true);
      expect((await run("showCronInAZone", input)).ok).toBe(true);
    });

    it("accepts a call with no zone, and looks nothing up", async () => {
      const r = await run("showCronInAZone", {
        line: input.line,
        year: input.year,
      });
      expect(r).toMatchObject({ ok: true, widget: "cron-in-a-zone" });
    });

    it("refuses a year outside 1900 to 2100, in the schema and in execute", async () => {
      for (const year of [1899, 2101]) {
        const bad = { ...input, year };
        expect(showCronInAZoneInput.safeParse(bad).success).toBe(false);
        expect(await run("showCronInAZone", bad)).toMatchObject({
          ok: false,
          widget: "cron-in-a-zone",
        });
      }
      expect(showCronInAZoneInput.safeParse(input).success).toBe(true);
      expect(
        showCronInAZoneInput.safeParse({ line: input.line, year: 2024 })
          .success,
      ).toBe(true);
    });

    it("refuses a zone this runtime does not know", async () => {
      const r = await run("showCronInAZone", {
        ...input,
        zone: "Mars/Olympus",
      });
      expect(r).toMatchObject({ ok: false, widget: "cron-in-a-zone" });
      expect(r.note).toContain("Mars/Olympus");
    });

    it("refuses a contradictory input: no year, a bad change, a long after", async () => {
      for (const bad of [
        { line: input.line, zone: input.zone },
        { ...input, change: "21" },
        { ...input, after: "x".repeat(65) },
      ]) {
        const r = await run("showCronInAZone", bad);
        expect(r).toMatchObject({ ok: false, widget: "cron-in-a-zone" });
      }
    });
  });

  describe("showLunarNewYearFinder refusals", () => {
    it("accepts a year the library places nowhere, because that is the widget's NO SIGNAL", async () => {
      expect(
        await run("showLunarNewYearFinder", { year: 275760 }),
      ).toMatchObject({ ok: true, widget: "lunar-new-year-finder" });
    });

    it("refuses a non-integer year and a calendar outside the two", async () => {
      for (const bad of [{ year: 2030.5 }, { calendar: "hebrew" }]) {
        expect(showLunarNewYearFinderInput.safeParse(bad).success).toBe(false);
      }
    });
  });

  describe("showCalendarConverter refusals", () => {
    it("accepts a date no calendar reads, because that is the widget's NO SIGNAL", async () => {
      expect(
        await run("showCalendarConverter", { date: "2024-02-30" }),
      ).toMatchObject({ ok: true, widget: "calendar-converter" });
    });

    it("refuses a calendar outside the library's list", () => {
      expect(
        showCalendarConverterInput.safeParse({ calendar: "klingon" }).success,
      ).toBe(false);
      expect(
        showCalendarConverterInput.safeParse({ calendar: "dangi" }).success,
      ).toBe(true);
    });
  });

  describe("showLunarBirthday refusals", () => {
    it("accepts a birth date no calendar reads, because that is the widget's NO SIGNAL", async () => {
      expect(
        await run("showLunarBirthday", { birth: "2024-02-30" }),
      ).toMatchObject({ ok: true, widget: "lunar-birthday" });
    });

    it("refuses a calendar that is not lunisolar, and a year that is no integer", () => {
      expect(
        showLunarBirthdayInput.safeParse({ calendar: "hebrew" }).success,
      ).toBe(false);
      expect(showLunarBirthdayInput.safeParse({ year: 2033.5 }).success).toBe(
        false,
      );
      expect(
        showLunarBirthdayInput.safeParse({ calendar: "dangi", year: 2033 })
          .success,
      ).toBe(true);
    });
  });

  describe("showLeapDayBirthday refusals", () => {
    it("accepts a value no reader would read, because that is the widget's NO SIGNAL", async () => {
      expect(
        await run("showLeapDayBirthday", { value: "--02-30" }),
      ).toMatchObject({ ok: true, widget: "leap-day-birthday" });
    });

    it("refuses an empty value, a non-integer year and a bad locale tag", async () => {
      for (const bad of [
        { value: "" },
        { value: "--02-29", year: 2023.5 },
        { value: "--02-29", locale: "not a locale" },
      ]) {
        expect(showLeapDayBirthdayInput.safeParse(bad).success).toBe(false);
      }
      expect(
        showLeapDayBirthdayInput.safeParse({
          value: "--02-29",
          year: 2023,
          locale: "de-DE",
        }).success,
      ).toBe(true);
    });
  });

  describe("showColumnTimestampBridge refusals", () => {
    const refused = async (input: Record<string, unknown>, words: RegExp) => {
      const r = await run("showColumnTimestampBridge", input);
      expect(r.ok).toBe(false);
      expect(r.note).toMatch(words);
    };

    it("accepts an encode call and a stored-value call", async () => {
      expect(
        (
          await run("showColumnTimestampBridge", {
            value: "2024-01-01T00:00:00Z",
          })
        ).ok,
      ).toBe(true);
      expect(
        (
          await run("showColumnTimestampBridge", {
            int64: "-1",
            unit: "second",
          })
        ).ok,
      ).toBe(true);
    });

    it("refuses a zone this runtime does not know", async () => {
      await refused(
        { value: "2024-01-01T00:00:00Z", zone: "Mars/Olympus" },
        /Mars\/Olympus/,
      );
    });

    it("refuses a unit that is not one of the four", async () => {
      await refused({ value: "2024-01-01T00:00:00Z", unit: "decade" }, /unit/);
    });

    it("refuses an int96Form that is not record or bytes", async () => {
      await refused({ bytes: "00".repeat(12), int96Form: "xyz" }, /int96Form/);
    });

    it("refuses a stored value that is not the right shape", async () => {
      await refused({ int64: "1.5" }, /int64/);
    });

    it("refuses a call with neither a value nor a stored value", async () => {
      await refused({ unit: "second" }, /Send a value/);
    });

    it("refuses mode encode with a stored value", async () => {
      await refused({ mode: "encode", int64: "0" }, /mode decode/);
    });

    it("refuses mode decode with a value", async () => {
      await refused(
        { mode: "decode", value: "2024-01-01T00:00:00Z", int64: "0" },
        /encode mode/,
      );
    });

    it("refuses bytes with int96Form record", async () => {
      await refused(
        { bytes: "00".repeat(12), int96Form: "record" },
        /int96Form bytes/,
      );
    });
  });

  describe("showDatabaseTimestampReader refusals", () => {
    it("refuses a contradiction between the form and the values", async () => {
      for (const input of [
        { form: "redis-time", value: "1" },
        { form: "postgresql-timestamptz", value: "x", zone: "Europe/London" },
      ]) {
        expect(await run("showDatabaseTimestampReader", input)).toMatchObject({
          ok: false,
          widget: "database-timestamp-reader",
        });
      }
    });

    it("refuses a zone this runtime does not know, with the shared sentence", async () => {
      const r = await run("showDatabaseTimestampReader", {
        form: "mysql-timestamp",
        value: "2024-03-15 14:30:00",
        zone: "Mars/Olympus",
      });
      expect(r.ok).toBe(false);
      expect(r.note).toBe(
        "not IANA time zones this runtime knows: Mars/Olympus.",
      );
    });

    it("accepts a valid call, with or without a zone", async () => {
      expect(
        await run("showDatabaseTimestampReader", {
          form: "postgresql-timestamptz",
          value: "2024-03-15 14:30:00+00",
        }),
      ).toMatchObject({ ok: true, widget: "database-timestamp-reader" });
      expect(
        (
          await run("showDatabaseTimestampReader", {
            form: "mysql-timestamp",
            value: "2024-03-15 14:30:00",
            zone: "Asia/Kolkata",
          })
        ).ok,
      ).toBe(true);
    });

    it("takes a blank zone as no zone", async () => {
      expect(
        await run("showDatabaseTimestampReader", {
          form: "mysql-timestamp",
          value: "2024-03-15 14:30:00",
          zone: "",
        }),
      ).toMatchObject({ ok: true, widget: "database-timestamp-reader" });
    });
  });

  describe("showTai64nLogReader", () => {
    const schema = (
      tools.showTai64nLogReader as unknown as {
        inputSchema: {
          safeParse: (v: unknown) => { success: boolean; data?: unknown };
        };
      }
    ).inputSchema;

    it("accepts a log line with a label", async () => {
      const input = { values: "@40000000659200a500000000 service started" };
      expect(schema.safeParse(input).success).toBe(true);
      expect(await run("showTai64nLogReader", input)).toMatchObject({
        ok: true,
        widget: "tai64n-log-reader",
      });
    });

    it("refuses a whitespace-only list in the tool's own schema", () => {
      for (const values of [" ", "\n", " \t\n "]) {
        expect(schema.safeParse({ values }).success, values).toBe(false);
      }
    });
  });

  describe("showFixTimestampReader", () => {
    const schema = (
      tools.showFixTimestampReader as unknown as {
        inputSchema: {
          safeParse: (v: unknown) => { success: boolean; data?: unknown };
        };
      }
    ).inputSchema;

    it("accepts a stamp, an instant, both or neither", async () => {
      for (const input of [
        { stamp: "20161231-23:59:60.500" },
        { instant: "2024-06-15T14:30:00.123Z" },
        { stamp: "20240615-14:30:00.100", instant: "2016-12-31T23:59:60Z" },
        {},
      ]) {
        expect(schema.safeParse(input).success).toBe(true);
        expect(await run("showFixTimestampReader", input)).toMatchObject({
          ok: true,
          widget: "fix-timestamp-reader",
        });
      }
    });

    it("refuses a stamp or instant over 64 characters in the tool's own schema", () => {
      expect(schema.safeParse({ stamp: "a".repeat(64) }).success).toBe(true);
      expect(schema.safeParse({ stamp: "a".repeat(65) }).success).toBe(false);
      expect(schema.safeParse({ instant: "a".repeat(65) }).success).toBe(false);
    });
  });

  describe("showFhirDateChecker", () => {
    const schema = (
      tools.showFhirDateChecker as unknown as {
        inputSchema: {
          safeParse: (v: unknown) => { success: boolean; data?: unknown };
        };
      }
    ).inputSchema;

    it("accepts a value exactly as given, preset values included", async () => {
      for (const value of [
        "2024-06",
        "2024-02-30",
        "2015-02-07T13:28:17-05:00",
      ]) {
        expect(schema.safeParse({ value }).success).toBe(true);
        expect(await run("showFhirDateChecker", { value })).toMatchObject({
          ok: true,
          widget: "fhir-date-checker",
        });
      }
    });

    it("refuses an empty value and one over 64 characters", () => {
      expect(schema.safeParse({ value: "" }).success).toBe(false);
      expect(schema.safeParse({}).success).toBe(false);
      expect(schema.safeParse({ value: "a".repeat(64) }).success).toBe(true);
      expect(schema.safeParse({ value: "a".repeat(65) }).success).toBe(false);
    });
  });

  describe("showSwiftValueDateReader", () => {
    const schema = (
      tools.showSwiftValueDateReader as unknown as {
        inputSchema: {
          safeParse: (v: unknown) => { success: boolean; data?: unknown };
        };
      }
    ).inputSchema;

    it("accepts a value, a date or both", async () => {
      for (const input of [
        { value: "350615" },
        { date: "2024-06-15" },
        { value: "350615", date: "2024-06-15" },
      ]) {
        expect(schema.safeParse(input).success).toBe(true);
        expect(await run("showSwiftValueDateReader", input)).toMatchObject({
          ok: true,
          widget: "swift-value-date-reader",
        });
      }
    });

    it("needs a value or a date", () => {
      expect(schema.safeParse({}).success).toBe(false);
    });

    it("refuses a value over 16 characters and a date over 32", () => {
      expect(schema.safeParse({ value: "9".repeat(17) }).success).toBe(false);
      expect(schema.safeParse({ date: "x".repeat(33) }).success).toBe(false);
    });
  });

  describe("showGtfsServiceDayClock", () => {
    const schema = (
      tools.showGtfsServiceDayClock as unknown as {
        inputSchema: {
          safeParse: (v: unknown) => { success: boolean; data?: unknown };
        };
      }
    ).inputSchema;

    it("accepts a date, a time, a zone, a preset, or any mix, all as strings", async () => {
      for (const input of [
        {
          serviceDate: "20260329",
          time: "08:00:00",
          timeZone: "Europe/Berlin",
        },
        { preset: "spring-forward" },
        { time: "" },
      ]) {
        expect(schema.safeParse(input).success).toBe(true);
        expect(await run("showGtfsServiceDayClock", input)).toMatchObject({
          ok: true,
          widget: "gtfs-service-day-clock",
        });
      }
    });

    it("needs at least one argument and knows only the page's presets", () => {
      expect(schema.safeParse({}).success).toBe(false);
      expect(schema.safeParse({ preset: "far-future" }).success).toBe(false);
    });

    it("coerces nothing and caps each argument", () => {
      expect(schema.safeParse({ serviceDate: 20260329 }).success).toBe(false);
      expect(schema.safeParse({ serviceDate: "9".repeat(17) }).success).toBe(
        false,
      );
      expect(schema.safeParse({ time: "9".repeat(17) }).success).toBe(false);
      expect(schema.safeParse({ timeZone: "a".repeat(64) }).success).toBe(true);
      expect(schema.safeParse({ timeZone: "a".repeat(65) }).success).toBe(
        false,
      );
    });
  });

  describe("showGtfsTripBoard", () => {
    const schema = (
      tools.showGtfsTripBoard as unknown as {
        inputSchema: {
          safeParse: (v: unknown) => { success: boolean; data?: unknown };
        };
      }
    ).inputSchema;
    const header = "stop_id,arrival_time,departure_time,stop_timezone";

    it("accepts rows, a date, a zone, a preset, or any mix, all as strings", async () => {
      for (const input of [
        {
          stopTimes: `${header}\na,08:00:00,08:00:00,`,
          date: "20260615",
          zone: "Europe/Madrid",
        },
        { preset: "border" },
        { date: "" },
      ]) {
        expect(schema.safeParse(input).success).toBe(true);
        expect(await run("showGtfsTripBoard", input)).toMatchObject({
          ok: true,
          widget: "gtfs-trip-board",
        });
      }
    });

    it("needs at least one argument and knows only the page's presets", () => {
      expect(schema.safeParse({}).success).toBe(false);
      expect(schema.safeParse({ preset: "far-future" }).success).toBe(false);
    });

    it("coerces nothing and caps each argument", () => {
      expect(schema.safeParse({ date: 20260615 }).success).toBe(false);
      expect(schema.safeParse({ date: "9".repeat(17) }).success).toBe(false);
      expect(schema.safeParse({ zone: "a".repeat(64) }).success).toBe(true);
      expect(schema.safeParse({ zone: "a".repeat(65) }).success).toBe(false);
      expect(schema.safeParse({ stopTimes: "a".repeat(2000) }).success).toBe(
        true,
      );
      expect(schema.safeParse({ stopTimes: "a".repeat(2001) }).success).toBe(
        false,
      );
    });
  });

  describe("showGtfsTimeReader", () => {
    const schema = (
      tools.showGtfsTimeReader as unknown as {
        inputSchema: {
          safeParse: (v: unknown) => { success: boolean; data?: unknown };
        };
      }
    ).inputSchema;

    it("accepts a value, seconds, days, or any mix, all as strings", async () => {
      for (const input of [
        { value: "25:35:00" },
        { seconds: "5700", dayOverflow: "1" },
        { value: "25:35:00", seconds: "0" },
        { dayOverflow: "" },
      ]) {
        expect(schema.safeParse(input).success).toBe(true);
        expect(await run("showGtfsTimeReader", input)).toMatchObject({
          ok: true,
          widget: "gtfs-time-reader",
        });
      }
    });

    it("needs at least one argument", () => {
      expect(schema.safeParse({}).success).toBe(false);
    });

    it("coerces nothing and caps each argument at 16 characters", () => {
      expect(schema.safeParse({ seconds: 5700 }).success).toBe(false);
      expect(schema.safeParse({ dayOverflow: 1 }).success).toBe(false);
      for (const key of ["value", "seconds", "dayOverflow"]) {
        expect(schema.safeParse({ [key]: "9".repeat(16) }).success).toBe(true);
        expect(schema.safeParse({ [key]: "9".repeat(17) }).success).toBe(false);
      }
    });
  });

  describe("showPtpClockConverter", () => {
    const schema = (
      tools.showPtpClockConverter as unknown as {
        inputSchema: {
          safeParse: (v: unknown) => { success: boolean; data?: unknown };
        };
      }
    ).inputSchema;

    it("accepts a read triple or an instant, all as strings", async () => {
      for (const input of [
        { seconds: "1704067237", nanoseconds: "0", offset: "37" },
        { instant: "2024-01-01T00:00:00Z", offset: "37" },
        { instant: "2024-01-01T00:00:00Z" },
      ]) {
        expect(schema.safeParse(input).success).toBe(true);
        expect(await run("showPtpClockConverter", input)).toMatchObject({
          ok: true,
          widget: "ptp-clock-converter",
        });
      }
    });

    it("needs a read triple or an instant", () => {
      expect(schema.safeParse({}).success).toBe(false);
      expect(schema.safeParse({ seconds: "1", offset: "37" }).success).toBe(
        false,
      );
    });

    it("coerces nothing and caps the numbers at 24 characters and the instant at 64", () => {
      expect(
        schema.safeParse({ seconds: 1, nanoseconds: "0", offset: "37" })
          .success,
      ).toBe(false);
      const triple = { seconds: "1", nanoseconds: "0", offset: "37" };
      for (const key of ["seconds", "nanoseconds", "offset"]) {
        expect(
          schema.safeParse({ ...triple, [key]: "9".repeat(24) }).success,
        ).toBe(true);
        expect(
          schema.safeParse({ ...triple, [key]: "9".repeat(25) }).success,
        ).toBe(false);
      }
      expect(schema.safeParse({ instant: "x".repeat(64) }).success).toBe(true);
      expect(schema.safeParse({ instant: "x".repeat(65) }).success).toBe(false);
    });
  });

  describe("showSsimDateReader", () => {
    const schema = (
      tools.showSsimDateReader as unknown as {
        inputSchema: {
          safeParse: (v: unknown) => { success: boolean; data?: unknown };
        };
      }
    ).inputSchema;

    it("accepts a value, a date or both, with a window as a year or rolling", async () => {
      for (const input of [
        { value: "01JAN26", yearWindow: 2000, locale: "fr-FR" },
        { value: "01JAN26", yearWindow: "rolling" },
        { value: "01JAN26" },
        { date: "2026-01-01", yearWindow: 2000 },
        { value: "01jan26", date: "2026-01-01" },
      ]) {
        expect(schema.safeParse(input).success).toBe(true);
        expect(await run("showSsimDateReader", input)).toMatchObject({
          ok: true,
          widget: "ssim-date-reader",
        });
      }
    });

    it("needs a value or a date", () => {
      expect(schema.safeParse({}).success).toBe(false);
      expect(schema.safeParse({ yearWindow: 2000 }).success).toBe(false);
    });

    it("refuses a window that is not a year or rolling, and a value over 16 characters", () => {
      expect(schema.safeParse({ value: "x", yearWindow: "now" }).success).toBe(
        false,
      );
      expect(schema.safeParse({ value: "x", yearWindow: 1.5 }).success).toBe(
        false,
      );
      expect(schema.safeParse({ value: "x", yearWindow: -1 }).success).toBe(
        false,
      );
      expect(schema.safeParse({ value: "a".repeat(16) }).success).toBe(true);
      expect(schema.safeParse({ value: "a".repeat(17) }).success).toBe(false);
    });

    it("caps the locale at 35 characters, as the Duration Parser Bench does", () => {
      const withLocale = (locale: string) =>
        schema.safeParse({ value: "01JAN26", locale }).success;
      expect(withLocale("en")).toBe(true);
      expect(withLocale("a".repeat(35))).toBe(true);
      expect(withLocale("a".repeat(36))).toBe(false);
      expect(withLocale("e")).toBe(false);
    });

    it("does not default the window", () => {
      expect(schema.safeParse({ value: "01JAN26" }).data).toEqual({
        value: "01JAN26",
      });
    });
  });

  describe("showReportTimeResolver", () => {
    const schema = (
      tools.showReportTimeResolver as unknown as {
        inputSchema: {
          safeParse: (v: unknown) => { success: boolean; data?: unknown };
        };
      }
    ).inputSchema;

    it("accepts either section, or both, with a window as a year or rolling", async () => {
      for (const input of [
        { group: "302350Z", reference: "2024-07-01T00:05:00Z" },
        { group: "302350Z" },
        { itemB: "2506151200", itemC: "PERM", yearWindow: 2000 },
        { itemB: "2506151200", yearWindow: "rolling" },
        { metarPreset: "month-end", notamPreset: "permanent" },
        {},
      ]) {
        expect(schema.safeParse(input).success).toBe(true);
        expect(await run("showReportTimeResolver", input)).toMatchObject({
          ok: true,
          widget: "report-time-resolver",
        });
      }
    });

    it("refuses a window that is not a year or rolling, an unknown field and values over their caps", () => {
      expect(schema.safeParse({ yearWindow: "now" }).success).toBe(false);
      expect(schema.safeParse({ yearWindow: 1.5 }).success).toBe(false);
      expect(schema.safeParse({ yearWindow: -1 }).success).toBe(false);
      expect(schema.safeParse({ now: true }).success).toBe(false);
      expect(schema.safeParse({ group: "a".repeat(16) }).success).toBe(true);
      expect(schema.safeParse({ group: "a".repeat(17) }).success).toBe(false);
      expect(schema.safeParse({ itemB: "a".repeat(17) }).success).toBe(false);
      expect(schema.safeParse({ itemC: "a".repeat(17) }).success).toBe(false);
      expect(schema.safeParse({ reference: "a".repeat(64) }).success).toBe(
        true,
      );
      expect(schema.safeParse({ reference: "a".repeat(65) }).success).toBe(
        false,
      );
    });

    it("defaults nothing: no reference, no window", () => {
      expect(schema.safeParse({ group: "302350Z" }).data).toEqual({
        group: "302350Z",
      });
    });
  });

  describe("showTerrestrialTimeStack", () => {
    const schema = (
      tools.showTerrestrialTimeStack as unknown as {
        inputSchema: {
          safeParse: (v: unknown) => { success: boolean; data?: unknown };
        };
      }
    ).inputSchema;

    it("accepts a UTC instant, a scale label or no value", async () => {
      for (const input of [
        { value: "2026-01-01T00:00:00Z" },
        { value: "2026-01-01T00:01:09.184 TT" },
        {},
      ]) {
        expect(schema.safeParse(input).success).toBe(true);
        expect(await run("showTerrestrialTimeStack", input)).toMatchObject({
          ok: true,
          widget: "terrestrial-time-stack",
        });
      }
    });

    it("refuses a value over 64 characters in the tool's own schema", () => {
      expect(schema.safeParse({ value: "a".repeat(64) }).success).toBe(true);
      expect(schema.safeParse({ value: "a".repeat(65) }).success).toBe(false);
    });
  });

  describe("showJulianDayCounter", () => {
    const schema = (
      tools.showJulianDayCounter as unknown as {
        inputSchema: {
          safeParse: (v: unknown) => { success: boolean; data?: unknown };
        };
      }
    ).inputSchema;

    it("accepts an instant, a count, a read mode, a scale or nothing", async () => {
      for (const input of [
        { value: "2026-01-01T12:00:00Z", read: "instant", scale: "TT" },
        { value: "2461042 + 0.5", read: "jd", scale: "UTC" },
        { scale: "TCG" },
        {},
      ]) {
        expect(schema.safeParse(input).success).toBe(true);
        expect(await run("showJulianDayCounter", input)).toMatchObject({
          ok: true,
          widget: "julian-day-counter",
        });
      }
    });

    it("refuses TDB, an unknown read mode and a value over 64 characters", () => {
      expect(schema.safeParse({ scale: "TDB" }).success).toBe(false);
      expect(schema.safeParse({ read: "gps" }).success).toBe(false);
      expect(schema.safeParse({ value: "1".repeat(64) }).success).toBe(true);
      expect(schema.safeParse({ value: "1".repeat(65) }).success).toBe(false);
    });
  });

  describe("showDoublePrecisionMeter", () => {
    const schema = (
      tools.showDoublePrecisionMeter as unknown as {
        inputSchema: {
          safeParse: (v: unknown) => { success: boolean; data?: unknown };
        };
      }
    ).inputSchema;

    it("accepts an instant, a scale or nothing", async () => {
      for (const input of [
        { value: "2026-06-15T13:47:12.345678912Z", scale: "TT" },
        { scale: "TCG" },
        {},
      ]) {
        expect(schema.safeParse(input).success).toBe(true);
        expect(await run("showDoublePrecisionMeter", input)).toMatchObject({
          ok: true,
          widget: "double-precision-meter",
        });
      }
    });

    it("refuses TDB and a value over 64 characters", () => {
      expect(schema.safeParse({ scale: "TDB" }).success).toBe(false);
      expect(schema.safeParse({ value: "1".repeat(64) }).success).toBe(true);
      expect(schema.safeParse({ value: "1".repeat(65) }).success).toBe(false);
    });
  });

  describe("showIdTimestampDecoder refusals", () => {
    it("accepts a real id", async () => {
      expect(
        (
          await run("showIdTimestampDecoder", {
            id: "01ARZ3NDEKTSV4RRFFQ69G5FAV",
          })
        ).ok,
      ).toBe(true);
    });

    it("refuses a blank id", async () => {
      expect((await run("showIdTimestampDecoder", { id: "" })).ok).toBe(false);
    });

    it("refuses an id over 96 characters", async () => {
      const r = await run("showIdTimestampDecoder", { id: "a".repeat(97) });
      expect(r.ok).toBe(false);
      expect(r.note).toMatch(/96/);
    });

    it("refuses a Snowflake layout that is not a whole number", async () => {
      const r = await run("showIdTimestampDecoder", { id: "1", shift: "x" });
      expect(r.ok).toBe(false);
      expect(r.note).toMatch(/shift/);
    });
  });

  it("does no I/O and no model call — execute is synchronous work only", () => {
    // The premise of "costs no extra latency and no extra quota". If a tool
    // ever needs to await something, that claim has to be re-argued.
    for (const name of Object.keys(tools) as (keyof typeof tools)[]) {
      const tool = tools[name] as { execute: (...a: unknown[]) => unknown };
      const returned = tool.execute(
        {
          zone: "UTC",
          year: 2026,
          view: { kind: "today" },
          value: "2026-01-01T00:00",
          from: "UTC",
          to: "UTC",
        },
        {},
      );
      expect(returned).not.toBeInstanceOf(Promise);
    }
  });
});

/* These pin `ai@7.0.95`'s own behaviour. See worker/tools.ts's docstring. */
describe("convertToModelMessages — why the tools carry an execute", () => {
  const assistantTurn = (state: string, extra: Record<string, unknown> = {}) =>
    [
      {
        id: "u1",
        role: "user",
        parts: [{ type: "text", text: "world clock" }],
      },
      {
        id: "a1",
        role: "assistant",
        parts: [
          { type: "text", text: "Here you go." },
          {
            type: "tool-showGlobe",
            toolCallId: "c1",
            state,
            input: { zone: "Asia/Tokyo" },
            ...extra,
          },
        ],
      },
    ] as unknown as UIMessage[];

  const shape = (messages: { role: string; content: unknown }[]) =>
    messages.map(
      (m) =>
        `${m.role}[${
          typeof m.content === "string"
            ? "text"
            : (m.content as { type: string }[]).map((c) => c.type).join(",")
        }]`,
    );

  it("leaves a DANGLING tool-call when the part never reaches a terminal state", async () => {
    // This is the failure. A `functionCall` with no `functionResponse` is
    // history Gemini rejects — and it would only ever surface one turn later.
    const converted = await convertToModelMessages(
      assistantTurn("input-available"),
    );
    expect(shape(converted)).toEqual([
      "user[text]",
      "assistant[text,tool-call]",
    ]);
  });

  it("emits a matching tool-result once the part is terminal", async () => {
    const converted = await convertToModelMessages(
      assistantTurn("output-available", {
        output: { ok: true, widget: "globe" },
      }),
    );
    expect(shape(converted)).toEqual([
      "user[text]",
      "assistant[text,tool-call]",
      "tool[tool-result]",
    ]);
  });

  it("drops an incomplete call when asked, which is what Stop mid-call leaves behind", async () => {
    // With `execute` attached the window is small, but a reader who stops the
    // stream between the call chunk and the result chunk still lands here.
    const converted = await convertToModelMessages(
      assistantTurn("input-available"),
      { ignoreIncompleteToolCalls: true },
    );
    expect(shape(converted)).toEqual(["user[text]", "assistant[text]"]);
  });
});

describe("the DST inspector's server step", () => {
  const dst = async (input: unknown) =>
    (await run("showDstInspector", input)) as unknown as {
      ok: boolean;
      transitions: { instant: string }[];
      check?: { kind: string; facts: string[] };
    };

  it("says a time inside a spring gap does not exist", async () => {
    const result = await dst({
      zone: "Europe/Helsinki",
      year: 2027,
      local: "2027-03-28T03:30:00",
    });
    expect(result.check?.kind).toBe("nonexistent");
    expect(result.check?.facts.join(" ")).toContain("does not exist");
    expect(result.check?.facts.join(" ")).toContain(
      "the clocks in Europe/Helsinki change from +02:00 to +03:00: when the clock reads 03:00 it moves to 04:00",
    );
    expect(result.transitions).toHaveLength(2);
  });

  it("says a time inside an autumn overlap happens twice, with both instants", async () => {
    const result = await dst({
      zone: "Europe/Helsinki",
      year: 2027,
      local: "2027-10-31T03:30:00",
    });
    expect(result.check?.kind).toBe("ambiguous");
    const text = result.check?.facts.join(" ") ?? "";
    expect(text).toContain("when the clock reads 04:00 it moves to 03:00");
    expect(text).toContain("2027-10-31T00:30:00Z (offset +03:00)");
    expect(text).toContain("2027-10-31T01:30:00Z (offset +02:00)");
  });

  it("says an ordinary time happens once", async () => {
    const result = await dst({
      zone: "Europe/Helsinki",
      year: 2027,
      local: "2027-06-01T12:00:00",
    });
    expect(result.check?.kind).toBe("unique");
  });

  it("says a zone with no clock change never skips a time", async () => {
    const result = await dst({
      zone: "Asia/Tokyo",
      year: 2027,
      local: "2027-03-28T03:30:00",
    });
    expect(result.transitions).toEqual([]);
    expect(result.check?.kind).toBe("unique");
  });

  it("adds no check when no wall time was asked about", async () => {
    const result = await dst({ zone: "Europe/Helsinki", year: 2027 });
    expect(result.check).toBeUndefined();
    expect(result.transitions).toHaveLength(2);
  });
});

describe("chatDocFor", () => {
  const docs = DOX_TOOL_DOCS;
  it("tells the chat to ask the DST inspector first and to pass the wall time", () => {
    const doc = chatDocFor(docs.find((d) => d.name === "showDstInspector")!);
    expect(doc.when).toContain("call this tool FIRST");
    expect(doc.when).toContain(
      "a question or a coding request that names a wall-clock time on a date in a zone",
    );
    expect(doc.args).toContain("local (");
  });

  it("leaves the page tool's own doc alone and every other tool as it is", () => {
    const shared = docs.find((d) => d.name === "showDstInspector")!;
    expect(shared.when).not.toContain("FIRST");
    expect(shared.args).not.toContain("local (");
    const globe = docs.find((d) => d.name === "showGlobe")!;
    expect(chatDocFor(globe)).toBe(globe);
  });
});
