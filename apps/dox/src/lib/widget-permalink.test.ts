import { showHolidayRuleBuilderInput } from "./dox-tools";
import { SCHEDULE_TEXT_MAX } from "./schedule-text-max";
import {
  PRESETS as SERVICE_DAY_PRESETS,
  permalinkOf as serviceDayPermalinkOf,
  presetState as serviceDayPresetState,
  readArgs as serviceDayReadArgs,
} from "./gtfs-service-day-clock";
import {
  PRESETS as TRIP_PRESETS,
  permalinkOf as tripPermalinkOf,
  presetState as tripPresetState,
  readArgs as tripReadArgs,
} from "./gtfs-trip-board";
import {
  COUNTER_PRESETS,
  DEFAULT_PRESET as COUNTER_DEFAULT,
  permalinkOf as counterPermalinkOf,
  readArgs as readCounterArgs,
} from "./julian-day-counter";
import {
  DEFAULT_PRESET as METER_DEFAULT,
  METER_PRESETS,
  permalinkOf as meterPermalinkOf,
  readArgs as readMeterArgs,
} from "./double-precision-meter";
import { formatRuleLines } from "./holiday-codec";
import {
  DEFAULT_PRESET,
  MAX_VALUE_LENGTH,
  STACK_PRESETS,
  permalinkOf as stackPermalinkOf,
} from "./terrestrial-time-stack";
import {
  METAR_PRESETS,
  NOTAM_PRESETS,
  blankNotam,
  blankState,
  notamPermalinkOf,
  notamPresetState,
  permalinkOf as reportPermalinkOf,
  presetState as reportPresetState,
  readArgs as readReportArgs,
  readNotamArgs,
} from "./report-time-resolver";
import {
  decodeWidgetPermalink,
  encodeWidgetPermalink,
  handoffHref,
  seedFromLocation,
  WIDGET_PAGE_PATHS,
  type WidgetKind,
} from "./widget-permalink";

describe("widget permalinks", () => {
  it("round-trips arguments", () => {
    const args = { zone: "Asia/Tokyo" };
    const url = encodeWidgetPermalink("globe", args);
    const decoded = decodeWidgetPermalink(url.slice(url.indexOf("?")));
    expect(decoded).toEqual({ kind: "globe", args });
  });

  it("points at the widget's own page, never at /dox", () => {
    for (const kind of Object.keys(WIDGET_PAGE_PATHS) as WidgetKind[]) {
      const url = encodeWidgetPermalink(kind, {});
      expect(url.startsWith("/")).toBe(true);
      expect(url).not.toContain("/dox");
    }
  });

  it("puts the permalink under the site base", () => {
    expect(encodeWidgetPermalink("dst", {}).startsWith("/gmt/tools/")).toBe(
      true,
    );
    expect(encodeWidgetPermalink("dst", {})).toContain("?w=dst&");
    expect(handoffHref(null)).toBeNull();
  });

  it("targets /tools and /check pages that actually exist", () => {
    /* The same rule as a citation: a link Dox produces must resolve. These are
       not in `route-manifest.ts` — that generator only covers `/reference` — so
       the check is against the real content files, globbed at build time the
       same way `guide-sources.ts` reads the guides. */
    const files = import.meta.glob("../content/docs/{tools,check}/*.mdx", {
      eager: true,
      query: "?raw",
      import: "default",
    });
    const pages = new Set(
      Object.keys(files).map((f) =>
        f.replace("../content/docs", "").replace(/\.mdx$/, "/"),
      ),
    );

    for (const kind of Object.keys(WIDGET_PAGE_PATHS) as WidgetKind[]) {
      // One entry (the Canada checker) is written through `withBase`; compare its route.
      const path = WIDGET_PAGE_PATHS[kind].replace(/^\/gmt(?=\/)/, "");
      expect(/^\/(tools|check)\//.test(path), path).toBe(true);
      expect(pages.has(path), `no content file for ${path}`).toBe(true);
    }
  });

  it("carries the Canada checker's pinned zone through a link and keeps only a short string", () => {
    const url = encodeWidgetPermalink("canadaclock", {
      zone: "America/Winnipeg",
    });
    expect(
      url.startsWith("/gmt/check/canada-2026-clock-change/?w=canadaclock&"),
    ).toBe(true);
    const search = url.slice(url.indexOf("?"));
    expect(seedFromLocation("canadaclock", search)).toEqual({
      zone: "America/Winnipeg",
    });
    const long = encodeWidgetPermalink("canadaclock", { zone: "A".repeat(65) });
    expect(
      seedFromLocation("canadaclock", long.slice(long.indexOf("?"))),
    ).toEqual({});
  });

  it("carries the Morocco checker's pinned zone through a link and keeps only a short string", () => {
    const url = encodeWidgetPermalink("moroccoclock", {
      zone: "Africa/El_Aaiun",
    });
    expect(
      url.startsWith("/gmt/check/morocco-2026-clock-change/?w=moroccoclock&"),
    ).toBe(true);
    const search = url.slice(url.indexOf("?"));
    expect(seedFromLocation("moroccoclock", search)).toEqual({
      zone: "Africa/El_Aaiun",
    });
    const long = encodeWidgetPermalink("moroccoclock", {
      zone: "A".repeat(65),
    });
    expect(
      seedFromLocation("moroccoclock", long.slice(long.indexOf("?"))),
    ).toEqual({});
  });

  it("carries the Sunshine Protection Act's view and place through a link", () => {
    const seed = (view: unknown) =>
      seedFromLocation(
        "sunshineact",
        encodeWidgetPermalink("sunshineact", { view }).replace(/^[^?]*/, ""),
      );
    expect(
      encodeWidgetPermalink("sunshineact", { view: { kind: "today" } }),
    ).toContain("/check/us-sunshine-protection-act/?w=sunshineact&");
    expect(seed({ kind: "today", zone: "America/Phoenix" })).toEqual({
      view: { kind: "today", zone: "America/Phoenix" },
    });
    expect(seed({ kind: "proposals", state: "DE" })).toEqual({
      view: { kind: "proposals", state: "DE" },
    });
    expect(seed({ kind: "proposals" })).toEqual({
      view: { kind: "proposals" },
    });
  });

  it("opens the Sunshine Protection Act on Today, unpinned, for a malformed view", () => {
    const seed = (view: unknown) =>
      seedFromLocation(
        "sunshineact",
        encodeWidgetPermalink("sunshineact", { view }).replace(/^[^?]*/, ""),
      );
    expect(seed("proposals")).toEqual({});
    expect(seed({ kind: "elsewhere", zone: "UTC" })).toEqual({});
    expect(seed({ kind: "today", zone: "A".repeat(65) })).toEqual({
      view: { kind: "today" },
    });
  });

  it("needs no anchor, because the widget is the whole page", () => {
    // The reference-page targets these replaced each needed a heading anchor to
    // land anywhere useful.
    for (const kind of Object.keys(WIDGET_PAGE_PATHS) as WidgetKind[]) {
      expect(encodeWidgetPermalink(kind, {})).not.toContain("#");
    }
  });

  it("namespaces its params so two widgets on one page cannot collide", () => {
    // Every reference page imports all three widget components, so the
    // discriminant is what makes the link unambiguous.
    const url = encodeWidgetPermalink("dst", { zone: "America/New_York" });
    expect(url).toContain("w=dst");
    expect(url).toContain("wa=");
  });

  it("ignores the scrubber's legacy unnamespaced params", () => {
    expect(
      decodeWidgetPermalink("?tz=Asia/Tokyo&t=2026-01-01T00:00:00Z"),
    ).toBeNull();
  });

  it("treats a mangled or truncated link as absent, not as an error", () => {
    expect(decodeWidgetPermalink("?w=globe&wa=%7Bnot-json")).toBeNull();
    expect(decodeWidgetPermalink("?w=globe")).toBeNull();
    expect(decodeWidgetPermalink("")).toBeNull();
  });

  it("keeps an empty weekend or offsets list and drops any other empty string", () => {
    const url = encodeWidgetPermalink("holidays", {
      weekend: "",
      offsets: "",
      zone: "",
      rules: "",
    });
    expect(seedFromLocation("holidays", url.slice(url.indexOf("?")))).toEqual({
      weekend: "",
      offsets: "",
    });
  });

  it("brings a blank id back blank, and still drops other tools' empty strings", () => {
    const url = encodeWidgetPermalink("iddecode", { id: "", epochMs: "" });
    expect(seedFromLocation("iddecode", url.slice(url.indexOf("?")))).toEqual({
      id: "",
    });
    const other = encodeWidgetPermalink("globe", { zone: "" });
    expect(seedFromLocation("globe", other.slice(other.indexOf("?")))).toEqual(
      {},
    );
  });

  it("keeps a 96-character id and value, and drops 97", () => {
    for (const [kind, key] of [
      ["iddecode", "id"],
      ["colbridge", "value"],
    ] as const) {
      const at = encodeWidgetPermalink(kind, { [key]: "a".repeat(96) });
      expect(seedFromLocation(kind, at.slice(at.indexOf("?")))).toEqual({
        [key]: "a".repeat(96),
      });
      const over = encodeWidgetPermalink(kind, { [key]: "a".repeat(97) });
      expect(seedFromLocation(kind, over.slice(over.indexOf("?")))).toEqual({});
    }
  });

  it("hands a number on as text, whatever its size, so no tool opens on a default", () => {
    for (const [kind, args] of [
      ["announced-month-start", { year: 1448, month: 9 }],
      ["crescent-month-starts", { year: 2569, month: 9 }],
      ["crescent-threshold-map", { month: 9 }],
      ["javanese-month-starts", { announced: 18 }],
      ["sunset-day-switch", { sunset: 1800 }],
      ["twin-birthdays-finder", { year: 2569, weekend: 7, locale: 1 }],
    ] as const) {
      const url = encodeWidgetPermalink(kind, args);
      expect(seedFromLocation(kind, url.slice(url.indexOf("?")))).toEqual(
        Object.fromEntries(
          Object.entries(args).map(([key, value]) => [key, String(value)]),
        ),
      );
    }
  });

  it("keeps the numbers and switches a page reads as such", () => {
    for (const [kind, args] of [
      ["weton-wheel", { weekday: 1, pasaran: 5, afterSunset: true }],
      ["galungan-across-the-years", { wuku: 11, dayOfWeek: 3 }],
      ["maya-twin-wheels", { day: 0 }],
    ] as const) {
      const url = encodeWidgetPermalink(kind, args);
      expect(seedFromLocation(kind, url.slice(url.indexOf("?")))).toEqual(args);
    }
  });

  it("rejects an unknown widget kind", () => {
    expect(decodeWidgetPermalink('?w=evil&wa={"a":1}')).toBeNull();
  });

  it("keeps every key of every permalink written into a guide, scenario, mistake or tool page", () => {
    /* `seedFromLocation` drops empty strings and any value that is not text, a number or a
       known switch, so every `?w=<kind>&wa=<...>` link under content/docs (outside the
       generated reference pages) is checked here. */
    const files = import.meta.glob("../content/docs/**/*.mdx", {
      eager: true,
      query: "?raw",
      import: "default",
    }) as Record<string, string>;

    const linkPattern = /\?w=([a-z]+)&wa=([^)"'\s]+)/g;
    let checked = 0;
    for (const [path, source] of Object.entries(files)) {
      if (path.includes("/content/docs/reference/")) continue;
      for (const [, kind, encoded] of source.matchAll(linkPattern)) {
        const search = `?w=${kind}&wa=${encoded}`;
        const decoded = decodeWidgetPermalink(search);
        expect(decoded, `${path}: ${search}`).not.toBeNull();
        const args = decoded!.args as Record<string, unknown>;
        const seeded = seedFromLocation(decoded!.kind, search);
        for (const key of Object.keys(args)) {
          expect(seeded, `${path}: ${search} lost "${key}"`).toHaveProperty(
            key,
          );
        }
        checked++;
      }
    }
    // The walk itself must be real: fail loudly if nothing was found rather
    // than passing on an empty glob.
    expect(checked).toBeGreaterThan(0);
  });

  it("round-trips a multi-line stored-time audit past the 64-character cap", () => {
    const values = Array.from(
      { length: 6 },
      (_, i) => `2016-12-0${i + 1}T09:00:00+02:00[Europe/Istanbul]`,
    ).join("\n");
    const url = encodeWidgetPermalink("storedaudit", { values, line: "5" });
    const seeded = seedFromLocation("storedaudit", url.slice(url.indexOf("?")));
    expect(seeded).toEqual({ values, line: "5" });
  });

  it("round-trips multi-line TAI64N log values, a line and an instant", () => {
    const values = Array.from(
      { length: 4 },
      (_, i) => `@4000000065920${i}a500000000 message ${i}`,
    ).join("\n");
    expect(values.length).toBeGreaterThan(64);
    const state = { values, line: "3", instant: "2024-01-01T00:00:00Z" };
    const url = encodeWidgetPermalink("tai64n", state);
    expect(url).toContain("/tools/tai64n-log-reader/");
    expect(seedFromLocation("tai64n", url.slice(url.indexOf("?")))).toEqual(
      state,
    );
  });

  it("round-trips a FIX stamp and the instant to write", () => {
    const state = {
      stamp: "20161231-23:59:60.500",
      write: "2016-12-31T23:59:60.5Z",
    };
    const url = encodeWidgetPermalink("fixstamp", state);
    expect(url).toContain("/tools/fix-timestamp-reader/");
    expect(seedFromLocation("fixstamp", url.slice(url.indexOf("?")))).toEqual(
      state,
    );
  });

  it("round-trips a FHIR value and a preset, each a string", () => {
    for (const state of [
      { value: "2024-06-15T10:30:00Z[Europe/Berlin]" },
      { preset: "feb-30" },
    ]) {
      const url = encodeWidgetPermalink("fhir", state);
      expect(url).toContain("/tools/fhir-date-checker/");
      expect(seedFromLocation("fhir", url.slice(url.indexOf("?")))).toEqual(
        state,
      );
    }
  });

  it("round-trips an SSIM read with a blank window and a cleared value", () => {
    for (const state of [
      { value: "01JAN26", window: "", locale: "fr-FR", date: "" },
      { value: "", window: "rolling", locale: "en", date: "2026-01-01" },
      { value: "01JAN26", window: "2000", locale: "en", date: "" },
    ]) {
      const url = encodeWidgetPermalink("ssim", state);
      expect(url).toContain("/tools/ssim-date-reader/");
      expect(seedFromLocation("ssim", url.slice(url.indexOf("?")))).toEqual(
        state,
      );
    }
  });

  it("round-trips every Report Time Resolver preset, and a custom state with a blank reference and window", () => {
    const via = (args: Record<string, unknown>) => {
      const url = encodeWidgetPermalink("reporttime", args);
      expect(url).toContain("/tools/report-time-resolver/");
      return seedFromLocation("reporttime", url.slice(url.indexOf("?")));
    };
    for (const p of METAR_PRESETS) {
      const state = reportPresetState(p);
      expect(readReportArgs(via(reportPermalinkOf(state)) as never)).toEqual(
        state,
      );
    }
    for (const p of NOTAM_PRESETS) {
      const state = notamPresetState(p);
      expect(readNotamArgs(via(notamPermalinkOf(state)) as never)).toEqual(
        state,
      );
    }
    const metar = { ...blankState(), group: "302350Z", reference: "" };
    const notam = { ...blankNotam(), itemB: "2506151200", itemC: "2506160000" };
    const seed = via({
      ...reportPermalinkOf(metar),
      ...notamPermalinkOf(notam),
    });
    expect(seed).toEqual({
      group: "302350Z",
      ref: "",
      b: "2506151200",
      c: "2506160000",
      window: "",
    });
    expect(readReportArgs(seed as never)).toEqual(metar);
    expect(readNotamArgs(seed as never)).toEqual(notam);
    const shifted = {
      ...blankState(),
      group: "302350Z",
      reference: "x",
      shift: -45,
    };
    expect(readReportArgs(via(reportPermalinkOf(shifted)) as never)).toEqual(
      shifted,
    );
  });

  it("round-trips a SWIFT read: a preset name, a typed value and a cleared box", () => {
    for (const state of [
      { preset: "nineteen", writePreset: "round-trip" },
      { value: "350615", date: "2024-06-15" },
      { value: "", date: "" },
      { preset: "twenty", date: "" },
    ]) {
      const url = encodeWidgetPermalink("swiftdate", state);
      expect(url).toContain("/tools/swift-value-date-reader/");
      expect(
        seedFromLocation("swiftdate", url.slice(url.indexOf("?"))),
      ).toEqual(state);
    }
  });

  it("opens a GTFS Time Reader link on the state it names, even a cleared one", () => {
    for (const state of [
      { value: "25:10:00", seconds: "", dayOverflow: "" },
      { value: "", seconds: "90000", dayOverflow: "" },
      { value: "", seconds: "", dayOverflow: "" },
    ]) {
      const url = encodeWidgetPermalink("gtfstime", state);
      expect(url).toContain("/tools/gtfs-time-reader/");
      expect(seedFromLocation("gtfstime", url.slice(url.indexOf("?")))).toEqual(
        state,
      );
    }
  });

  it("opens each GTFS Service Day Clock preset's link on that preset, and keeps typed and cleared boxes", () => {
    for (const preset of SERVICE_DAY_PRESETS) {
      const args = serviceDayPermalinkOf(serviceDayPresetState(preset));
      expect(args).toEqual({ preset: preset.id });
      const url = encodeWidgetPermalink("gtfsday", args);
      expect(url).toContain("/tools/gtfs-service-day-clock/");
      expect(seedFromLocation("gtfsday", url.slice(url.indexOf("?")))).toEqual({
        preset: preset.id,
      });
    }
    for (const state of [
      { date: "20240331", time: "03:00:00", zone: "Europe/Berlin" },
      { date: "", time: "", zone: "" },
    ]) {
      const args = serviceDayPermalinkOf(state);
      expect(Object.keys(args)).toEqual(["serviceDate", "time", "timeZone"]);
      const url = encodeWidgetPermalink("gtfsday", args);
      const seed = seedFromLocation("gtfsday", url.slice(url.indexOf("?")));
      expect(seed).toEqual(args);
      expect(serviceDayReadArgs(seed)).toEqual(state);
    }
  });

  it("opens a GTFS Service Day Clock link with an unknown preset on the default", () => {
    const url = encodeWidgetPermalink("gtfsday", { preset: "far-future" });
    const seed = seedFromLocation("gtfsday", url.slice(url.indexOf("?")));
    expect(serviceDayReadArgs(seed)).toEqual(serviceDayPresetState());
  });

  it("opens each GTFS Trip Board preset's link on that preset, and keeps typed and cleared boxes", () => {
    for (const preset of TRIP_PRESETS) {
      const args = tripPermalinkOf(tripPresetState(preset));
      expect(args).toEqual({ preset: preset.id });
      const url = encodeWidgetPermalink("gtfstrip", args);
      expect(url).toContain("/tools/gtfs-trip-board/");
      expect(seedFromLocation("gtfstrip", url.slice(url.indexOf("?")))).toEqual(
        { preset: preset.id },
      );
    }
    for (const state of [
      { rows: "a\nb", date: "20240331", zone: "Europe/Berlin" },
      { rows: "", date: "", zone: "" },
    ]) {
      const args = tripPermalinkOf(state);
      expect(Object.keys(args)).toEqual(["stopTimes", "date", "zone"]);
      const url = encodeWidgetPermalink("gtfstrip", args);
      const seed = seedFromLocation("gtfstrip", url.slice(url.indexOf("?")));
      expect(seed).toEqual(args);
      expect(tripReadArgs(seed)).toEqual(state);
    }
  });

  it("keeps a GTFS Trip Board paste of 2,000 characters and drops one of 2,001", () => {
    const seedOf = (stopTimes: string) => {
      const url = encodeWidgetPermalink("gtfstrip", { stopTimes });
      return seedFromLocation("gtfstrip", url.slice(url.indexOf("?")));
    };
    expect(seedOf("x".repeat(2000))).toEqual({ stopTimes: "x".repeat(2000) });
    expect(seedOf("x".repeat(2001))).not.toHaveProperty("stopTimes");
  });

  it("keeps an Operating Schedule Checker paste of 8,000 characters and drops one of 8,001", () => {
    const seedOf = (schedule: string) => {
      const url = encodeWidgetPermalink("schedule", { schedule });
      expect(url).toContain("/tools/operating-schedule-checker/");
      return seedFromLocation("schedule", url.slice(url.indexOf("?")));
    };
    expect(seedOf("x".repeat(SCHEDULE_TEXT_MAX))).toEqual({
      schedule: "x".repeat(SCHEDULE_TEXT_MAX),
    });
    expect(seedOf("x".repeat(SCHEDULE_TEXT_MAX + 1))).not.toHaveProperty(
      "schedule",
    );
    expect(SCHEDULE_TEXT_MAX).toBe(8000);
  });

  it("opens a PTP Clock Converter link on the state it names, even a cleared one", () => {
    for (const state of [
      { preset: "stale-36", writePreset: "leap-second" },
      { seconds: "1704067237", nanoseconds: "0", offset: "35", instant: "" },
      { seconds: "", nanoseconds: "", offset: "", instant: "" },
    ]) {
      const url = encodeWidgetPermalink("ptpclock", state);
      expect(url).toContain("/tools/ptp-clock-converter/");
      expect(seedFromLocation("ptpclock", url.slice(url.indexOf("?")))).toEqual(
        state,
      );
    }
  });

  it("opens each Terrestrial Time Stack preset's link on that preset", () => {
    for (const preset of STACK_PRESETS) {
      if (preset === DEFAULT_PRESET) continue;
      const args = stackPermalinkOf(preset.state);
      const url = encodeWidgetPermalink("ttstack", args);
      expect(url).toContain("/tools/terrestrial-time-stack/");
      expect(seedFromLocation("ttstack", url.slice(url.indexOf("?")))).toEqual(
        preset.state,
      );
    }
  });

  it("keeps a Terrestrial Time Stack value at its 64-character cap", () => {
    const value = "2026-01-01T00:01:10.261661917 TCG";
    expect(value.length).toBeLessThanOrEqual(MAX_VALUE_LENGTH);
    const url = encodeWidgetPermalink("ttstack", { value });
    expect(seedFromLocation("ttstack", url.slice(url.indexOf("?")))).toEqual({
      value,
    });
  });

  it("opens each Julian Day Counter preset's link on that preset", () => {
    for (const preset of COUNTER_PRESETS) {
      if (preset === COUNTER_DEFAULT) continue;
      const args = counterPermalinkOf(preset.state);
      const url = encodeWidgetPermalink("jdcount", args);
      expect(url).toContain("/tools/julian-day-counter/");
      expect(
        readCounterArgs(
          seedFromLocation("jdcount", url.slice(url.indexOf("?"))),
        ),
      ).toEqual(preset.state);
    }
  });

  it("opens each Double Precision Meter preset's link on that preset", () => {
    for (const preset of METER_PRESETS) {
      if (preset === METER_DEFAULT) continue;
      const url = encodeWidgetPermalink(
        "dpmeter",
        meterPermalinkOf(preset.state),
      );
      expect(url).toContain("/tools/double-precision-meter/");
      expect(
        readMeterArgs(seedFromLocation("dpmeter", url.slice(url.indexOf("?")))),
      ).toEqual(preset.state);
    }
  });

  it("registers the three holiday tools at their own pages", () => {
    expect(WIDGET_PAGE_PATHS.holidays).toBe("/tools/holiday-rule-builder/");
    expect(WIDGET_PAGE_PATHS.observance).toBe("/tools/observance-comparator/");
    expect(WIDGET_PAGE_PATHS.feasts).toBe("/tools/moving-feasts/");
  });

  it("keeps a 30-date calendar in `holidays` and a 12-line `rules` past the 64-character cap", () => {
    const holidays = Array.from(
      { length: 30 },
      (_, i) =>
        `2026-${String(1 + (i % 12)).padStart(2, "0")}-${String(1 + i).padStart(2, "0")}`,
    ).join(",");
    expect(holidays.length).toBeGreaterThan(64);
    const rules = Array.from(
      { length: 12 },
      (_, i) => `Day ${i + 1};f;01-${String(i + 1).padStart(2, "0")}`,
    ).join("\n");
    expect(rules.length).toBeGreaterThan(64);
    for (const kind of ["freetime", "cutoffstack", "holidays"] as const) {
      const url = encodeWidgetPermalink(kind, { holidays });
      const seeded = seedFromLocation(kind, url.slice(url.indexOf("?")));
      expect(seeded, kind).toEqual({ holidays });
    }
    const url = encodeWidgetPermalink("holidays", { rules });
    expect(seedFromLocation("holidays", url.slice(url.indexOf("?")))).toEqual({
      rules,
    });
  });

  it("keeps the longest rule list the chat schema accepts", () => {
    // Every character a separator, so each is escaped to two.
    const longest = Array.from({ length: 12 }, () => ({
      kind: "dates" as const,
      name: ";".repeat(64),
      dates: Array.from({ length: 60 }, () => ",".repeat(64)),
    }));
    expect(
      showHolidayRuleBuilderInput.safeParse({ rules: longest }).success,
    ).toBe(true);
    const rules = formatRuleLines(longest);
    expect(rules.length).toBe(94_451);
    const url = encodeWidgetPermalink("holidays", { rules });
    expect(seedFromLocation("holidays", url.slice(url.indexOf("?")))).toEqual({
      rules,
    });
  });

  it("still drops a `holidays` value over its own cap", () => {
    const holidays = "2026-01-01,".repeat(100);
    expect(holidays.length).toBeGreaterThan(1000);
    const url = encodeWidgetPermalink("freetime", { holidays });
    expect(seedFromLocation("freetime", url.slice(url.indexOf("?")))).toEqual(
      {},
    );
  });
});

describe("a link that names a leap month", () => {
  const kinds = ["almanac-year-grid", "skipped-and-repeated-days"] as const;
  const query = (kind: string, month: string): string =>
    `?${new URLSearchParams({ w: kind, wa: JSON.stringify({ month }) }).toString()}`;

  it.each(kinds)(
    "reads an unmarked %s link by the codes it was made with",
    (kind) => {
      expect(seedFromLocation(kind, query(kind, "M06L"))).toEqual({
        month: "M05L",
      });
      expect(seedFromLocation(kind, query(kind, "M01L"))).toEqual({
        month: "M00L",
      });
      expect(seedFromLocation(kind, query(kind, "M06"))).toEqual({
        month: "M06",
      });
    },
  );

  it.each(kinds)("reads a %s link made now as it stands", (kind) => {
    for (const month of ["M00L", "M05L", "M06"]) {
      const url = encodeWidgetPermalink(kind, { month });
      expect(seedFromLocation(kind, url.slice(url.indexOf("?")))).toEqual({
        month,
      });
    }
  });

  it("leaves the month codes of another tool alone", () => {
    expect(
      seedFromLocation("lent-window", query("lent-window", "M03L")),
    ).toEqual({ month: "M03L" });
  });
});
