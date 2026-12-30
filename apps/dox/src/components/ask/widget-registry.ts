/**
 * DOX-C3b (#139) — the fixed, typed map from a tool name to a mountable widget.
 *
 * ## No dynamic code, anywhere on this path
 *
 * The DoD line is "no `eval` or dynamic code execution exists anywhere in the
 * registry or its dispatch path — verified by reading the implementation".
 * Concretely, in this file:
 *
 *   - `WIDGET_REGISTRY` is an object literal with literal keys. Lookup is a
 *     guarded property read (`Object.hasOwn`), never a constructed key.
 *   - Each `load` is a literal `import("…")` with a static specifier — which is
 *     also what keeps d3-geo, world-atlas and the Temporal polyfill out of the
 *     chat chunk until a widget is actually mounted.
 *   - Nothing here reaches `playground-client.ts`, the one module in `src/` that
 *     contains a `new Function` (its `evaluateArg`, reachable only from
 *     `PlaygroundForm.astro`). Keep it that way.
 *
 * The spec also sketched a generic `showPlayground({ fn, args })`. It is
 * deliberately **not** here: it is the only entry with any reason to approach
 * `evaluateArg`, and it would turn the line above from a fact into an argument —
 * for the least reader value of the five, since a citation already links to the
 * playground page itself.
 *
 * ## Three layers of validation, because a schema is not enough
 *
 *   1. **Shape** — the widget's own zod schema, re-run here even though the
 *      Worker ran it. The client is what renders; it validates what it renders.
 *   2. **Semantics** — `validate()`. `"Mars/Olympus_Mons"` clears the zone regex
 *      by design (see `dox-tools.ts`) and fails here, against
 *      `@northguild/gmt`'s own `isValidTimeZone`. There is a pleasing symmetry
 *      in the docs site refusing a hallucinated zone by calling the library it
 *      documents.
 *   3. **Runtime** — `MountedWidget` wraps the mount in try/catch.
 *
 * Template and mount arrive together, from the one `import()`. The template
 * functions live in the same modules as their mounts, and those modules import
 * the Temporal polyfill and each widget's logic at the top — importing a
 * template statically put every mount and the polyfill in the chat's first
 * download, and made every `import()` here load nothing new. The rail shows a
 * loading state for the moment the chunk takes instead.
 */
/* Type-only: erased at build time, so none of these modules — nor the Temporal
   polyfill and gmt modules behind them — enter the chat chunk. The one runtime
   path to a mount module is each entry's `load()`. `widget-graph.test.ts`
   fails if a value import creeps back in. */
import type { ConverterArgs } from "~/lib/converter-bench-mount";
import { formOf } from "~/lib/database-timestamp-forms";
import type { GlobeArgs } from "~/lib/globe-mount";
import type { SafeHtml } from "~/widgets/builders";
import type { BillingDeadlinesArgs } from "~/lib/billing-deadlines-mount";
import type { BlDateStampArgs } from "~/lib/bl-date-stamp-mount";
import type { ConnectionCheckerArgs } from "~/lib/connection-checker-mount";
import type { DeliverySchedulerArgs } from "~/lib/delivery-scheduler-mount";
import type { DemurrageClockArgs } from "~/lib/demurrage-clock-mount";
import type { DstArgs } from "~/lib/dst-inspector-mount";
import type { DwellLedgerArgs } from "~/lib/dwell-ledger-mount";
import type { EpcisEventReaderArgs } from "~/lib/epcis-event-reader-mount";
import type { FreeTimeLedgerArgs } from "~/lib/free-time-ledger-mount";
import type { IntervalArgs } from "~/lib/interval-visualizer-mount";
import type { JourneySplitArgs } from "~/lib/journey-split-mount";
import type { CrossingClockArgs } from "~/lib/crossing-clock-mount";
import type { TimetableReaderArgs } from "~/lib/timetable-reader-mount";
import type { CutoffStackArgs } from "~/lib/cutoff-stack-mount";
import type { CutoffRulerArgs } from "~/lib/cutoff-ruler-mount";
import type { CutoffCountdownArgs } from "~/lib/cutoff-countdown-mount";
import type { PunctualityBoardArgs } from "~/lib/punctuality-board-mount";
import type { EtaDriftArgs } from "~/lib/eta-drift-mount";
import type { DepartureBoardArgs } from "~/lib/departure-board-mount";
import type { DtmDecoderArgs } from "~/lib/dtm-decoder-mount";
import type { Hl7Args } from "~/lib/hl7-timestamp-reader-mount";
import type { X12TimeReaderArgs } from "~/lib/x12-time-reader-mount";
import type { ZonePlannerArgs } from "~/lib/zone-planner-mount";
import type { GnssWeekDecoderArgs } from "~/lib/gnss-week-decoder-mount";
import type { SatelliteClockConverterArgs } from "~/lib/satellite-clock-converter-mount";
import type { GnssRolloverCheckerArgs } from "~/lib/gnss-rollover-checker-mount";
import type { LeapSecondTimelineArgs } from "~/lib/leap-second-timeline-mount";
import type { TerrestrialTimeStackArgs } from "~/lib/terrestrial-time-stack-mount";
import type { JulianDayCounterArgs } from "~/lib/julian-day-counter-mount";
import type { DoublePrecisionMeterArgs } from "~/lib/double-precision-meter-mount";
import type { CcsdsTimeCodeDecoderArgs } from "~/lib/ccsds-time-code-decoder-mount";
import type { DayRulerArgs } from "~/lib/code-b-day-ruler-mount";
import type { ElapsedVsClockArgs } from "~/lib/elapsed-vs-clock-mount";
import type { IdTimestampDecoderArgs } from "~/lib/id-timestamp-decoder-mount";
import type { ColumnTimestampBridgeArgs } from "~/lib/column-timestamp-bridge-mount";
import type { CronInAZoneArgs } from "~/lib/cron-in-a-zone-mount";
import type { DatabaseTimestampReaderArgs } from "~/lib/database-timestamp-reader-mount";
import type { ExpiryArgs } from "~/lib/expiry-calculator-mount";
import type { LeapDayArgs } from "~/lib/leap-day-birthday-mount";
import type { LunarNewYearArgs } from "~/lib/lunar-new-year-finder-mount";
import type { CalendarConverterArgs } from "~/lib/calendar-converter-mount";
import type { CalendarLagRulerArgs } from "~/lib/calendar-lag-ruler";
import type { NineteenDayYearArgs } from "~/lib/nineteen-day-year";
import type { TwinBirthdaysFinderArgs } from "~/lib/twin-birthdays-finder";
import type { SunsetDaySwitchArgs } from "~/lib/sunset-day-switch";
import type { FixedFeastFinderArgs } from "~/lib/fixed-feast-finder";
import type { LunarCalendarsComparedArgs } from "~/lib/lunar-calendars-compared";
import type { LunarAnniversaryDatesArgs } from "~/lib/lunar-anniversary-dates";
import type { LunarWallCalendarArgs } from "~/lib/lunar-wall-calendar";
import type { NewYearInsideTaguArgs } from "~/lib/new-year-inside-tagu";
import type { WatatYearMapArgs } from "~/lib/watat-year-map-state";
import type { LentWindowArgs } from "~/lib/lent-window-state";
import type { HolyDayArgs } from "~/lib/holy-day-across-three-calendars-state";
import type { MoonDayArgs } from "~/lib/four-moon-days-planner-state";
import type { BuddhistYearArgs } from "~/lib/buddhist-year-check-state";
import type { SkippedAndRepeatedDaysArgs } from "~/lib/skipped-and-repeated-days-state";
import type { BanglaRuleSplitArgs } from "~/lib/bangla-rule-split";
import type { DaysArgs } from "~/lib/days-before-new-year";
import type { BirthdayArgs } from "~/lib/birthday-by-sunrise";
import type { FestivalArgs } from "~/lib/one-festival-three-dates";
import type { OneDayArgs } from "~/lib/one-day-three-month-names";
import type { BikramSambatDateCheckArgs } from "~/lib/bikram-sambat-date-check";
import type { SolarStartsArgs } from "~/lib/when-each-solar-month-begins";
import type { IndiaNepalArgs } from "~/lib/india-and-nepal-day-by-day";
import type { CycleMapArgs } from "~/lib/pawukon-cycle-map";
import type { PawukonDayArgs } from "~/lib/galungan-across-the-years";
import type { TenWeeksArgs } from "~/lib/ten-weeks-side-by-side";
import type { BalineseBirthdayArgs } from "~/lib/balinese-birthday";
import type { JavaneseMonthStartsArgs } from "~/lib/javanese-month-starts-state";
import type { EightYearWinduArgs } from "~/lib/eight-year-windu";
import type { WetonWheelArgs } from "~/lib/weton-wheel";
import type { TwoKurupArgs } from "~/lib/one-day-two-kurup";
import type { PrintedBanglaDateCheckArgs } from "~/lib/printed-bangla-date-check";
import type { PrintedNanakshahiDateCheckArgs } from "~/lib/printed-nanakshahi-date-check";
import type { NanakshahiDatesAcrossYearsArgs } from "~/lib/nanakshahi-dates-across-years-mount";
import type { Where29FebruaryGoesArgs } from "~/lib/where-29-february-goes-mount";
import type { BanglaAnniversaryDatesArgs } from "~/lib/bangla-anniversary-dates";
import type { WaxingAndWaningDatesArgs } from "~/lib/waxing-and-waning-dates-state";
import type { MayaCorrelationSplitArgs } from "~/lib/maya-correlation-split";
import type { CalendarRoundFinderArgs } from "~/lib/calendar-round-finder";
import type { LongCountOdometerArgs } from "~/lib/long-count-odometer";
import type { MayaTwinWheelsArgs } from "~/lib/maya-twin-wheels";
import type { Winter2033SplitArgs } from "~/lib/winter-2033-split";
import type { RokuyoDayFinderArgs } from "~/lib/rokuyo-day-finder";
import type { RokuyoCalendarArgs } from "~/lib/rokuyo-calendar";
import type { SameLunarDayArgs } from "~/lib/same-lunar-day-state";
import type { LosarArgs } from "~/lib/losar-and-tsagaan-sar-state";
import type { AlmanacYearGridArgs } from "~/lib/almanac-year-grid-state";
import type { CrescentMonthStartsArgs } from "~/lib/crescent-month-starts-state";
import type { AnnouncedMonthStartArgs } from "~/lib/announced-month-start-state";
import type { RamadanAcrossYearsArgs } from "~/lib/ramadan-across-years-state";
import type { CrescentThresholdMapArgs } from "~/lib/crescent-threshold-map-state";
import type { CalendricalBenchArgs } from "~/lib/calendrical-bench-mount";
import type { CalendricalConverterArgs } from "~/lib/calendrical-converter-mount";
import type { LunarBirthdayArgs } from "~/lib/lunar-birthday-mount";
import type { StoredTimeAuditArgs } from "~/lib/stored-time-audit-mount";
import type { Tai64nLogReaderArgs } from "~/lib/tai64n-log-reader-mount";
import type { FixTimestampReaderArgs } from "~/lib/fix-timestamp-reader-mount";
import type { FhirArgs } from "~/lib/fhir-date-checker-mount";
import type { SsimDateReaderArgs } from "~/lib/ssim-date-reader-mount";
import type { ReportTimeResolverArgs } from "~/lib/report-time-resolver-mount";
import type { SwiftValueDateReaderArgs } from "~/lib/swift-value-date-reader-mount";
import type { GtfsTimeReaderArgs } from "~/lib/gtfs-time-reader-mount";
import type { GtfsServiceDayClockArgs } from "~/lib/gtfs-service-day-clock-mount";
import type { GtfsTripBoardArgs } from "~/lib/gtfs-trip-board-mount";
import type { PtpClockArgs } from "~/lib/ptp-clock-converter-mount";
import type { ScheduleCheckerArgs } from "~/lib/schedule-checker";
import type { BoardArgs } from "~/lib/opening-hours-board-mount";
import type { HolidayRuleBuilderArgs } from "~/lib/holiday-rule-builder-mount";
import type { ObservanceComparatorArgs } from "~/lib/observance-comparator-mount";
import type { MovingFeastsArgs } from "~/lib/moving-feasts-mount";
import type { CanadaClockChangeArgs } from "~/lib/canada-clock-change-mount";
import type { DurationParserBenchArgs } from "~/lib/duration-parser-bench-mount";
import type { MoroccoClockChangeArgs } from "~/lib/morocco-clock-change-mount";
import type { SunshineActArgs } from "~/lib/sunshine-protection-act-mount";
import {
  showBillingDeadlinesInput,
  showBlDateStampInput,
  showCanadaClockChangeInput,
  showMoroccoClockChangeInput,
  showConnectionCheckerInput,
  showConverterBenchInput,
  showCrossingClockInput,
  showCutoffCountdownInput,
  showCutoffRulerInput,
  showCutoffStackInput,
  showDeliverySchedulerInput,
  showDemurrageClockInput,
  showDepartureBoardInput,
  showDstInspectorInput,
  showDtmDecoderInput,
  showHl7TimestampReaderInput,
  showEpcisEventReaderInput,
  showElapsedVsClockInput,
  showGnssRolloverCheckerInput,
  showGnssWeekDecoderInput,
  showLeapSecondTimelineInput,
  showSatelliteClockConverterInput,
  showStoredTimeAuditInput,
  showHolidayRuleBuilderInput,
  showObservanceComparatorInput,
  showMovingFeastsInput,
  showDurationParserBenchInput,
  showIdTimestampDecoderInput,
  showColumnTimestampBridgeInput,
  showCronInAZoneInput,
  showLeapDayBirthdayInput,
  showExpiryCalculatorInput,
  showDatabaseTimestampReaderInput,
  showTai64nLogReaderInput,
  showFixTimestampReaderInput,
  showSsimDateReaderInput,
  showReportTimeResolverInput,
  showJulianDayCounterInput,
  showDoublePrecisionMeterInput,
  showCcsdsTimeCodeDecoderInput,
  showCodeBDayRulerInput,
  showFhirDateCheckerInput,
  showSwiftValueDateReaderInput,
  showGtfsTimeReaderInput,
  showGtfsServiceDayClockInput,
  showGtfsTripBoardInput,
  showPtpClockConverterInput,
  showScheduleCheckerInput,
  showOpeningHoursBoardInput,
  showLunarBirthdayInput,
  showSkippedAndRepeatedDaysInput,
  showSameLunarDayInput,
  showLosarAndTsagaanSarInput,
  showAlmanacYearGridInput,
  showCrescentMonthStartsInput,
  showAnnouncedMonthStartInput,
  showCrescentThresholdMapInput,
  showCalendarLagRulerInput,
  showWatatYearMapInput,
  showWaxingAndWaningDatesInput,
  showLentWindowInput,
  showBanglaAnniversaryDatesInput,
  showHolyDayAcrossThreeCalendarsInput,
  showFourMoonDaysPlannerInput,
  showBuddhistYearCheckInput,
  showBanglaRuleSplitInput,
  showOneFestivalThreeDatesInput,
  showDaysBeforeNewYearInput,
  showBirthdayBySunriseInput,
  // ui-standards-ok: an import list of one input schema per tool, the same names each registry lists
  showOneDayThreeMonthNamesInput,
  showBikramSambatDateCheckInput,
  showWhenEachSolarMonthBeginsInput,
  showIndiaAndNepalDayByDayInput,
  showPrintedBanglaDateCheckInput,
  showPrintedNanakshahiDateCheckInput,
  showNanakshahiDatesAcrossYearsInput,
  showWhere29FebruaryGoesInput,
  showFixedFeastFinderInput,
  showLunarAnniversaryDatesInput,
  showLunarWallCalendarInput,
  showNewYearInsideTaguInput,
  showCalendricalBenchInput,
  showCalendricalConverterInput,
  showLunarCalendarsComparedInput,
  showRamadanAcrossYearsInput,
  showLunarNewYearFinderInput,
  showCalendarConverterInput,
  showUsSunshineProtectionActInput,
  showTerrestrialTimeStackInput,
  showDwellLedgerInput,
  showEtaDriftInput,
  showFreeTimeLedgerInput,
  showGlobeInput,
  showIntervalVisualizerInput,
  showJourneySplitInput,
  showPunctualityBoardInput,
  showTimetableReaderInput,
  showX12TimeReaderInput,
  showZonePlannerInput,
  showNineteenDayYearInput,
  showTwinBirthdaysFinderInput,
  showSunsetDaySwitchInput,
  showMayaCorrelationSplitInput,
  showCalendarRoundFinderInput,
  showLongCountOdometerInput,
  showMayaTwinWheelsInput,
  showWinter2033SplitInput,
  showRokuyoDayFinderInput,
  showRokuyoCalendarInput,
  // ui-standards-ok: an import list of one input schema per tool, the same names dox-tools lists
  showPawukonCycleMapInput,
  showGalunganAcrossTheYearsInput,
  showTenWeeksSideBySideInput,
  showBalineseBirthdayInput,
  showJavaneseMonthStartsInput,
  showEightYearWinduInput,
  showWetonWheelInput,
  showOneDayTwoKurupInput,
} from "~/lib/dox-tools";
import type { MountFn } from "~/lib/widget-mount";
import type { WidgetKind } from "~/lib/widget-permalink";

/**
 * A registry entry with its argument type erased.
 *
 * The registry is heterogeneous — each widget has its own `Args` — so it cannot
 * be a `Record` of a single generic type without either lying (`never`, which
 * does not typecheck) or spreading `any` through every consumer. Instead the
 * erasure happens exactly once, in `defineWidget`, and is sound by construction:
 * an entry's `parse`, `mount` and `validate` are checked against the *same*
 * `Args` inside that call, and nothing else ever constructs the args they
 * receive.
 */
export interface AnyWidgetEntry {
  title: string;
  kind: WidgetKind;
  parse: (
    input: unknown,
  ) => { ok: true; args: unknown } | { ok: false; reason: string };
  load: () => Promise<LoadedWidget<never>>;
  validate?: (args: unknown) => Promise<string | null>;
}

/** What one `load()` brings back: the markup and the code that wires it. */
export interface LoadedWidget<Args> {
  /**
   * Markup for the mount to wire. Pure — no DOM access.
   *
   * Takes the args so a seeded widget paints seeded on its first frame rather
   * than rendering defaults and correcting itself a moment later. `idPrefix`
   * namespaces any `id` the markup needs, so a widget in the rail cannot
   * collide with the same widget on the page behind it.
   */
  renderTemplate: (idPrefix: string, args: Args) => SafeHtml;
  mount: MountFn<Args>;
}

export interface WidgetEntry<Args> {
  /** Shown on the Artifact frame. */
  title: string;
  kind: WidgetKind;
  /** Parses unknown input into `Args`, or reports why it cannot. */
  parse: (
    input: unknown,
  ) => { ok: true; args: Args } | { ok: false; reason: string };
  /** Lazy, with a literal specifier. The only runtime path to the widget. */
  load: () => Promise<LoadedWidget<Args>>;
  /** Semantic check the schema cannot make. `null` means fine. */
  validate?: (args: Args) => Promise<string | null>;
}

/**
 * The one place the argument type is erased. Everything above the line is
 * type-checked against a concrete `Args`; everything below treats args as
 * opaque and only ever hands them back to the same entry.
 */
function defineWidget<Args>(entry: WidgetEntry<Args>): AnyWidgetEntry {
  return entry as unknown as AnyWidgetEntry;
}

/** The `parse` of an entry whose arguments are one schema: its data, or the one refusal. */
function parseWith<Args>(schema: {
  safeParse(input: unknown): { success: true; data: Args } | { success: false };
}): WidgetEntry<Args>["parse"] {
  return (input) => {
    const result = schema.safeParse(input);
    return result.success
      ? { ok: true, args: result.data }
      : {
          ok: false,
          reason: "The widget was asked for with arguments that don't fit.",
        };
  };
}

async function checkZones(zones: readonly string[]): Promise<string | null> {
  const { isValidTimeZone } = await import("@northguild/gmt/zoned/validate");
  const unknown = zones.filter((zone) => !isValidTimeZone(zone));
  if (unknown.length === 0) return null;
  return unknown.length === 1
    ? `${unknown[0]} isn't a time zone this browser knows about.`
    : `These aren't time zones this browser knows about: ${unknown.join(", ")}.`;
}

const globeEntry = defineWidget<GlobeArgs>({
  title: "Zoned Earth",
  kind: "globe",
  parse: parseWith(showGlobeInput),
  // The globe seeds after mount instead: `focusZone` animates there, which
  // reads better than snapping to the zone on the first frame.
  load: () =>
    import("~/lib/globe-mount").then((m) => ({
      renderTemplate: (idPrefix) => m.renderGlobeTemplate({ idPrefix }),
      mount: m.mountGlobe,
    })),
  validate: ({ zone }) => (zone ? checkZones([zone]) : Promise.resolve(null)),
});

/**
 * A literal object with literal keys. Do not make this dynamic.
 *
 * The four Tier 2 widgets, the Dwell Ledger (TRAN-8), the Free Time Ledger
 * (INT-12) and the Billing Deadlines widget (INT-58) are registered.
 * `ENABLED_TOOL_NAMES` remains the declaration of what the model is offered,
 * and a test asserts the two sets are equal — so a tool cannot be offered
 * without a widget to mount. Until then those tool names are known to `dox-tools.ts` but
 * unregistered here — and `ENABLED_TOOL_NAMES` keeps them from being offered to
 * the model at all, so Dox can never promise a widget this build cannot show.
 */
const converterEntry = defineWidget<ConverterArgs>({
  title: "Converter + format bench",
  kind: "converter",
  parse: parseWith(showConverterBenchInput),
  load: () =>
    import("~/lib/converter-bench-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderConverterTemplate(idPrefix, args),
      mount: m.mountConverterBench,
    })),
  /* `ConverterArgs` are all optional — the template falls back to its own
     defaults — so only the zones actually supplied are checked. */
  validate: ({ from, to }) =>
    checkZones([from, to].filter((zone): zone is string => !!zone)),
});

const intervalEntry = defineWidget<IntervalArgs>({
  title: "Interval algebra visualizer",
  kind: "interval",
  parse: parseWith(showIntervalVisualizerInput),
  // Seeds after mount rather than in the template: `applyPreset()` runs at the
  // end of setup and would overwrite anything painted here.
  load: () =>
    import("~/lib/interval-visualizer-mount").then((m) => ({
      renderTemplate: (idPrefix) => m.renderIntervalTemplate(idPrefix),
      mount: m.mountIntervalVisualizer,
    })),
  /* No zones to check. The widget pre-validates each interval with the
     library's own `isValidZonedRange` and renders the invalid case visibly
     differently from the empty one — see the component docstring — so a
     nonsense date reaches an explanatory state rather than an error box. */
});

const dstEntry = defineWidget<DstArgs>({
  title: "DST transition inspector",
  kind: "dst",
  parse: parseWith(showDstInspectorInput),
  /* Seeded in the template rather than after mount: every argument here is a
     control value, and `setupWidget` reads those controls on its first render.
     Writing them afterwards would be a second source of truth for one state. */
  load: () =>
    import("~/lib/dst-inspector-mount").then((m) => ({
      renderTemplate: (idPrefix, args) => m.renderDstTemplate(idPrefix, args),
      mount: m.mountDstInspector,
    })),
  validate: ({ zone }) => (zone ? checkZones([zone]) : Promise.resolve(null)),
});

const dwellEntry = defineWidget<DwellLedgerArgs>({
  title: "Dwell ledger",
  kind: "dwell",
  parse: parseWith(showDwellLedgerInput),
  /* Seeded in the template, like the DST inspector: every argument is a control
     value. The mount then reads a zoneless wall time in `zone`. */
  load: () =>
    import("~/lib/dwell-ledger-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderDwellLedgerTemplate(idPrefix, args),
      mount: m.mountDwellLedger,
    })),
  validate: ({ zone, compareZone }) =>
    checkZones([zone, compareZone].filter((z): z is string => !!z)),
});

const freeTimeEntry = defineWidget<FreeTimeLedgerArgs>({
  title: "Free time ledger",
  kind: "freetime",
  parse: parseWith(showFreeTimeLedgerInput),
  /* Seeded in the template, like the Dwell Ledger: every argument is a control
     value. The mount then reads a zoneless wall time in `zone`. */
  load: () =>
    import("~/lib/free-time-ledger-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderFreeTimeLedgerTemplate(idPrefix, args),
      mount: m.mountFreeTimeLedger,
    })),
  validate: ({ zone }) => (zone ? checkZones([zone]) : Promise.resolve(null)),
});

const billingEntry = defineWidget<BillingDeadlinesArgs>({
  title: "Billing deadlines",
  kind: "billing",
  parse: parseWith(showBillingDeadlinesInput),
  /* Seeded in the template, like the Free Time Ledger: every argument is a
     control value. No zones to check, so no `validate`. */
  load: () =>
    import("~/lib/billing-deadlines-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderBillingDeadlinesTemplate(idPrefix, args),
      mount: m.mountBillingDeadlines,
    })),
});

const deliveryEntry = defineWidget<DeliverySchedulerArgs>({
  title: "Delivery scheduler",
  kind: "delivery",
  parse: parseWith(showDeliverySchedulerInput),
  /* Seeded in the template, like the Free Time Ledger: every argument is a
     control value. The mount then reads each leg's own departure. */
  load: () =>
    import("~/lib/delivery-scheduler-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderDeliverySchedulerTemplate(idPrefix, args),
      mount: m.mountDeliveryScheduler,
    })),
  validate: (a) =>
    checkZones([
      ...(a.legs ?? []).map((l) => l.timeZone).filter((z): z is string => !!z),
      ...(a.startTimeZone ? [a.startTimeZone] : []),
    ]),
});

const connectionEntry = defineWidget<ConnectionCheckerArgs>({
  title: "Connection checker",
  kind: "connection",
  parse: parseWith(showConnectionCheckerInput),
  load: () =>
    import("~/lib/connection-checker-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderConnectionCheckerTemplate(idPrefix, args),
      mount: m.mountConnectionChecker,
    })),
  validate: ({ portZone, onwardZone }) =>
    checkZones([
      ...(portZone ? [portZone] : []),
      ...(onwardZone ? [onwardZone] : []),
    ]),
});

const timetableEntry = defineWidget<TimetableReaderArgs>({
  title: "Timetable reader",
  kind: "timetable",
  parse: parseWith(showTimetableReaderInput),
  load: () =>
    import("~/lib/timetable-reader-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderTimetableReaderTemplate(idPrefix, args),
      mount: m.mountTimetableReader,
    })),
  validate: ({ startTimeZone, timeZone }) =>
    checkZones([startTimeZone, timeZone].filter((z): z is string => !!z)),
});

const crossingEntry = defineWidget<CrossingClockArgs>({
  title: "Crossing clock",
  kind: "crossing",
  parse: parseWith(showCrossingClockInput),
  load: () =>
    import("~/lib/crossing-clock-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderCrossingClockTemplate(idPrefix, args),
      mount: m.mountCrossingClock,
    })),
  validate: ({ targetZone }) =>
    targetZone ? checkZones([targetZone]) : Promise.resolve(null),
});

const cutoffStackEntry = defineWidget<CutoffStackArgs>({
  title: "Cut-off stack",
  kind: "cutoffstack",
  parse: parseWith(showCutoffStackInput),
  load: () =>
    import("~/lib/cutoff-stack-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderCutoffStackTemplate(idPrefix, args),
      mount: m.mountCutoffStack,
    })),
  validate: ({ timeZone }) =>
    timeZone ? checkZones([timeZone]) : Promise.resolve(null),
});

const cutoffRulerEntry = defineWidget<CutoffRulerArgs>({
  title: "Cut-off ruler",
  kind: "cutoffruler",
  parse: parseWith(showCutoffRulerInput),
  load: () =>
    import("~/lib/cutoff-ruler-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderCutoffRulerTemplate(idPrefix, args),
      mount: m.mountCutoffRuler,
    })),
  validate: ({ timeZone }) =>
    timeZone ? checkZones([timeZone]) : Promise.resolve(null),
});

const cutoffCountdownEntry = defineWidget<CutoffCountdownArgs>({
  title: "Cut-off countdown",
  kind: "cutoffcountdown",
  parse: parseWith(showCutoffCountdownInput),
  load: () =>
    import("~/lib/cutoff-countdown-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderCutoffCountdownTemplate(idPrefix, args),
      mount: m.mountCutoffCountdown,
    })),
  validate: ({ timeZone }) =>
    timeZone ? checkZones([timeZone]) : Promise.resolve(null),
});

const punctualityEntry = defineWidget<PunctualityBoardArgs>({
  title: "Punctuality board",
  kind: "punctuality",
  parse: parseWith(showPunctualityBoardInput),
  /* Seeded in the template: every argument is a control value or a row the
     mount reads again. No zones to check, so no `validate`: the widget shows
     an invalid time as NO SIGNAL with its reason. */
  load: () =>
    import("~/lib/punctuality-board-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderPunctualityBoardTemplate(idPrefix, args),
      mount: m.mountPunctualityBoard,
    })),
});

const etaDriftEntry = defineWidget<EtaDriftArgs>({
  title: "ETA drift chart",
  kind: "etadrift",
  parse: parseWith(showEtaDriftInput),
  /* Seeded in the template and again by the mount: every argument is a control
     value. No zones to check, so no `validate`: an invalid time is NO SIGNAL
     with its reason, while fewer than two estimates is a neutral "nothing to
     measure yet" note, not NO SIGNAL. */
  load: () =>
    import("~/lib/eta-drift-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderEtaDriftTemplate(idPrefix, args),
      mount: m.mountEtaDrift,
    })),
});

const departureEntry = defineWidget<DepartureBoardArgs>({
  title: "Departure board",
  kind: "departure",
  parse: parseWith(showDepartureBoardInput),
  /* Seeded in the template and again by the mount: every argument is a control
     value. Only the onward destination is a zone. */
  load: () =>
    import("~/lib/departure-board-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderDepartureBoardTemplate(idPrefix, args),
      mount: m.mountDepartureBoard,
    })),
  validate: ({ onwardZone }) =>
    onwardZone ? checkZones([onwardZone]) : Promise.resolve(null),
});

const dtmEntry = defineWidget<DtmDecoderArgs>({
  title: "DTM decoder",
  kind: "dtm",
  parse: parseWith(showDtmDecoderInput),
  /* Seeded in the template and again by the mount: every argument is a control
     value. Only the four zones are checked here; a code or window the library
     does not read is the widget's own NO SIGNAL, with its reason. */
  load: () =>
    import("~/lib/dtm-decoder-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderDtmDecoderTemplate(idPrefix, args),
      mount: m.mountDtmDecoder,
    })),
  validate: ({ zone1, zone2, zone3, zone4 }) =>
    checkZones([zone1, zone2, zone3, zone4].filter((z): z is string => !!z)),
});

const hl7Entry = defineWidget<Hl7Args>({
  title: "HL7 timestamp reader",
  kind: "hl7",
  parse: parseWith(showHl7TimestampReaderInput),
  /* Seeded in the template and again by the mount: every argument is a control
     value. Only the four zones are checked here; a value the library does not
     read is the widget's own NO SIGNAL, with its reason. */
  load: () =>
    import("~/lib/hl7-timestamp-reader-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderHl7TimestampReaderTemplate(idPrefix, args),
      mount: m.mountHl7TimestampReader,
    })),
  validate: ({ zone1, zone2, zone3, zone4 }) =>
    checkZones([zone1, zone2, zone3, zone4].filter((z): z is string => !!z)),
});

const x12TimeEntry = defineWidget<X12TimeReaderArgs>({
  title: "X12 time reader",
  kind: "xtime",
  parse: parseWith(showX12TimeReaderInput),
  /* Seeded in the template and again by the mount: every argument is a control
     value. Only the zones are checked here; a code or window the library does
     not read is the widget's own NO SIGNAL, with its reason. */
  load: () =>
    import("~/lib/x12-time-reader-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderX12TimeReaderTemplate(idPrefix, args),
      mount: m.mountX12TimeReader,
    })),
  validate: ({ zone, zone2, zone3, zone4 }) =>
    checkZones([zone, zone2, zone3, zone4].filter((z): z is string => !!z)),
});

const demurrageEntry = defineWidget<DemurrageClockArgs>({
  title: "Demurrage clock",
  kind: "demclock",
  parse: parseWith(showDemurrageClockInput),
  /* Seeded in the template and again by the mount: every argument is a control
     value. Only the terminal's zone is checked here; an event the library does
     not read is the widget's own NO SIGNAL, with its reason. */
  load: () =>
    import("~/lib/demurrage-clock-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderDemurrageClockTemplate(idPrefix, args),
      mount: m.mountDemurrageClock,
    })),
  validate: ({ zone }) => (zone ? checkZones([zone]) : Promise.resolve(null)),
});

const blDateEntry = defineWidget<BlDateStampArgs>({
  title: "B/L date stamp",
  kind: "bldate",
  parse: parseWith(showBlDateStampInput),
  /* Seeded in the template and again by the mount: every argument is a control
     value. There is deliberately no `validate`. The place may be a zone id or a
     UTC offset, and a place the library does not read is this widget's own
     NO SIGNAL, with its reason, so refusing it here would hide the lesson. */
  load: () =>
    import("~/lib/bl-date-stamp-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderBlDateStampTemplate(idPrefix, args),
      mount: m.mountBlDateStamp,
    })),
});

const epcisEntry = defineWidget<EpcisEventReaderArgs>({
  title: "EPCIS event reader",
  kind: "epcis",
  parse: parseWith(showEpcisEventReaderInput),
  /* Seeded in the template and again by the mount: every argument is a control
     value. There is deliberately no `validate`. A time or an offset the library
     does not read is this widget's own NO SIGNAL, with its reason, so refusing
     it here would hide the lesson. */
  load: () =>
    import("~/lib/epcis-event-reader-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderEpcisEventReaderTemplate(idPrefix, args),
      mount: m.mountEpcisEventReader,
    })),
});

const journeyEntry = defineWidget<JourneySplitArgs>({
  title: "Journey split",
  kind: "journeysplit",
  parse: parseWith(showJourneySplitInput),
  /* Seeded in the template and again by the mount: every argument is a control
     value, as the Delivery Scheduler's legs are. Only the zones are checked
     here; a duration or a departure the library does not read is the widget's
     own NO SIGNAL, with its reason. */
  load: () =>
    import("~/lib/journey-split-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderJourneySplitTemplate(idPrefix, args),
      mount: m.mountJourneySplit,
    })),
  validate: (a) =>
    checkZones([
      ...(a.legs ?? []).map((l) => l.timeZone).filter((z): z is string => !!z),
      ...(a.startTimeZone ? [a.startTimeZone] : []),
    ]),
});

const gnssWeekEntry = defineWidget<GnssWeekDecoderArgs>({
  title: "GNSS week decoder",
  kind: "gnssweek",
  parse: parseWith(showGnssWeekDecoderInput),
  /* Seeded in the template and again by the mount: every argument is a control value. There is deliberately no `validate`: a value the library does not read is this widget's own NO SIGNAL, with its reason, so refusing it here would hide the lesson. */
  load: () =>
    import("~/lib/gnss-week-decoder-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderGnssWeekDecoderTemplate(idPrefix, args),
      mount: m.mountGnssWeekDecoder,
    })),
});

const satClockEntry = defineWidget<SatelliteClockConverterArgs>({
  title: "Satellite clock converter",
  kind: "satclock",
  parse: parseWith(showSatelliteClockConverterInput),
  /* Seeded in the template and again by the mount: every argument is a control value. There is deliberately no `validate`: a value the library does not read is this widget's own NO SIGNAL, with its reason, so refusing it here would hide the lesson. */
  load: () =>
    import("~/lib/satellite-clock-converter-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderSatelliteClockConverterTemplate(idPrefix, args),
      mount: m.mountSatelliteClockConverter,
    })),
});

const rolloverEntry = defineWidget<GnssRolloverCheckerArgs>({
  title: "GNSS rollover checker",
  kind: "rollover",
  parse: parseWith(showGnssRolloverCheckerInput),
  /* Seeded in the template and again by the mount: every argument is a control value. There is deliberately no `validate`: a value the library does not read is this widget's own NO SIGNAL, with its reason, so refusing it here would hide the lesson. */
  load: () =>
    import("~/lib/gnss-rollover-checker-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderGnssRolloverCheckerTemplate(idPrefix, args),
      mount: m.mountGnssRolloverChecker,
    })),
});

const leapLineEntry = defineWidget<LeapSecondTimelineArgs>({
  title: "Leap second timeline",
  kind: "leapline",
  parse: parseWith(showLeapSecondTimelineInput),
  /* Seeded in the template and again by the mount: every argument is a control value. There is deliberately no `validate`: a value the library does not read is this widget's own NO SIGNAL, with its reason, so refusing it here would hide the lesson. */
  load: () =>
    import("~/lib/leap-second-timeline-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderLeapSecondTimelineTemplate(idPrefix, args),
      mount: m.mountLeapSecondTimeline,
    })),
});

const elapsedEntry = defineWidget<ElapsedVsClockArgs>({
  title: "Elapsed vs. clock difference",
  kind: "elapsed",
  parse: parseWith(showElapsedVsClockInput),
  /* Seeded in the template and again by the mount: every argument is a control value. There is deliberately no `validate`: a value the library does not read is this widget's own NO SIGNAL, with its reason, so refusing it here would hide the lesson. */
  load: () =>
    import("~/lib/elapsed-vs-clock-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderElapsedVsClockTemplate(idPrefix, args),
      mount: m.mountElapsedVsClock,
    })),
});

const storedAuditEntry = defineWidget<StoredTimeAuditArgs>({
  title: "Stored time audit",
  kind: "storedaudit",
  parse: parseWith(showStoredTimeAuditInput),
  /* Seeded in the template and again by the mount: both arguments are control values. There is deliberately no `validate`: a line the library does not read is this widget's own NO SIGNAL, with its reason, so refusing it here would hide the lesson. */
  load: () =>
    import("~/lib/stored-time-audit-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderStoredTimeAuditTemplate(idPrefix, args),
      mount: m.mountStoredTimeAudit,
    })),
});

const tai64nEntry = defineWidget<Tai64nLogReaderArgs>({
  title: "TAI64N log reader",
  kind: "tai64n",
  parse: parseWith(showTai64nLogReaderInput),
  /* No `validate`: a line the library does not read is this widget's own NO SIGNAL row. */
  load: () =>
    import("~/lib/tai64n-log-reader-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderTai64nLogReaderTemplate(idPrefix, args),
      mount: m.mountTai64nLogReader,
    })),
});

const fixTimestampEntry = defineWidget<FixTimestampReaderArgs>({
  title: "FIX timestamp reader",
  kind: "fixstamp",
  parse: (input) => {
    const result = showFixTimestampReaderInput.safeParse(input);
    if (!result.success) {
      return {
        ok: false,
        reason: "The widget was asked for with arguments that don't fit.",
      };
    }
    const { stamp, instant } = result.data;
    return {
      ok: true,
      args: {
        ...(stamp === undefined ? {} : { stamp }),
        ...(instant === undefined ? {} : { write: instant }),
      },
    };
  },
  /* No `validate`: a stamp the library does not read is this widget's own NO SIGNAL state. */
  load: () =>
    import("~/lib/fix-timestamp-reader-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderFixTimestampReaderTemplate(idPrefix, args),
      mount: m.mountFixTimestampReader,
    })),
});

const fhirEntry = defineWidget<FhirArgs>({
  title: "FHIR Date Checker",
  kind: "fhir",
  parse: parseWith(showFhirDateCheckerInput),
  /* Seeded in the template and again by the mount: the one argument is a control
     value. A value the library does not read is the widget's own NO SIGNAL, with
     its reason. */
  load: () =>
    import("~/lib/fhir-date-checker-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderFhirDateCheckerTemplate(idPrefix, args),
      mount: m.mountFhirDateChecker,
    })),
});

const ssimEntry = defineWidget<SsimDateReaderArgs>({
  title: "SSIM Date Reader",
  kind: "ssim",
  parse: (input) => {
    const result = showSsimDateReaderInput.safeParse(input);
    if (!result.success) {
      return {
        ok: false,
        reason: "The widget was asked for with arguments that don't fit.",
      };
    }
    const { value, yearWindow, locale, date } = result.data;
    return {
      ok: true,
      args: {
        ...(value === undefined ? {} : { value }),
        ...(yearWindow === undefined ? {} : { window: String(yearWindow) }),
        ...(locale === undefined ? {} : { locale }),
        ...(date === undefined ? {} : { date }),
      },
    };
  },
  /* No `validate`: a date the library does not read is this widget's own NO SIGNAL state, and a call with no window opens with the window blank. */
  load: () =>
    import("~/lib/ssim-date-reader-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderSsimDateReaderTemplate(idPrefix, args),
      mount: m.mountSsimDateReader,
    })),
});

const reportTimeEntry = defineWidget<ReportTimeResolverArgs>({
  title: "Report Time Resolver",
  kind: "reporttime",
  parse: (input) => {
    const result = showReportTimeResolverInput.safeParse(input);
    if (!result.success) {
      return {
        ok: false,
        reason: "The widget was asked for with arguments that don't fit.",
      };
    }
    const {
      group,
      reference,
      itemB,
      itemC,
      yearWindow,
      metarPreset,
      notamPreset,
    } = result.data;
    return {
      ok: true,
      args: {
        ...(metarPreset === undefined ? {} : { metarPreset }),
        ...(notamPreset === undefined ? {} : { notamPreset }),
        ...(group === undefined ? {} : { group }),
        ...(reference === undefined ? {} : { ref: reference }),
        ...(itemB === undefined ? {} : { b: itemB }),
        ...(itemC === undefined ? {} : { c: itemC }),
        ...(yearWindow === undefined ? {} : { window: String(yearWindow) }),
      },
    };
  },
  /* No `validate`: a group the library does not read is this widget's own NO SIGNAL state. A call with no `reference` opens with Reference blank and a call with no `yearWindow` opens with the window blank. */
  load: () =>
    import("~/lib/report-time-resolver-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderReportTimeResolverTemplate(idPrefix, args),
      mount: m.mountReportTimeResolver,
    })),
});

const swiftDateEntry = defineWidget<SwiftValueDateReaderArgs>({
  title: "SWIFT Value Date Reader",
  kind: "swiftdate",
  parse: (input) => {
    const result = showSwiftValueDateReaderInput.safeParse(input);
    if (!result.success) {
      return {
        ok: false,
        reason: "The widget was asked for with arguments that don't fit.",
      };
    }
    const { value, date } = result.data;
    return {
      ok: true,
      args: {
        ...(value === undefined ? {} : { value }),
        ...(date === undefined ? {} : { date }),
      },
    };
  },
  /* No `validate`: a value the library refuses is this widget's own NO SIGNAL state. */
  load: () =>
    import("~/lib/swift-value-date-reader-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderSwiftValueDateReaderTemplate(idPrefix, args),
      mount: m.mountSwiftValueDateReader,
    })),
});

const gtfsTimeEntry = defineWidget<GtfsTimeReaderArgs>({
  title: "GTFS Time Reader",
  kind: "gtfstime",
  parse: (input) => {
    const result = showGtfsTimeReaderInput.safeParse(input);
    if (!result.success) {
      return {
        ok: false,
        reason: "The widget was asked for with arguments that don't fit.",
      };
    }
    const { value, seconds, dayOverflow } = result.data;
    return {
      ok: true,
      args: {
        ...(value === undefined ? {} : { value }),
        ...(seconds === undefined ? {} : { seconds }),
        ...(dayOverflow === undefined ? {} : { dayOverflow }),
      },
    };
  },
  /* No `validate`: a value the library refuses is this widget's own NO SIGNAL state. */
  load: () =>
    import("~/lib/gtfs-time-reader-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderGtfsTimeReaderTemplate(idPrefix, args),
      mount: m.mountGtfsTimeReader,
    })),
});

const gtfsServiceDayEntry = defineWidget<GtfsServiceDayClockArgs>({
  title: "GTFS Service Day Clock",
  kind: "gtfsday",
  parse: (input) => {
    const result = showGtfsServiceDayClockInput.safeParse(input);
    if (!result.success) {
      return {
        ok: false,
        reason: "The widget was asked for with arguments that don't fit.",
      };
    }
    const { serviceDate, time, timeZone, preset } = result.data;
    return {
      ok: true,
      args: {
        ...(serviceDate === undefined ? {} : { serviceDate }),
        ...(time === undefined ? {} : { time }),
        ...(timeZone === undefined ? {} : { timeZone }),
        ...(preset === undefined ? {} : { preset }),
      },
    };
  },
  /* No `validate`: a date the library refuses is this widget's own NO SIGNAL state. */
  load: () =>
    import("~/lib/gtfs-service-day-clock-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderGtfsServiceDayClockTemplate(idPrefix, args),
      mount: m.mountGtfsServiceDayClock,
    })),
});

const gtfsTripBoardEntry = defineWidget<GtfsTripBoardArgs>({
  title: "GTFS Trip Board",
  kind: "gtfstrip",
  parse: (input) => {
    const result = showGtfsTripBoardInput.safeParse(input);
    if (!result.success) {
      return {
        ok: false,
        reason: "The widget was asked for with arguments that don't fit.",
      };
    }
    const { stopTimes, date, zone, preset } = result.data;
    return {
      ok: true,
      args: {
        ...(stopTimes === undefined ? {} : { stopTimes }),
        ...(date === undefined ? {} : { date }),
        ...(zone === undefined ? {} : { zone }),
        ...(preset === undefined ? {} : { preset }),
      },
    };
  },
  /* No `validate`: a row or time the library refuses is this widget's own NO SIGNAL state. */
  load: () =>
    import("~/lib/gtfs-trip-board-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderGtfsTripBoardTemplate(idPrefix, args),
      mount: m.mountGtfsTripBoard,
    })),
});

const ptpClockEntry = defineWidget<PtpClockArgs>({
  title: "PTP Clock Converter",
  kind: "ptpclock",
  parse: (input) => {
    const result = showPtpClockConverterInput.safeParse(input);
    if (!result.success) {
      return {
        ok: false,
        reason: "The widget was asked for with arguments that don't fit.",
      };
    }
    const { seconds, nanoseconds, offset, instant } = result.data;
    return {
      ok: true,
      args: {
        ...(seconds === undefined ? {} : { seconds }),
        ...(nanoseconds === undefined ? {} : { nanoseconds }),
        ...(offset === undefined ? {} : { offset }),
        ...(instant === undefined ? {} : { instant }),
      },
    };
  },
  /* No `validate`: a value the library refuses is this widget's own NO SIGNAL state. */
  load: () =>
    import("~/lib/ptp-clock-converter-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderPtpClockConverterTemplate(idPrefix, args),
      mount: m.mountPtpClockConverter,
    })),
});

const scheduleCheckerEntry = defineWidget<ScheduleCheckerArgs>({
  title: "Operating Schedule Checker",
  kind: "schedule",
  parse: (input) => {
    const result = showScheduleCheckerInput.safeParse(input);
    if (!result.success) {
      return {
        ok: false,
        reason: "The widget was asked for with arguments that don't fit.",
      };
    }
    const { schedule, start, end, preset } = result.data;
    return {
      ok: true,
      args: {
        ...(schedule === undefined ? {} : { schedule }),
        ...(start === undefined ? {} : { start }),
        ...(end === undefined ? {} : { end }),
        ...(preset === undefined ? {} : { preset }),
      },
    };
  },
  /* No `validate`: a schedule the library refuses is this widget's own NO SIGNAL state. */
  load: () =>
    import("~/lib/schedule-checker-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderScheduleCheckerTemplate(idPrefix, args),
      mount: m.mountScheduleChecker,
    })),
});

// ui-standards-ok: one registry row per tool; the parse and load shape is the registry's own
const openingHoursBoardEntry = defineWidget<BoardArgs>({
  title: "Opening Hours Board",
  kind: "hours",
  parse: (input) => {
    const result = showOpeningHoursBoardInput.safeParse(input);
    // ui-standards-ok: the registry row shape every tool uses; parse and load are per tool
    return result.success
      ? { ok: true, args: result.data }
      : {
          ok: false,
          reason: "The widget was asked for with arguments that don't fit.",
        };
  },
  /* No `validate`: a schedule the library refuses is this widget's own NO SIGNAL state. */
  load: () =>
    import("~/lib/opening-hours-board-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderOpeningHoursBoardTemplate(idPrefix, args),
      mount: m.mountOpeningHoursBoard,
    })),
});

const ttStackEntry = defineWidget<TerrestrialTimeStackArgs>({
  title: "Terrestrial Time Stack",
  kind: "ttstack",
  parse: parseWith(showTerrestrialTimeStackInput),
  /* Seeded in the template and again by the mount. There is deliberately no `validate`: a value the library does not read is this widget's own NO SIGNAL, with its reason. */
  load: () =>
    import("~/lib/terrestrial-time-stack-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderTerrestrialTimeStackTemplate(idPrefix, args),
      mount: m.mountTerrestrialTimeStack,
    })),
});

const julianDayCounterEntry = defineWidget<JulianDayCounterArgs>({
  title: "Julian Day Counter",
  kind: "jdcount",
  parse: parseWith(showJulianDayCounterInput),
  /* Seeded in the template and again by the mount. There is deliberately no `validate`: a value the library does not count is this widget's own NO SIGNAL, with its reason. */
  load: () =>
    import("~/lib/julian-day-counter-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderJulianDayCounterTemplate(idPrefix, args),
      mount: m.mountJulianDayCounter,
    })),
});

const doublePrecisionMeterEntry = defineWidget<DoublePrecisionMeterArgs>({
  title: "Double Precision Meter",
  kind: "dpmeter",
  parse: parseWith(showDoublePrecisionMeterInput),
  /* Seeded in the template and again by the mount. There is deliberately no `validate`: a value the library does not read is this widget's own NO SIGNAL, with its reason. */
  load: () =>
    import("~/lib/double-precision-meter-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderDoublePrecisionMeterTemplate(idPrefix, args),
      mount: m.mountDoublePrecisionMeter,
    })),
});

const ccsdsTimeCodeDecoderEntry = defineWidget<CcsdsTimeCodeDecoderArgs>({
  title: "CCSDS Time Code Decoder",
  kind: "ccsds",
  parse: parseWith(showCcsdsTimeCodeDecoderInput),
  /* Seeded in the template and again by the mount. There is deliberately no `validate`: a code the library does not read is this widget's own NO SIGNAL, with its reason. */
  load: () =>
    import("~/lib/ccsds-time-code-decoder-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderCcsdsTimeCodeDecoderTemplate(idPrefix, args),
      mount: m.mountCcsdsTimeCodeDecoder,
    })),
});

const codeBDayRulerEntry = defineWidget<DayRulerArgs>({
  title: "Code B Day Ruler",
  kind: "dayruler",
  parse: (input) => {
    const result = showCodeBDayRulerInput.safeParse(input);
    if (!result.success) {
      return {
        ok: false,
        reason: "The widget was asked for with arguments that don't fit.",
      };
    }
    const { year, compareYear, day } = result.data;
    return {
      ok: true,
      args: {
        ...(year === undefined ? {} : { year }),
        ...(compareYear === undefined ? {} : { compare: compareYear }),
        ...(day === undefined ? {} : { day }),
      },
    };
  },
  /* Seeded in the template and again by the mount. There is deliberately no `validate`: a year the library does not read is this widget's own NO SIGNAL, with its reason. */
  load: () =>
    import("~/lib/code-b-day-ruler-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderCodeBDayRulerTemplate(idPrefix, args),
      mount: m.mountCodeBDayRuler,
    })),
});

const holidayBuilderEntry = defineWidget<HolidayRuleBuilderArgs>({
  title: "Holiday rule builder",
  kind: "holidays",
  parse: parseWith(showHolidayRuleBuilderInput),
  /* Seeded in the template and again by the mount: every argument is a control value. A rule the library does not read is a row's own NO SIGNAL, with its reason, so only the zone is checked here. */
  validate: ({ zone }) => (zone ? checkZones([zone]) : Promise.resolve(null)),
  load: () =>
    import("~/lib/holiday-rule-builder-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderHolidayRuleBuilderTemplate(idPrefix, args),
      mount: m.mountHolidayRuleBuilder,
    })),
});

const observanceEntry = defineWidget<ObservanceComparatorArgs>({
  title: "Observance comparator",
  kind: "observance",
  parse: parseWith(showObservanceComparatorInput),
  /* Seeded in the template and again by the mount: every argument is a control value, and a policy the library does not read is a column's own NO SIGNAL. There is deliberately no `validate`. */
  load: () =>
    import("~/lib/observance-comparator-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderObservanceComparatorTemplate(idPrefix, args),
      mount: m.mountObservanceComparator,
    })),
});

const movingFeastsEntry = defineWidget<MovingFeastsArgs>({
  title: "Moving feasts",
  /* Shorter than the page name, `moving-feasts`: saved chats hold this id, so it stays. */
  kind: "feasts",
  parse: parseWith(showMovingFeastsInput),
  /* Seeded in the template and again by the mount: every argument is a control value. There is deliberately no `validate`: a month with no such weekday is this widget's own NO SIGNAL, with its reason. */
  load: () =>
    import("~/lib/moving-feasts-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderMovingFeastsTemplate(idPrefix, args),
      mount: m.mountMovingFeasts,
    })),
});

const canadaClockEntry = defineWidget<CanadaClockChangeArgs>({
  title: "Canada 2026 clock-change checker",
  kind: "canadaclock",
  parse: parseWith(showCanadaClockChangeInput),
  /* The mount pins the zone once the Worker has answered, so the template paints the same
     everywhere. The credits button is in the frame's corner: the map draws third-party shapes. */
  load: async () => {
    const m = await import("~/lib/canada-clock-change-mount");
    // The legend and the zone list state the change's date and time, so the library loads first.
    const tense = await m.loadCanadaTense();
    return {
      renderTemplate: (idPrefix) =>
        m.renderCanadaClockChangeWidgetTemplate(idPrefix, tense),
      mount: m.mountCanadaClockChangeWidget,
    };
  },
  /* A zone outside the checker's own list would open unpinned, so refuse it with the reason.
     The list is a JSON import kept out of the chat's first download. */
  validate: async ({ zone }) => {
    if (zone === undefined) return null;
    const { default: list } = await import("~/lib/canada-zones.json");
    return list.zones.includes(zone)
      ? null
      : `${zone} isn't one of the zones the checker lists.`;
  },
});

const durationBenchEntry = defineWidget<DurationParserBenchArgs>({
  title: "Duration parser bench",
  kind: "durationbench",
  parse: parseWith(showDurationParserBenchInput),
  /* Seeded in the template and again by the mount: both arguments are control values. There is deliberately no `validate`: a string the grammar refuses is this widget's own NO SIGNAL, with its reason, so refusing it here would hide the lesson. */
  load: () =>
    import("~/lib/duration-parser-bench-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderDurationParserBenchTemplate(idPrefix, args),
      mount: m.mountDurationParserBench,
    })),
});

const idDecoderEntry = defineWidget<IdTimestampDecoderArgs>({
  title: "ID timestamp decoder",
  kind: "iddecode",
  parse: parseWith(showIdTimestampDecoderInput),
  /* Seeded in the template and again by the mount: every argument is a control value. There is deliberately no `validate`: an identifier no decoder reads is this widget's own NO SIGNAL, with its reason, so refusing it here would hide the lesson. */
  load: () =>
    import("~/lib/id-timestamp-decoder-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderIdTimestampDecoderTemplate(idPrefix, args),
      mount: m.mountIdTimestampDecoder,
    })),
});

const columnBridgeEntry = defineWidget<ColumnTimestampBridgeArgs>({
  title: "Column timestamp bridge",
  kind: "colbridge",
  parse: parseWith(showColumnTimestampBridgeInput),
  /* Seeded in the template and again by the mount: every argument is a control value. There is deliberately no `validate`: a value no converter can store is this widget's own NO SIGNAL, with its reason, so refusing it here would hide the lesson. */
  load: () =>
    import("~/lib/column-timestamp-bridge-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderColumnTimestampBridgeTemplate(idPrefix, args),
      mount: m.mountColumnTimestampBridge,
    })),
});

const moroccoClockEntry = defineWidget<MoroccoClockChangeArgs>({
  title: "Morocco 2026 clock-change checker",
  kind: "moroccoclock",
  parse: parseWith(showMoroccoClockChangeInput),
  /* The mount pins the zone once the Worker has answered, so the template paints the same
     everywhere. The credits button is in the frame's corner: the map draws third-party shapes. */
  load: async () => {
    const m = await import("~/lib/morocco-clock-change-mount");
    // The legend and the zone list state the change's date and time, so the library loads first.
    const tense = await m.loadMoroccoTense();
    return {
      renderTemplate: (idPrefix) =>
        m.renderMoroccoClockChangeWidgetTemplate(idPrefix, tense),
      mount: m.mountMoroccoClockChangeWidget,
    };
  },
  /* A zone outside the checker's own list would open unpinned, so refuse it with the reason.
     The list is a JSON import kept out of the chat's first download. */
  validate: async ({ zone }) => {
    if (zone === undefined) return null;
    const { default: list } = await import("~/lib/morocco-region-zones.json");
    return list.zones.includes(zone)
      ? null
      : `${zone} isn't one of the zones the checker lists.`;
  },
});

const sunshineActEntry = defineWidget<SunshineActArgs>({
  title: "Sunshine Protection Act",
  kind: "sunshineact",
  parse: parseWith(showUsSunshineProtectionActInput),
  /* The chat's copy leaves out the guidance cards and keeps the national panel. The mount pins
     the place once its map has drawn, so the template paints the same everywhere. */
  load: async () => {
    const m = await import("~/lib/sunshine-protection-act-mount");
    return {
      renderTemplate: (idPrefix) =>
        m.renderSunshineProtectionActWidgetTemplate(idPrefix),
      mount: m.mountSunshineProtectionActWidget,
    };
  },
  /* A zone or state outside the page's own lists would open unpinned, so refuse it with the
     reason. Both lists are literal data, kept out of the chat's first download. */
  validate: async ({ view }) => {
    const place = view.kind === "today" ? view.zone : view.state;
    if (place === undefined) return null;
    const listed =
      view.kind === "today"
        ? (await import("~/lib/us-region-zones.json")).default.zones.includes(
            place,
          )
        : (
            await import("~/data/sunshine-protection-act-proposals")
          ).STATE_CODES.includes(place);
    return listed ? null : `${place} isn't one of the places the page lists.`;
  },
});

const cronZoneEntry = defineWidget<CronInAZoneArgs>({
  title: "Cron in a zone",
  kind: "cronzone",
  parse: parseWith(showCronInAZoneInput),
  /* Seeded in the template and again by the mount: every argument is a control value. There is deliberately no `validate`: a line the library refuses is this widget's own NO SIGNAL, and a zone it does not know gets its own sentence, so refusing either here would hide the lesson. */
  load: () =>
    import("~/lib/cron-in-a-zone-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderCronInAZoneTemplate(idPrefix, args),
      mount: m.mountCronInAZone,
    })),
});

const leapDayEntry = defineWidget<LeapDayArgs>({
  title: "Leap-day birthday",
  kind: "leapday",
  parse: parseWith(showLeapDayBirthdayInput),
  /* Every argument is a control value, and a date the library refuses is this widget's own
     NO SIGNAL. The hook refuses only a locale tag the runtime cannot read at all, which the
     "Reads as" plate could not explain to the reader. */
  load: () =>
    import("~/lib/leap-day-birthday-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderLeapDayBirthdayTemplate(idPrefix, args),
      mount: m.mountLeapDayBirthday,
    })),
  validate: ({ locale }) => {
    if (locale === undefined) return Promise.resolve(null);
    try {
      Intl.getCanonicalLocales(locale);
      return Promise.resolve(null);
    } catch {
      return Promise.resolve(
        `"${locale}" is not a locale tag this runtime reads.`,
      );
    }
  },
});

const lunarNewYearEntry = defineWidget<LunarNewYearArgs>({
  title: "Lunar New Year Finder",
  /* Shorter than the page name, `lunar-new-year-finder`: saved chats hold this id, so it stays. */
  kind: "lunar-new-year",
  parse: parseWith(showLunarNewYearFinderInput),
  /* Every argument is a control value; a year the library places nowhere is the widget's own
     NO SIGNAL, so there is nothing to refuse here. */
  load: () =>
    import("~/lib/lunar-new-year-finder-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderLunarNewYearFinderTemplate(idPrefix, args),
      mount: m.mountLunarNewYearFinder,
    })),
});

const calendarConverterEntry = defineWidget<CalendarConverterArgs>({
  title: "Calendar Converter",
  kind: "calendar-converter",
  parse: parseWith(showCalendarConverterInput),
  /* Every argument is a control value; a date the library reads nowhere is the widget's own
     NO SIGNAL, so there is nothing to refuse here. */
  load: () =>
    import("~/lib/calendar-converter-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderCalendarConverterTemplate(idPrefix, args),
      mount: m.mountCalendarConverter,
    })),
});

const lunarBirthdayEntry = defineWidget<LunarBirthdayArgs>({
  title: "Lunar Birthday",
  kind: "lunar-birthday",
  parse: parseWith(showLunarBirthdayInput),
  /* Every argument is a control value; a birth date the library reads nowhere is the widget's own
     NO SIGNAL, so there is nothing to refuse here. */
  load: () =>
    import("~/lib/lunar-birthday-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderLunarBirthdayTemplate(idPrefix, args),
      mount: m.mountLunarBirthday,
    })),
});

const calendricalConverterEntry = defineWidget<CalendricalConverterArgs>({
  title: "Calendrical Converter",
  kind: "calendrical-converter",
  parse: parseWith(showCalendricalConverterInput),
  /* Every argument is a control value; a date the library reads nowhere is the widget's own
     NO SIGNAL, so there is nothing to refuse here. */
  load: () =>
    import("~/lib/calendrical-converter-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderCalendricalConverterTemplate(idPrefix, args),
      mount: m.mountCalendricalConverter,
    })),
});

const calendricalBenchEntry = defineWidget<CalendricalBenchArgs>({
  title: "Calendrical Arithmetic Bench",
  /* Shorter than the page name, `calendrical-arithmetic-bench`: saved chats hold this id, so it stays. */
  kind: "calendrical-bench",
  parse: parseWith(showCalendricalBenchInput),
  /* Every argument is a control value; a start or amounts the library refuses are the widget's
     own NO SIGNAL, so there is nothing to refuse here. */
  load: () =>
    import("~/lib/calendrical-bench-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderCalendricalBenchTemplate(idPrefix, args),
      mount: m.mountCalendricalBench,
    })),
});

const calendarLagRulerEntry = defineWidget<CalendarLagRulerArgs>({
  title: "Calendar Lag Ruler",
  kind: "calendar-lag-ruler",
  parse: parseWith(showCalendarLagRulerInput),
  /* A year is a control value; one the library refuses is the widget's own NO SIGNAL. */
  load: () =>
    import("~/lib/calendar-lag-ruler-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderCalendarLagRulerTemplate(idPrefix, args),
      mount: m.mountCalendarLagRuler,
    })),
});

const fixedFeastFinderEntry = defineWidget<FixedFeastFinderArgs>({
  title: "Fixed Feast Finder",
  kind: "fixed-feast-finder",
  parse: parseWith(showFixedFeastFinderInput),
  /* A month, day and year are control values; ones the library refuses are the widget's own NO SIGNAL. */
  load: () =>
    import("~/lib/fixed-feast-finder-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderFixedFeastFinderTemplate(idPrefix, args),
      mount: m.mountFixedFeastFinder,
    })),
});

const nineteenDayYearEntry = defineWidget<NineteenDayYearArgs>({
  title: "Nineteen-Day Year",
  kind: "nineteen-day-year",
  parse: parseWith(showNineteenDayYearInput),
  /* A year and a day are control values; ones the library refuses are the widget's own NO SIGNAL. */
  load: () =>
    import("~/lib/nineteen-day-year-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderNineteenDayYearTemplate(idPrefix, args),
      mount: m.mountNineteenDayYear,
    })),
});

const twinBirthdaysFinderEntry = defineWidget<TwinBirthdaysFinderArgs>({
  title: "Twin Birthdays Finder",
  kind: "twin-birthdays-finder",
  parse: parseWith(showTwinBirthdaysFinderInput),
  /* A year is a control value; one the library refuses is the widget's own NO SIGNAL. */
  load: () =>
    import("~/lib/twin-birthdays-finder-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderTwinBirthdaysFinderTemplate(idPrefix, args),
      mount: m.mountTwinBirthdaysFinder,
    })),
});

const sunsetDaySwitchEntry = defineWidget<SunsetDaySwitchArgs>({
  title: "Sunset Day Switch",
  kind: "sunset-day-switch",
  parse: parseWith(showSunsetDaySwitchInput),
  /* A moment or sunset the library cannot read is the widget's own NO SIGNAL; no sunset opens it awaiting. */
  load: () =>
    import("~/lib/sunset-day-switch-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderSunsetDaySwitchTemplate(idPrefix, args),
      mount: m.mountSunsetDaySwitch,
    })),
});

const lunarCalendarsComparedEntry = defineWidget<LunarCalendarsComparedArgs>({
  title: "Lunar Calendars Compared",
  kind: "lunar-calendars-compared",
  parse: parseWith(showLunarCalendarsComparedInput),
  /* A year is a control value; one the library refuses is the widget's own NO SIGNAL. */
  load: () =>
    import("~/lib/lunar-calendars-compared-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderLunarCalendarsComparedTemplate(idPrefix, args),
      mount: m.mountLunarCalendarsCompared,
    })),
});

const lunarAnniversaryDatesEntry = defineWidget<LunarAnniversaryDatesArgs>({
  title: "Lunar Anniversary Dates",
  kind: "lunar-anniversary-dates",
  parse: parseWith(showLunarAnniversaryDatesInput),
  /* A month, day or year is a control value; text the library refuses is the widget's own NO SIGNAL. */
  load: () =>
    import("~/lib/lunar-anniversary-dates-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderLunarAnniversaryDatesTemplate(idPrefix, args),
      mount: m.mountLunarAnniversaryDates,
    })),
});

const lunarWallCalendarEntry = defineWidget<LunarWallCalendarArgs>({
  title: "Lunar Wall Calendar",
  kind: "lunar-wall-calendar",
  parse: parseWith(showLunarWallCalendarInput),
  /* A date is a control value; one the library refuses is the widget's own NO SIGNAL. */
  load: () =>
    import("~/lib/lunar-wall-calendar-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderLunarWallCalendarTemplate(idPrefix, args),
      mount: m.mountLunarWallCalendar,
    })),
});

const newYearInsideTaguEntry = defineWidget<NewYearInsideTaguArgs>({
  title: "New Year Inside Tagu",
  kind: "new-year-inside-tagu",
  parse: parseWith(showNewYearInsideTaguInput),
  /* A year and a day are control values; text the library refuses is the widget's own NO SIGNAL. */
  load: () =>
    import("~/lib/new-year-inside-tagu-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderNewYearInsideTaguTemplate(idPrefix, args),
      mount: m.mountNewYearInsideTagu,
    })),
});

const watatYearMapEntry = defineWidget<WatatYearMapArgs>({
  title: "Watat Year Map",
  kind: "watat-year-map",
  parse: parseWith(showWatatYearMapInput),
  /* A year is a control value; text the library refuses is the widget's own NO SIGNAL. */
  load: () =>
    import("~/lib/watat-year-map-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderWatatYearMapTemplate(idPrefix, args),
      mount: m.mountWatatYearMap,
    })),
});

const skippedAndRepeatedDaysEntry = defineWidget<SkippedAndRepeatedDaysArgs>({
  title: "Skipped and Repeated Days",
  kind: "skipped-and-repeated-days",
  parse: parseWith(showSkippedAndRepeatedDaysInput),
  load: () =>
    import("~/lib/skipped-and-repeated-days-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderSkippedAndRepeatedDaysTemplate(idPrefix, args),
      mount: m.mountSkippedAndRepeatedDays,
    })),
});

const waxingAndWaningDatesEntry = defineWidget<WaxingAndWaningDatesArgs>({
  title: "Waxing and Waning Dates",
  kind: "waxing-and-waning-dates",
  parse: parseWith(showWaxingAndWaningDatesInput),
  /* Typed text is a control value; text the library refuses is the widget's own NO SIGNAL. */
  load: () =>
    import("~/lib/waxing-and-waning-dates-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderWaxingAndWaningDatesTemplate(idPrefix, args),
      mount: m.mountWaxingAndWaningDates,
    })),
});

const lentWindowEntry = defineWidget<LentWindowArgs>({
  title: "Lent Window Across Years",
  /* Shorter than the page name, `lent-window-across-years`: saved chats hold this id, so it stays. */
  kind: "lent-window",
  parse: parseWith(showLentWindowInput),
  load: () =>
    import("~/lib/lent-window-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderLentWindowTemplate(idPrefix, args),
      mount: m.mountLentWindow,
    })),
});

const holyDayEntry = defineWidget<HolyDayArgs>({
  title: "Holy Day Across Three Calendars",
  kind: "holy-day-across-three-calendars",
  parse: parseWith(showHolyDayAcrossThreeCalendarsInput),
  load: () =>
    import("~/lib/holy-day-across-three-calendars-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderHolyDayTemplate(idPrefix, args),
      mount: m.mountHolyDay,
    })),
});

const moonDaysEntry = defineWidget<MoonDayArgs>({
  title: "Four Moon Days Planner",
  kind: "four-moon-days-planner",
  parse: parseWith(showFourMoonDaysPlannerInput),
  load: () =>
    import("~/lib/four-moon-days-planner-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderMoonDaysTemplate(idPrefix, args),
      mount: m.mountMoonDays,
    })),
});

const buddhistYearEntry = defineWidget<BuddhistYearArgs>({
  title: "Buddhist Year Check",
  kind: "buddhist-year-check",
  parse: parseWith(showBuddhistYearCheckInput),
  /* A date is control text; one the library refuses is the widget's own NO SIGNAL. */
  load: () =>
    import("~/lib/buddhist-year-check-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderBuddhistYearTemplate(idPrefix, args),
      mount: m.mountBuddhistYear,
    })),
});

const oneFestivalThreeDatesEntry = defineWidget<FestivalArgs>({
  title: "One Festival, Three Dates",
  kind: "one-festival-three-dates",
  parse: parseWith(showOneFestivalThreeDatesInput),
  /* A day or a year the library refuses is the widget's own NO SIGNAL. */
  load: () =>
    import("~/lib/one-festival-three-dates-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderOneFestivalThreeDatesTemplate(idPrefix, args),
      mount: m.mountOneFestivalThreeDates,
    })),
});

const daysBeforeNewYearEntry = defineWidget<DaysArgs>({
  title: "The Days Before New Year",
  kind: "days-before-new-year",
  parse: parseWith(showDaysBeforeNewYearInput),
  /* A year the library refuses is the widget's own NO SIGNAL. */
  load: () =>
    import("~/lib/days-before-new-year-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderDaysBeforeNewYearTemplate(idPrefix, args),
      mount: m.mountDaysBeforeNewYear,
    })),
});

const birthdayBySunriseEntry = defineWidget<BirthdayArgs>({
  title: "Birthday by Sunrise",
  kind: "birthday-by-sunrise",
  parse: parseWith(showBirthdayBySunriseInput),
  /* A date or a number the library refuses is the widget's own NO SIGNAL. */
  load: () =>
    import("~/lib/birthday-by-sunrise-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderBirthdayBySunriseTemplate(idPrefix, args),
      mount: m.mountBirthdayBySunrise,
    })),
});

const banglaRuleSplitEntry = defineWidget<BanglaRuleSplitArgs>({
  title: "Bangla Rule Split",
  kind: "bangla-rule-split",
  parse: parseWith(showBanglaRuleSplitInput),
  /* A date is control text; one the library refuses is the widget's own NO SIGNAL. */
  load: () =>
    import("~/lib/bangla-rule-split-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderBanglaRuleSplitTemplate(idPrefix, args),
      mount: m.mountBanglaRuleSplit,
    })),
});

const oneDayThreeMonthNamesEntry = defineWidget<OneDayArgs>({
  title: "One Day, Three Readings",
  kind: "one-day-three-month-names",
  parse: parseWith(showOneDayThreeMonthNamesInput),
  /* A date is control text; one the library refuses is the widget's own NO SIGNAL. */
  load: () =>
    import("~/lib/one-day-three-month-names-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderOneDayThreeMonthNamesTemplate(idPrefix, args),
      mount: m.mountOneDayThreeMonthNames,
    })),
});

const bikramSambatDateCheckEntry = defineWidget<BikramSambatDateCheckArgs>({
  title: "Bikram Sambat Date Check",
  kind: "bikram-sambat-date-check",
  parse: parseWith(showBikramSambatDateCheckInput),
  /* A year, day or date is control text; what the library refuses is the widget's own NO SIGNAL. */
  load: () =>
    import("~/lib/bikram-sambat-date-check-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderBikramSambatDateCheckTemplate(idPrefix, args),
      mount: m.mountBikramSambatDateCheck,
    })),
});

const whenEachSolarMonthBeginsEntry = defineWidget<SolarStartsArgs>({
  title: "When Each Solar Month Begins",
  kind: "when-each-solar-month-begins",
  parse: parseWith(showWhenEachSolarMonthBeginsInput),
  load: () =>
    import("~/lib/when-each-solar-month-begins-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderWhenEachSolarMonthBeginsTemplate(idPrefix, args),
      mount: m.mountWhenEachSolarMonthBegins,
    })),
});

const indiaAndNepalDayByDayEntry = defineWidget<IndiaNepalArgs>({
  title: "India and Nepal, Day by Day",
  kind: "india-and-nepal-day-by-day",
  parse: parseWith(showIndiaAndNepalDayByDayInput),
  load: () =>
    import("~/lib/india-and-nepal-day-by-day-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderIndiaAndNepalDayByDayTemplate(idPrefix, args),
      mount: m.mountIndiaAndNepalDayByDay,
    })),
});

const pawukonCycleMapEntry = defineWidget<CycleMapArgs>({
  title: "Pawukon Cycle Map",
  kind: "pawukon-cycle-map",
  parse: parseWith(showPawukonCycleMapInput),
  /* The date is control text; one the library refuses is the widget's own NO SIGNAL. */
  load: () =>
    import("~/lib/pawukon-cycle-map-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderPawukonCycleMapTemplate(idPrefix, args),
      mount: m.mountPawukonCycleMap,
    })),
});

const galunganAcrossTheYearsEntry = defineWidget<PawukonDayArgs>({
  title: "Galungan Across the Years",
  kind: "galungan-across-the-years",
  parse: parseWith(showGalunganAcrossTheYearsInput),
  /* The first year is control text; one that is no integer is the widget's own NO SIGNAL. */
  load: () =>
    import("~/lib/galungan-across-the-years-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderGalunganAcrossTheYearsTemplate(idPrefix, args),
      mount: m.mountGalunganAcrossTheYears,
    })),
});

const tenWeeksSideBySideEntry = defineWidget<TenWeeksArgs>({
  title: "Ten Weeks Side by Side",
  kind: "ten-weeks-side-by-side",
  parse: parseWith(showTenWeeksSideBySideInput),
  /* The date is control text; a refused one is the widget's own NO SIGNAL. */
  load: () =>
    import("~/lib/ten-weeks-side-by-side-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderTenWeeksSideBySideTemplate(idPrefix, args),
      mount: m.mountTenWeeksSideBySide,
    })),
});

const balineseBirthdayEntry = defineWidget<BalineseBirthdayArgs>({
  title: "Balinese Birthday",
  kind: "balinese-birthday",
  parse: parseWith(showBalineseBirthdayInput),
  /* The dates are control text; refused ones are the widget's own NO SIGNAL. */
  load: () =>
    import("~/lib/balinese-birthday-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderBalineseBirthdayTemplate(idPrefix, args),
      mount: m.mountBalineseBirthday,
    })),
});

const printedBanglaDateCheckEntry = defineWidget<PrintedBanglaDateCheckArgs>({
  title: "Printed Bangla Date Check",
  kind: "printed-bangla-date-check",
  parse: parseWith(showPrintedBanglaDateCheckInput),
  /* The paper's values are control text; ones the library refuses are the widget's own answer. */
  load: () =>
    import("~/lib/printed-bangla-date-check-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderPrintedBanglaDateCheckTemplate(idPrefix, args),
      mount: m.mountPrintedBanglaDateCheck,
    })),
});

const printedNanakshahiDateCheckEntry =
  defineWidget<PrintedNanakshahiDateCheckArgs>({
    title: "Printed Nanakshahi Date Check",
    kind: "printed-nanakshahi-date-check",
    parse: parseWith(showPrintedNanakshahiDateCheckInput),
    /* The paper's values are control text; ones the library refuses are the widget's own answer. */
    load: () =>
      import("~/lib/printed-nanakshahi-date-check-mount").then((m) => ({
        renderTemplate: (idPrefix, args) =>
          m.renderPrintedNanakshahiDateCheckTemplate(idPrefix, args),
        mount: m.mountPrintedNanakshahiDateCheck,
      })),
  });

const nanakshahiDatesAcrossYearsEntry =
  defineWidget<NanakshahiDatesAcrossYearsArgs>({
    title: "Nanakshahi Dates Across Years",
    kind: "nanakshahi-dates-across-years",
    parse: parseWith(showNanakshahiDatesAcrossYearsInput),
    /* The year and day are control text; ones the library refuses are the widget's own NO SIGNAL. */
    load: () =>
      import("~/lib/nanakshahi-dates-across-years-mount").then((m) => ({
        renderTemplate: (idPrefix, args) =>
          m.renderNanakshahiDatesAcrossYearsTemplate(idPrefix, args),
        mount: m.mountNanakshahiDatesAcrossYears,
      })),
  });

const where29FebruaryGoesEntry = defineWidget<Where29FebruaryGoesArgs>({
  title: "Where 29 February Goes",
  kind: "where-29-february-goes",
  parse: parseWith(showWhere29FebruaryGoesInput),
  /* The year is control text; one the library refuses is the widget's own NO SIGNAL. */
  load: () =>
    import("~/lib/where-29-february-goes-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderWhere29FebruaryGoesTemplate(idPrefix, args),
      mount: m.mountWhere29FebruaryGoes,
    })),
});

const banglaAnniversaryEntry = defineWidget<BanglaAnniversaryDatesArgs>({
  title: "Bangla Anniversary Dates",
  kind: "bangla-anniversary-dates",
  parse: parseWith(showBanglaAnniversaryDatesInput),
  /* The year and day are control text; ones the library refuses are the widget's own NO SIGNAL. */
  load: () =>
    import("~/lib/bangla-anniversary-dates-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderBanglaAnniversaryDatesTemplate(idPrefix, args),
      mount: m.mountBanglaAnniversaryDates,
    })),
});

const mayaCorrelationSplitEntry = defineWidget<MayaCorrelationSplitArgs>({
  title: "Maya Correlation Split",
  kind: "maya-correlation-split",
  parse: parseWith(showMayaCorrelationSplitInput),
  /* A value and the two correlations are control text; ones the library refuses are the widget's own NO SIGNAL. */
  load: () =>
    import("~/lib/maya-correlation-split-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderMayaCorrelationSplitTemplate(idPrefix, args),
      mount: m.mountMayaCorrelationSplit,
    })),
});

const calendarRoundFinderEntry = defineWidget<CalendarRoundFinderArgs>({
  title: "Calendar Round Finder",
  kind: "calendar-round-finder",
  parse: parseWith(showCalendarRoundFinderInput),
  /* The pair, the date and the correlation are control text; ones the library refuses are the widget's own NO SIGNAL. */
  load: () =>
    import("~/lib/calendar-round-finder-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderCalendarRoundFinderTemplate(idPrefix, args),
      mount: m.mountCalendarRoundFinder,
    })),
});

const longCountOdometerEntry = defineWidget<LongCountOdometerArgs>({
  title: "Long Count Odometer",
  kind: "long-count-odometer",
  parse: parseWith(showLongCountOdometerInput),
  /* A Long Count and a correlation are control text; ones the library refuses are the widget's own NO SIGNAL. */
  load: () =>
    import("~/lib/long-count-odometer-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderLongCountOdometerTemplate(idPrefix, args),
      mount: m.mountLongCountOdometer,
    })),
});

const mayaTwinWheelsEntry = defineWidget<MayaTwinWheelsArgs>({
  title: "Maya Twin Wheels",
  kind: "maya-twin-wheels",
  parse: parseWith(showMayaTwinWheelsInput),
  /* An end date and a correlation are control text; ones the library refuses are the widget's own NO SIGNAL. */
  load: () =>
    import("~/lib/maya-twin-wheels-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderMayaTwinWheelsTemplate(idPrefix, args),
      mount: m.mountMayaTwinWheels,
    })),
});

const winter2033SplitEntry = defineWidget<Winter2033SplitArgs>({
  title: "Winter 2033 Split",
  kind: "winter-2033-split",
  parse: parseWith(showWinter2033SplitInput),
  /* A date or a lunar field is control text; what the library refuses is the widget's own readout. */
  load: () =>
    import("~/lib/winter-2033-split-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderWinter2033SplitTemplate(idPrefix, args),
      mount: m.mountWinter2033Split,
    })),
});

const rokuyoDayFinderEntry = defineWidget<RokuyoDayFinderArgs>({
  title: "Rokuyō Day Finder",
  kind: "rokuyo-day-finder",
  parse: parseWith(showRokuyoDayFinderInput),
  /* A year is control text; one that is no year is the widget's own NO SIGNAL. */
  load: () =>
    import("~/lib/rokuyo-day-finder-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderRokuyoDayFinderTemplate(idPrefix, args),
      mount: m.mountRokuyoDayFinder,
    })),
});

const rokuyoCalendarEntry = defineWidget<RokuyoCalendarArgs>({
  title: "Rokuyō Calendar",
  kind: "rokuyo-calendar",
  parse: parseWith(showRokuyoCalendarInput),
  /* A date is control text; what the library refuses is the widget's own NO SIGNAL. */
  load: () =>
    import("~/lib/rokuyo-calendar-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderRokuyoCalendarTemplate(idPrefix, args),
      mount: m.mountRokuyoCalendar,
    })),
});

const sameLunarDayEntry = defineWidget<SameLunarDayArgs>({
  title: "Same Lunar Day Every Month",
  kind: "same-lunar-day",
  parse: parseWith(showSameLunarDayInput),
  load: () =>
    import("~/lib/same-lunar-day-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderSameLunarDayTemplate(idPrefix, args),
      mount: m.mountSameLunarDay,
    })),
});

const losarAndTsagaanSarEntry = defineWidget<LosarArgs>({
  title: "Losar and Tsagaan Sar",
  kind: "losar-and-tsagaan-sar",
  parse: parseWith(showLosarAndTsagaanSarInput),
  load: () =>
    import("~/lib/losar-and-tsagaan-sar-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderLosarAndTsagaanSarTemplate(idPrefix, args),
      mount: m.mountLosarAndTsagaanSar,
    })),
});

const almanacYearGridEntry = defineWidget<AlmanacYearGridArgs>({
  title: "Almanac Year Grid",
  kind: "almanac-year-grid",
  parse: parseWith(showAlmanacYearGridInput),
  load: () =>
    import("~/lib/almanac-year-grid-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderAlmanacYearGridTemplate(idPrefix, args),
      mount: m.mountAlmanacYearGrid,
    })),
});

const crescentMonthStartsEntry = defineWidget<CrescentMonthStartsArgs>({
  title: "Crescent Month Starts",
  kind: "crescent-month-starts",
  parse: parseWith(showCrescentMonthStartsInput),
  load: () =>
    import("~/lib/crescent-month-starts-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderCrescentMonthStartsTemplate(idPrefix, args),
      mount: m.mountCrescentMonthStarts,
    })),
});

const crescentThresholdMapEntry = defineWidget<CrescentThresholdMapArgs>({
  title: "Crescent Threshold Map",
  kind: "crescent-threshold-map",
  parse: parseWith(showCrescentThresholdMapInput),
  load: () =>
    import("~/lib/crescent-threshold-map-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderCrescentThresholdMapTemplate(idPrefix, args),
      mount: m.mountCrescentThresholdMap,
    })),
});

const announcedMonthStartEntry = defineWidget<AnnouncedMonthStartArgs>({
  title: "Announced Month Start",
  kind: "announced-month-start",
  parse: parseWith(showAnnouncedMonthStartInput),
  load: () =>
    import("~/lib/announced-month-start-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderAnnouncedMonthStartTemplate(idPrefix, args),
      mount: m.mountAnnouncedMonthStart,
    })),
});

const ramadanAcrossYearsEntry = defineWidget<RamadanAcrossYearsArgs>({
  title: "Ramadan Across Years",
  kind: "ramadan-across-years",
  parse: parseWith(showRamadanAcrossYearsInput),
  load: () =>
    import("~/lib/ramadan-across-years-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderRamadanAcrossYearsTemplate(idPrefix, args),
      mount: m.mountRamadanAcrossYears,
    })),
});

const expiryEntry = defineWidget<ExpiryArgs>({
  title: "Expiry calculator",
  kind: "expiry",
  parse: parseWith(showExpiryCalculatorInput),
  /* Every argument is a control value, and a length or a start the library refuses is this
     widget's own `no result`. */
  load: () =>
    import("~/lib/expiry-calculator-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderExpiryCalculatorTemplate(idPrefix, args),
      mount: m.mountExpiryCalculator,
    })),
});

const databaseReaderEntry = defineWidget<DatabaseTimestampReaderArgs>({
  title: "Database timestamp reader",
  kind: "dbstamp",
  parse: parseWith(showDatabaseTimestampReaderInput),
  /* Every value is a control value, and one the library refuses is this widget's own NO SIGNAL.
     The hook refuses only a form id the reader does not have, which would open on nothing, and a
     session zone this runtime cannot read. */
  load: () =>
    import("~/lib/database-timestamp-reader-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderDatabaseTimestampReaderTemplate(idPrefix, args),
      mount: m.mountDatabaseTimestampReader,
    })),
  validate: async ({ form, zone }) => {
    if (form !== undefined && formOf(form) === undefined) {
      return `${form} isn't a form the database timestamp reader has.`;
    }
    return zone ? checkZones([zone]) : null;
  },
});

const plannerEntry = defineWidget<ZonePlannerArgs>({
  title: "Zone planner",
  kind: "planner",
  parse: parseWith(showZonePlannerInput),
  /* Seeded after mount, like the globe: the template is the planner's chrome,
     and the pinned zones, the time and every value follow at mount. The template
     is the light half (no polyfill, no coordinate table); the wiring loads with
     the mount. */
  load: () =>
    import("~/lib/zone-planner-mount").then((m) => ({
      renderTemplate: (idPrefix) => m.renderZonePlannerTemplate({ idPrefix }),
      mount: m.mountZonePlanner,
    })),
  /* Zones the browser knows, and ones the planner can place: it pins only zones
     with a coordinate, so a valid id without one would be dropped silently. The
     time is a UTC instant, the only form the planner reads. */
  validate: async ({ zones: pinned, time }) => {
    const zones = pinned ?? [];
    const unknown = await checkZones(zones);
    if (unknown) return unknown;
    const [{ COORDINATES_BY_ID }, { convertUtcToUnix }] = await Promise.all([
      import("~/lib/globe-zones"),
      import("@northguild/gmt/utc/convert"),
    ]);
    const unplaceable = zones.filter((zone) => !COORDINATES_BY_ID.has(zone));
    if (unplaceable.length > 0) {
      return `The planner can't place these zones: ${unplaceable.join(", ")}.`;
    }
    if (
      time !== undefined &&
      convertUtcToUnix(time, { epochUnit: "milliseconds" }) === null
    ) {
      return `${time} isn't a UTC instant ending in Z, the form the planner reads.`;
    }
    return null;
  },
});

const javaneseMonthStartsEntry = defineWidget<JavaneseMonthStartsArgs>({
  title: "Javanese Month Starts",
  kind: "javanese-month-starts",
  parse: parseWith(showJavaneseMonthStartsInput),
  load: () =>
    import("~/lib/javanese-month-starts-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderJavaneseMonthStartsTemplate(idPrefix, args),
      mount: m.mountJavaneseMonthStarts,
    })),
});

const eightYearWinduEntry = defineWidget<EightYearWinduArgs>({
  title: "The Eight-Year Windu",
  kind: "eight-year-windu",
  parse: parseWith(showEightYearWinduInput),
  /* The year is control text; a refused one is the widget's own NO SIGNAL. */
  load: () =>
    import("~/lib/eight-year-windu-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderEightYearWinduTemplate(idPrefix, args),
      mount: m.mountEightYearWindu,
    })),
});

const wetonWheelEntry = defineWidget<WetonWheelArgs>({
  title: "Weton Wheel",
  kind: "weton-wheel",
  parse: parseWith(showWetonWheelInput),
  /* The dates are control text; refused ones are the widget's own NO SIGNAL. */
  load: () =>
    import("~/lib/weton-wheel-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderWetonWheelTemplate(idPrefix, args),
      mount: m.mountWetonWheel,
    })),
});

const oneDayTwoKurupEntry = defineWidget<TwoKurupArgs>({
  title: "One Day, Two Kurup",
  kind: "one-day-two-kurup",
  parse: parseWith(showOneDayTwoKurupInput),
  /* The date is control text; a refused one is the widget's own NO SIGNAL. */
  load: () =>
    import("~/lib/one-day-two-kurup-mount").then((m) => ({
      renderTemplate: (idPrefix, args) =>
        m.renderOneDayTwoKurupTemplate(idPrefix, args),
      mount: m.mountOneDayTwoKurup,
    })),
});

export const WIDGET_REGISTRY: Record<string, AnyWidgetEntry | undefined> = {
  showGlobe: globeEntry,
  showConverterBench: converterEntry,
  showIntervalVisualizer: intervalEntry,
  showDstInspector: dstEntry,
  showDwellLedger: dwellEntry,
  showFreeTimeLedger: freeTimeEntry,
  showBillingDeadlines: billingEntry,
  showDeliveryScheduler: deliveryEntry,
  showConnectionChecker: connectionEntry,
  showTimetableReader: timetableEntry,
  showCrossingClock: crossingEntry,
  showCutoffStack: cutoffStackEntry,
  showCutoffRuler: cutoffRulerEntry,
  showCutoffCountdown: cutoffCountdownEntry,
  showPunctualityBoard: punctualityEntry,
  showEtaDrift: etaDriftEntry,
  showDepartureBoard: departureEntry,
  showZonePlanner: plannerEntry,
  showDtmDecoder: dtmEntry,
  showHl7TimestampReader: hl7Entry,
  showX12TimeReader: x12TimeEntry,
  showDemurrageClock: demurrageEntry,
  showBlDateStamp: blDateEntry,
  showEpcisEventReader: epcisEntry,
  showJourneySplit: journeyEntry,
  showGnssWeekDecoder: gnssWeekEntry,
  showSatelliteClockConverter: satClockEntry,
  showGnssRolloverChecker: rolloverEntry,
  showLeapSecondTimeline: leapLineEntry,
  showElapsedVsClock: elapsedEntry,
  showStoredTimeAudit: storedAuditEntry,
  showHolidayRuleBuilder: holidayBuilderEntry,
  showObservanceComparator: observanceEntry,
  showMovingFeasts: movingFeastsEntry,
  showCanadaClockChange: canadaClockEntry,
  showDurationParserBench: durationBenchEntry,
  showIdTimestampDecoder: idDecoderEntry,
  showColumnTimestampBridge: columnBridgeEntry,
  showMoroccoClockChange: moroccoClockEntry,
  showCronInAZone: cronZoneEntry,
  showLeapDayBirthday: leapDayEntry,
  showExpiryCalculator: expiryEntry,
  showDatabaseTimestampReader: databaseReaderEntry,
  showTai64nLogReader: tai64nEntry,
  showFixTimestampReader: fixTimestampEntry,
  showSsimDateReader: ssimEntry,
  showReportTimeResolver: reportTimeEntry,
  showFhirDateChecker: fhirEntry,
  showSwiftValueDateReader: swiftDateEntry,
  showGtfsTimeReader: gtfsTimeEntry,
  showGtfsServiceDayClock: gtfsServiceDayEntry,
  showGtfsTripBoard: gtfsTripBoardEntry,
  showPtpClockConverter: ptpClockEntry,
  showScheduleChecker: scheduleCheckerEntry,
  showOpeningHoursBoard: openingHoursBoardEntry,
  showLunarNewYearFinder: lunarNewYearEntry,
  showCalendarConverter: calendarConverterEntry,
  showLunarBirthday: lunarBirthdayEntry,
  showCalendricalConverter: calendricalConverterEntry,
  showCalendricalBench: calendricalBenchEntry,
  showCalendarLagRuler: calendarLagRulerEntry,
  showFixedFeastFinder: fixedFeastFinderEntry,
  showNineteenDayYear: nineteenDayYearEntry,
  showTwinBirthdaysFinder: twinBirthdaysFinderEntry,
  showSunsetDaySwitch: sunsetDaySwitchEntry,
  showLunarCalendarsCompared: lunarCalendarsComparedEntry,
  showLunarAnniversaryDates: lunarAnniversaryDatesEntry,
  showLunarWallCalendar: lunarWallCalendarEntry,
  showNewYearInsideTagu: newYearInsideTaguEntry,
  showWatatYearMap: watatYearMapEntry,
  showWaxingAndWaningDates: waxingAndWaningDatesEntry,
  showSkippedAndRepeatedDays: skippedAndRepeatedDaysEntry,
  showLentWindow: lentWindowEntry,
  showMayaCorrelationSplit: mayaCorrelationSplitEntry,
  showCalendarRoundFinder: calendarRoundFinderEntry,
  showLongCountOdometer: longCountOdometerEntry,
  showMayaTwinWheels: mayaTwinWheelsEntry,
  showWinter2033Split: winter2033SplitEntry,
  showRokuyoDayFinder: rokuyoDayFinderEntry,
  showRokuyoCalendar: rokuyoCalendarEntry,
  showHolyDayAcrossThreeCalendars: holyDayEntry,
  showFourMoonDaysPlanner: moonDaysEntry,
  showBuddhistYearCheck: buddhistYearEntry,
  showSameLunarDay: sameLunarDayEntry,
  showLosarAndTsagaanSar: losarAndTsagaanSarEntry,
  showAlmanacYearGrid: almanacYearGridEntry,
  showBanglaRuleSplit: banglaRuleSplitEntry,
  showOneFestivalThreeDates: oneFestivalThreeDatesEntry,
  showDaysBeforeNewYear: daysBeforeNewYearEntry,
  showBirthdayBySunrise: birthdayBySunriseEntry,
  showOneDayThreeMonthNames: oneDayThreeMonthNamesEntry,
  showBikramSambatDateCheck: bikramSambatDateCheckEntry,
  showWhenEachSolarMonthBegins: whenEachSolarMonthBeginsEntry,
  showIndiaAndNepalDayByDay: indiaAndNepalDayByDayEntry,
  showPrintedBanglaDateCheck: printedBanglaDateCheckEntry,
  showPrintedNanakshahiDateCheck: printedNanakshahiDateCheckEntry,
  showBanglaAnniversaryDates: banglaAnniversaryEntry,
  showNanakshahiDatesAcrossYears: nanakshahiDatesAcrossYearsEntry,
  showWhere29FebruaryGoes: where29FebruaryGoesEntry,
  showCrescentMonthStarts: crescentMonthStartsEntry,
  showAnnouncedMonthStart: announcedMonthStartEntry,
  showCrescentThresholdMap: crescentThresholdMapEntry,
  showRamadanAcrossYears: ramadanAcrossYearsEntry,
  showUsSunshineProtectionAct: sunshineActEntry,
  showTerrestrialTimeStack: ttStackEntry,
  showJulianDayCounter: julianDayCounterEntry,
  showDoublePrecisionMeter: doublePrecisionMeterEntry,
  showCcsdsTimeCodeDecoder: ccsdsTimeCodeDecoderEntry,
  showCodeBDayRuler: codeBDayRulerEntry,
  showPawukonCycleMap: pawukonCycleMapEntry,
  showGalunganAcrossTheYears: galunganAcrossTheYearsEntry,
  showTenWeeksSideBySide: tenWeeksSideBySideEntry,
  showBalineseBirthday: balineseBirthdayEntry,
  showJavaneseMonthStarts: javaneseMonthStartsEntry,
  showEightYearWindu: eightYearWinduEntry,
  showWetonWheel: wetonWheelEntry,
  showOneDayTwoKurup: oneDayTwoKurupEntry,
};

/** Whether a streamed tool part names a widget this build actually has. */
export function isRegisteredWidget(toolName: string): boolean {
  return Object.hasOwn(WIDGET_REGISTRY, toolName);
}

/** JSON with object keys sorted, so two equal argument objects built in a
 * different key order compare equal. */
function canonical(value: unknown): string {
  return JSON.stringify(value, (_key, v: unknown) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(
          Object.entries(v as Record<string, unknown>).sort(([a], [b]) =>
            a < b ? -1 : a > b ? 1 : 0,
          ),
        )
      : v,
  );
}

/**
 * Whether the rail already shows this widget with these arguments.
 *
 * A starter pill seeds its widget on click; when the model then calls the same
 * tool with the same arguments, remounting would throw away anything the
 * reader has done with it in the meantime.
 */
export function isSameWidget(
  current: { entry: AnyWidgetEntry; args: unknown } | null,
  entry: AnyWidgetEntry,
  args: unknown,
): boolean {
  return (
    current !== null &&
    current.entry === entry &&
    canonical(current.args) === canonical(args)
  );
}

export type ResolvedWidget =
  | { ok: true; entry: AnyWidgetEntry; args: unknown }
  | { ok: false; reason: string };

/**
 * The single dispatch point: tool name plus raw input in, a mountable entry or
 * a reason out. Never throws.
 */
export function resolveWidget(
  toolName: string,
  input: unknown,
): ResolvedWidget {
  if (!Object.hasOwn(WIDGET_REGISTRY, toolName)) {
    return {
      ok: false,
      reason: "Dox asked for a widget this build doesn't have.",
    };
  }
  const entry = WIDGET_REGISTRY[toolName];
  if (!entry) {
    return {
      ok: false,
      reason: "Dox asked for a widget this build doesn't have.",
    };
  }

  const parsed = entry.parse(input);
  if (!parsed.ok) return { ok: false, reason: parsed.reason };

  return { ok: true, entry, args: parsed.args };
}
