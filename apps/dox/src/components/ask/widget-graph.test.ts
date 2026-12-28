/**
 * The chat's first download must not carry the widgets.
 *
 * `widget-registry.ts` once imported each widget's template statically from
 * the same module as its mount. Those modules import the Temporal polyfill and
 * each widget's logic at the top, so every mount and the polyfill sat in the
 * `/dox` chunk and every `load()` loaded nothing new — while the registry's own
 * comment said the opposite. Nothing tested it.
 *
 * This walks the *static value* imports from the chat's island entry. Type-only
 * imports are erased at build time and dynamic `import()` is the lazy path, so
 * neither is followed. No build step: it fails on the commit that regresses.
 */
import { readFileSync, statSync } from "node:fs";
import path from "node:path";

const SRC = path.resolve(import.meta.dirname, "../..");
const ENTRY = path.join(SRC, "components/ask/DoxPage.tsx");

function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split("\n")
    .filter((line) => {
      const trimmed = line.trimStart();
      return !trimmed.startsWith("//") && !trimmed.startsWith("*");
    })
    .join("\n");
}

/** Specifiers of static imports and re-exports that survive to runtime. */
export function valueImportsOf(source: string): string[] {
  const code = stripComments(source);
  const specifiers: string[] = [];
  const statement =
    /^\s*(import|export)\s+(type\s+)?([\s\S]*?)\s*from\s+["']([^"']+)["']/gm;
  for (const match of code.matchAll(statement)) {
    if (match[2]) continue; // `import type` / `export type`
    specifiers.push(match[4]);
  }
  // Side-effect imports: `import "x";`
  for (const match of code.matchAll(/^\s*import\s+["']([^"']+)["']/gm)) {
    specifiers.push(match[1]);
  }
  return specifiers;
}

function resolveLocal(fromFile: string, specifier: string): string | null {
  let base: string;
  if (specifier.startsWith("~/")) base = path.join(SRC, specifier.slice(2));
  else if (specifier.startsWith(".")) {
    base = path.resolve(path.dirname(fromFile), specifier);
  } else return null;
  for (const candidate of [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    path.join(base, "index.ts"),
  ]) {
    try {
      if (statSync(candidate).isFile()) return candidate;
    } catch {
      // keep trying
    }
  }
  return null;
}

function staticGraph(entry: string) {
  const files = new Set<string>();
  const bare = new Set<string>();
  const queue = [entry];
  while (queue.length > 0) {
    const file = queue.pop() as string;
    if (files.has(file)) continue;
    files.add(file);
    if (!/\.(ts|tsx)$/.test(file)) continue;
    for (const specifier of valueImportsOf(readFileSync(file, "utf8"))) {
      const resolved = resolveLocal(file, specifier);
      if (resolved) queue.push(resolved);
      else if (!specifier.startsWith("~/") && !specifier.startsWith(".")) {
        bare.add(specifier);
      }
    }
  }
  return { files, bare };
}

describe("valueImportsOf", () => {
  it("keeps value imports and drops type-only ones", () => {
    expect(
      valueImportsOf(
        [
          'import type { A } from "./a";',
          'import { b, type B } from "./b";',
          'export type { C } from "./c";',
          'import "./d.css";',
          "import {",
          "  e,",
          '} from "./e";',
          'const f = () => import("./f");',
        ].join("\n"),
      ).sort(),
    ).toEqual(["./b", "./d.css", "./e"]);
  });
});

describe("the chat island's static import graph", () => {
  const { files, bare } = staticGraph(ENTRY);
  const relative = [...files].map((file) => path.relative(SRC, file));

  it("reaches the registry, so the walk is real", () => {
    expect(relative).toContain("components/ask/widget-registry.ts");
  });

  it("reaches no widget mount module", () => {
    // `widget-mount.ts` is the contract itself — types, `onceDestroy`, the load
    // error — and carries no widget.
    expect(
      relative.filter(
        (file) => file.endsWith("-mount.ts") && file !== "lib/widget-mount.ts",
      ),
    ).toEqual([]);
  });

  it("reaches no widget logic or library loader", () => {
    const heavy = [
      // The library loader's file name, joined so it is not read as a style class.
      ["lib/gmt", "modules.ts"].join("-"),
      "lib/dwell-ledger.ts",
      "lib/ledger-widgets.ts",
      "lib/ledger-lib.ts",
      "lib/demurrage-clock.ts",
      "lib/bl-date-stamp.ts",
      "lib/epcis-event-reader.ts",
      "lib/journey-split.ts",
      "lib/free-time-ledger.ts",
      "lib/billing-deadlines.ts",
      "lib/dst-inspector.ts",
      "lib/interval-visualizer.ts",
      "lib/globe.ts",
      "lib/playground-client.ts",
      "lib/transport-widgets.ts",
      "lib/transport-lib.ts",
      "lib/delivery-scheduler.ts",
      "lib/connection-checker.ts",
      "lib/timetable-reader.ts",
      "lib/crossing-clock.ts",
      "lib/cutoff-widgets.ts",
      "lib/cutoff-lib.ts",
      "lib/cutoff-stack.ts",
      "lib/cutoff-ruler.ts",
      "lib/cutoff-countdown.ts",
      "lib/punctuality-widgets.ts",
      "lib/punctuality-lib.ts",
      "lib/punctuality-board.ts",
      "lib/eta-drift.ts",
      "lib/departure-board.ts",
      "lib/ccsds-widgets.ts",
      "lib/ccsds-lib.ts",
      "lib/edi-widgets.ts",
      "lib/edi-lib.ts",
      "lib/dtm-decoder.ts",
      "lib/fhir-lib.ts",
      "lib/fhir-date-checker.ts",
      "lib/hl7-lib.ts",
      "lib/hl7-timestamp-reader.ts",
      "lib/x12-time-reader.ts",
      "lib/gnss-widgets.ts",
      "lib/gnss-lib.ts",
      "lib/timescale-widgets.ts",
      "lib/timescale-lib.ts",
      "lib/gnss-week-decoder.ts",
      "lib/satellite-clock-converter.ts",
      "lib/gnss-rollover-checker.ts",
      "lib/leap-second-timeline.ts",
      "lib/terrestrial-time-stack.ts",
      "lib/julian-day-counter.ts",
      "lib/day-count-widgets.ts",
      "lib/double-precision-meter.ts",
      "widgets/families/timescale/drift-lanes.ts",
      "widgets/families/timescale/scale-stack.ts",
      "lib/elapsed-vs-clock.ts",
      "lib/stored-time-audit.ts",
      "lib/stored-time-lib.ts",
      "lib/tai64n-log-reader.ts",
      "lib/finance-lib.ts",
      "lib/fix-picture.ts",
      "lib/fix-timestamp-reader.ts",
      "lib/ccsds-picture.ts",
      "lib/ccsds-time-code-decoder.ts",
      "lib/code-b-day-ruler.ts",
      "lib/aviation-lib.ts",
      "lib/ssim-date-reader.ts",
      "lib/report-time-resolver.ts",
      "lib/swift-value-date-reader.ts",
      "lib/swift-value-date-reader-mount.ts",
      "lib/gtfs-time-reader.ts",
      "lib/gtfs-time-reader-mount.ts",
      "lib/gtfs-service-day-clock.ts",
      "lib/gtfs-service-day-clock-mount.ts",
      "lib/gtfs-trip-board.ts",
      "lib/gtfs-trip-board-mount.ts",
      "lib/rail-lib.ts",
      "lib/ptp-clock-converter.ts",
      "lib/ptp-clock-converter-mount.ts",
      "lib/ptp-clock-presets.ts",
      "lib/schedule-checker.ts",
      "lib/schedule-checker-mount.ts",
      "lib/schedule-probe.ts",
      "lib/opening-hours-board.ts",
      "lib/opening-hours-board-mount.ts",
      "lib/opening-hours-board-seed.ts",
      "lib/opening-hours-board-template.ts",
      "lib/opening-hours-board-view.ts",
      "lib/opening-hours-editor.ts",
      "lib/opening-hours-editor-mount.ts",
      "lib/ledger-gate.ts",
      "lib/hours-lib.ts",
      "lib/iot-lib.ts",
      "lib/tai64n-presets.ts",
      "lib/tai64n-lib.ts",
      "lib/holiday-widgets.ts",
      "lib/holiday-lib.ts",
      "lib/feasts-lib.ts",
      "lib/holiday-rule-builder.ts",
      "lib/observance-comparator.ts",
      "lib/moving-feasts-read.ts",
      "lib/moving-feasts-state.ts",
      "lib/moving-feasts-view.ts",
      "lib/moving-feasts-words.ts",
      "lib/canada-clock-change.ts",
      "lib/canada-clock-change-mount.ts",
      "lib/canada-map.ts",
      "lib/clock-change-clocks.ts",
      "lib/clock-change-common.ts",
      "lib/clock-change-help.ts",
      "lib/clock-change-mount.ts",
      "lib/clock-change-probe.ts",
      "lib/clock-change-stored.ts",
      "lib/clock-change-stored-lines.ts",
      "lib/zone-map.ts",
      "lib/zone-map-labels.ts",
      "lib/canada-saved-example.ts",
      "lib/morocco-clock-change.ts",
      "lib/morocco-clock-change-mount.ts",
      "lib/morocco-map.ts",
      "lib/morocco-saved-example.ts",
      "lib/sunshine-protection-act-mount.ts",
      "lib/feature-map.ts",
      "lib/us-projection.ts",
      "data/sunshine-protection-act-guidance.ts",
      "lib/data-credits.ts",
      "lib/duration-parser-bench.ts",
      "lib/duration-bench-lib.ts",
      "lib/id-timestamp-decoder.ts",
      "lib/identifier-lib.ts",
      "lib/column-timestamp-bridge.ts",
      "lib/column-bridge-lib.ts",
      "lib/cron-in-a-zone.ts",
      "lib/cron-lib.ts",
      "lib/month-day-lib.ts",
      "lib/leap-day-birthday.ts",
      "lib/calendar-lib.ts",
      "lib/native-temporal.ts",
      "lib/year-input.ts",
      "lib/lunar-new-year-finder.ts",
      "data/lunar-new-year-finder-presets.ts",
      "lib/lunar-new-year-finder-mount.ts",
      "lib/widest-date.ts",
      "lib/calendar-converter.ts",
      "data/calendar-converter-presets.ts",
      "lib/calendar-converter-tables.ts",
      "lib/calendar-converter-mount.ts",
      "lib/lunar-birthday.ts",
      "data/lunar-birthday-presets.ts",
      "lib/lunar-birthday-tables.ts",
      "lib/lunar-birthday-mount.ts",
      "lib/lunar-birthday-model.ts",
      "lib/lunar-birthday-paths.ts",
      "lib/lunar-lib.ts",
      "lib/lunar-reader.ts",
      "lib/lunar-scan.ts",
      "lib/calendrical-lib.ts",
      "lib/calendrical-converter.ts",
      "lib/calendrical-converter-strip.ts",
      "lib/calendrical-converter-pages.ts",
      "lib/calendrical-converter-mount.ts",
      "lib/calendrical-text.ts",
      "lib/calendrical-bench.ts",
      "lib/calendrical-bench-lanes.ts",
      "lib/calendrical-bench-pages.ts",
      "lib/calendrical-bench-mount.ts",
      "lib/calendar-lag-ruler.ts",
      "lib/calendar-lag-scan.ts",
      "lib/calendar-lag-ruler-view.ts",
      "lib/calendar-lag-ruler-mount.ts",
      "lib/fixed-feast-finder.ts",
      "lib/fixed-feast-scan.ts",
      "lib/fixed-feast-finder-view.ts",
      "lib/fixed-feast-finder-mount.ts",
      "lib/nineteen-day-year.ts",
      "lib/nineteen-day-year-view.ts",
      "lib/nineteen-day-year-mount.ts",
      "lib/twin-birthdays-finder.ts",
      "lib/twin-birthdays-finder-read.ts",
      "lib/twin-birthdays-finder-view.ts",
      "lib/twin-birthdays-finder-mount.ts",
      "lib/sunset-day-switch.ts",
      "lib/sunset-day-switch-read.ts",
      "lib/sunset-day-switch-view.ts",
      "lib/sunset-day-switch-mount.ts",
      "lib/calendrical-calls.ts",
      "lib/bahai-lib.ts",
      "lib/lunar-calendars-compared.ts",
      "lib/lunar-calendars-compared-scan.ts",
      "lib/lunar-calendars-compared-strip.ts",
      "lib/lunar-calendars-compared-lead.ts",
      "lib/lunar-calendars-compared-view.ts",
      "lib/lunar-calendars-compared-mount.ts",
      "lib/lunar-anniversary-dates.ts",
      "lib/lunar-anniversary-dates-months.ts",
      "lib/lunar-anniversary-dates-table.ts",
      "lib/lunar-anniversary-dates-view.ts",
      "lib/lunar-anniversary-dates-mount.ts",
      "lib/lunar-wall-calendar.ts",
      "lib/lunar-wall-calendar-view.ts",
      "lib/lunar-wall-calendar-mount.ts",
      "lib/new-year-inside-tagu.ts",
      "lib/new-year-inside-tagu-read.ts",
      "lib/new-year-inside-tagu-view.ts",
      "lib/new-year-inside-tagu-mount.ts",
      "lib/almanac-year-grid.ts",
      "lib/almanac-year-grid-state.ts",
      "lib/almanac-year-grid-view.ts",
      "lib/almanac-year-grid-mount.ts",
      "lib/crescent-tool-mount.ts",
      "lib/crescent-month-starts.ts",
      "lib/crescent-month-starts-state.ts",
      "lib/crescent-month-starts-view.ts",
      "lib/crescent-month-starts-plates.ts",
      "lib/crescent-month-starts-mount.ts",
      "lib/announced-month-start.ts",
      "lib/crescent-announced-start.ts",
      "lib/announced-month-start-state.ts",
      "lib/announced-month-start-view.ts",
      "lib/announced-month-start-plates.ts",
      "lib/announced-month-start-mount.ts",
      "lib/crescent-map-trace.ts",
      "lib/crescent-threshold-map.ts",
      "lib/crescent-threshold-map-note.ts",
      "lib/crescent-threshold-map-state.ts",
      "lib/crescent-threshold-map-view.ts",
      "lib/crescent-threshold-map-mount.ts",
      "lib/ramadan-across-years.ts",
      "lib/ramadan-across-years-state.ts",
      "lib/ramadan-across-years-view.ts",
      "lib/ramadan-across-years-mount.ts",
      "lib/losar-and-tsagaan-sar.ts",
      "lib/losar-and-tsagaan-sar-state.ts",
      "lib/losar-and-tsagaan-sar-view.ts",
      "lib/losar-and-tsagaan-sar-template.ts",
      "lib/losar-and-tsagaan-sar-mount.ts",
      "lib/watat-year-map.ts",
      "lib/watat-year-map-state.ts",
      "lib/watat-year-map-view.ts",
      "lib/watat-year-map-mount.ts",
      "lib/printed-days.ts",
      "lib/printed-month-controls.ts",
      "lib/printed-month-state.ts",
      "lib/skipped-and-repeated-days.ts",
      "lib/skipped-and-repeated-days-state.ts",
      "lib/skipped-and-repeated-days-view.ts",
      "lib/skipped-and-repeated-days-mount.ts",
      "lib/same-lunar-day.ts",
      "lib/same-lunar-day-state.ts",
      "lib/same-lunar-day-lanes.ts",
      "lib/same-lunar-day-view.ts",
      "lib/same-lunar-day-mount.ts",
      "lib/waxing-and-waning-dates.ts",
      "lib/waxing-and-waning-dates-state.ts",
      "lib/waxing-and-waning-dates-view.ts",
      "lib/waxing-and-waning-dates-mount.ts",
      "lib/holy-day-across-three-calendars.ts",
      "lib/holy-day-across-three-calendars-state.ts",
      "lib/holy-day-across-three-calendars-view.ts",
      "lib/holy-day-across-three-calendars-mount.ts",
      "lib/four-moon-days-planner.ts",
      "lib/four-moon-days-planner-state.ts",
      "lib/four-moon-days-planner-view.ts",
      "lib/four-moon-days-planner-mount.ts",
      "lib/buddhist-year-check.ts",
      "lib/buddhist-year-check-state.ts",
      "lib/buddhist-year-check-view.ts",
      "lib/buddhist-year-check-mount.ts",
      "lib/lent-window.ts",
      "lib/lent-window-state.ts",
      "lib/lent-window-view.ts",
      "lib/lent-window-mount.ts",
      "lib/maya-lib.ts",
      "lib/maya-calls.ts",
      "lib/maya-correlation-split.ts",
      "lib/maya-correlation-split-view.ts",
      "lib/maya-correlation-split-mount.ts",
      "lib/calendar-round-finder.ts",
      "lib/calendar-round-finder-sweep.ts",
      "lib/calendar-round-finder-state.ts",
      "lib/calendar-round-finder-view.ts",
      "lib/calendar-round-finder-mount.ts",
      "lib/long-count-odometer.ts",
      "lib/long-count-odometer-view.ts",
      "lib/long-count-odometer-mount.ts",
      "lib/maya-twin-wheels.ts",
      "lib/maya-twin-wheels-view.ts",
      "lib/maya-twin-wheels-template.ts",
      "lib/maya-twin-wheels-mount.ts",
      "lib/winter-2033-split.ts",
      "lib/winter-2033-split-view.ts",
      "lib/winter-2033-split-mount.ts",
      "lib/rokuyo-day-finder.ts",
      "lib/rokuyo-day-finder-view.ts",
      "lib/rokuyo-day-finder-mount.ts",
      "lib/rokuyo-calendar.ts",
      "lib/rokuyo-calendar-view.ts",
      "lib/rokuyo-calendar-mount.ts",
      "lib/japanese-lib.ts",
      "lib/japanese-reader.ts",
      "lib/bangla-lib.ts",
      "lib/bangla-reader.ts",
      "lib/hindu-lunisolar-lib.ts",
      "lib/one-day-three-month-names.ts",
      "lib/one-day-three-month-names-view.ts",
      "lib/one-day-three-month-names-template.ts",
      "lib/one-day-three-month-names-mount.ts",
      "lib/bikram-sambat-lib.ts",
      "lib/bikram-sambat-date-check.ts",
      "lib/bikram-sambat-date-check-evidence.ts",
      "lib/bikram-sambat-date-check-chart.ts",
      "lib/bikram-sambat-date-check-view.ts",
      "lib/bikram-sambat-date-check-template.ts",
      "lib/bikram-sambat-date-check-mount.ts",
      "lib/solar-starts-lib.ts",
      "lib/when-each-solar-month-begins.ts",
      "lib/when-each-solar-month-begins-view.ts",
      "lib/when-each-solar-month-begins-template.ts",
      "lib/when-each-solar-month-begins-mount.ts",
      "lib/india-and-nepal-day-by-day-lib.ts",
      "lib/india-and-nepal-day-by-day.ts",
      "lib/india-and-nepal-day-by-day-view.ts",
      "lib/india-and-nepal-day-by-day-overview.ts",
      "lib/india-and-nepal-day-by-day-template.ts",
      "lib/india-and-nepal-day-by-day-mount.ts",
      "lib/lunar-day-rail.ts",
      "lib/one-festival-three-dates.ts",
      "lib/one-festival-three-dates-chart.ts",
      "lib/one-festival-three-dates-view.ts",
      "lib/one-festival-three-dates-template.ts",
      "lib/one-festival-three-dates-mount.ts",
      "lib/days-before-new-year.ts",
      "lib/days-before-new-year-lanes.ts",
      "lib/days-before-new-year-view.ts",
      "lib/days-before-new-year-template.ts",
      "lib/days-before-new-year-mount.ts",
      "lib/birthday-by-sunrise.ts",
      "lib/birthday-by-sunrise-figure.ts",
      "lib/birthday-by-sunrise-view.ts",
      "lib/birthday-by-sunrise-template.ts",
      "lib/birthday-by-sunrise-mount.ts",
      "lib/bangla-rule-split.ts",
      "lib/bangla-rule-split-view.ts",
      "lib/bangla-rule-split-template.ts",
      "lib/bangla-rule-split-mount.ts",
      "lib/printed-date-check.ts",
      "lib/printed-date-check-view.ts",
      "lib/printed-date-check-template.ts",
      "lib/printed-date-check-mount.ts",
      "lib/anniversary-dates.ts",
      "lib/anniversary-dates-view.ts",
      "lib/anniversary-dates-template.ts",
      "lib/anniversary-dates-mount.ts",
      "lib/printed-bangla-date-check.ts",
      "lib/printed-bangla-date-check-view.ts",
      "lib/printed-bangla-date-check-mount.ts",
      "lib/nanakshahi-lib.ts",
      "lib/nanakshahi-reader.ts",
      "lib/printed-nanakshahi-date-check.ts",
      "lib/printed-nanakshahi-date-check-mount.ts",
      "lib/nanakshahi-dates-across-years.ts",
      "lib/nanakshahi-dates-across-years-view.ts",
      "lib/nanakshahi-dates-across-years-mount.ts",
      "lib/where-29-february-goes-lib.ts",
      "lib/where-29-february-goes.ts",
      "lib/where-29-february-goes-view.ts",
      "lib/where-29-february-goes-mount.ts",
      "lib/bangla-anniversary-dates.ts",
      "lib/bangla-anniversary-dates-lanes.ts",
      "lib/bangla-anniversary-dates-view.ts",
      "lib/bangla-anniversary-dates-mount.ts",
      "lib/pawukon-lib.ts",
      "lib/pawukon-reader.ts",
      "lib/javanese-lib.ts",
      "lib/javanese-reader.ts",
      "lib/pawukon-cycle-map.ts",
      "lib/pawukon-cycle-map-view.ts",
      "lib/pawukon-cycle-map-template.ts",
      "lib/pawukon-cycle-map-mount.ts",
      "lib/galungan-across-the-years.ts",
      "lib/galungan-across-the-years-view.ts",
      "lib/galungan-across-the-years-template.ts",
      "lib/galungan-across-the-years-mount.ts",
      "lib/ten-weeks-side-by-side.ts",
      "lib/ten-weeks-side-by-side-view.ts",
      "lib/ten-weeks-side-by-side-template.ts",
      "lib/ten-weeks-side-by-side-mount.ts",
      "lib/balinese-birthday.ts",
      "lib/balinese-birthday-view.ts",
      "lib/balinese-birthday-template.ts",
      "lib/balinese-birthday-mount.ts",
      "lib/javanese-month-starts.ts",
      "lib/javanese-month-starts-read.ts",
      "lib/javanese-month-starts-state.ts",
      "lib/javanese-month-starts-text.ts",
      "lib/javanese-month-starts-view.ts",
      "lib/javanese-month-starts-template.ts",
      "lib/javanese-month-starts-mount.ts",
      "lib/eight-year-windu.ts",
      "lib/eight-year-windu-view.ts",
      "lib/eight-year-windu-template.ts",
      "lib/eight-year-windu-mount.ts",
      "lib/next-returns.ts",
      "lib/weton-wheel.ts",
      "lib/weton-wheel-view.ts",
      "lib/weton-wheel-template.ts",
      "lib/weton-wheel-mount.ts",
      "lib/one-day-two-kurup.ts",
      "lib/one-day-two-kurup-view.ts",
      "lib/one-day-two-kurup-template.ts",
      "lib/one-day-two-kurup-mount.ts",
      "lib/iso-month.ts",
      "lib/year-rows.ts",
      "lib/expiry-calculator.ts",
      "lib/expiry-lib.ts",
      "lib/database-timestamp-reader.ts",
      "lib/database-lib.ts",
    ];
    expect(relative.filter((file) => heavy.includes(file))).toEqual([]);
  });

  it("reaches no globe engine module", () => {
    /* `lib/globe.ts` alone is no longer the whole globe: since #289 the engine,
       both renderers, the land mesh and the shaders live under `lib/globe/`, and
       the WebGPU renderer is the heaviest thing the site can pull. The chat
       island loads all of it lazily through the widget registry, so none of it
       may appear in the island's static graph. */
    expect(relative.filter((file) => file.startsWith("lib/globe/"))).toEqual(
      [],
    );
  });

  it("never imports the polyfill or gmt's root barrel, which re-exports it", () => {
    expect(
      [...bare].filter(
        (s) =>
          s === "@js-temporal/polyfill" ||
          s === "temporal-polyfill" ||
          s.startsWith("temporal-polyfill/") ||
          s === "@northguild/gmt",
      ),
    ).toEqual([]);
  });
});

/* The /why-gmt page's script for the calendar of the day. The library and each calendar's module
   load by dynamic import, once the figure is in view, so none is part of the page's first load. */
describe("the calendar of the day's static import graph", () => {
  const { files, bare } = staticGraph(
    path.join(SRC, "lib/calendar-of-the-day-mount.ts"),
  );

  it("reaches the calendar list, so the walk is real", () => {
    expect([...files].map((file) => path.relative(SRC, file))).toContain(
      "data/calendar-coverage.ts",
    );
  });

  it("reaches no polyfill, library module or calendrical module", () => {
    expect(
      [...bare].filter(
        (s) => s.includes("temporal-polyfill") || s.startsWith("@northguild/"),
      ),
    ).toEqual([]);
  });
});

describe("the holiday rule builder's static import graph", () => {
  const { files, bare } = staticGraph(
    path.join(SRC, "lib/holiday-rule-builder-mount.ts"),
  );

  it("loads no calendar until a rule needs one", () => {
    expect(
      [...files].map((file) => path.relative(SRC, file)),
      "the walk is real",
    ).toContain("lib/holiday-computed.ts");
    expect(
      [...bare].filter((specifier) =>
        specifier.startsWith("@northguild/gmt/calendrical"),
      ),
    ).toEqual([]);
  });
});
