/**
 * DOX-C3b (#139) — the Worker half of the widget tools.
 *
 * The schemas and names live in `src/lib/dox-tools.ts`, shared with the client.
 * This file adds the one thing the browser must never carry: an `execute`.
 *
 * ## Why these have an `execute` at all
 *
 * The instinct for generative UI is an *execute-less* tool — the model emits a
 * call, the client renders a widget from `part.input`, and nothing runs on the
 * server. That breaks, and not on the happy path: it breaks on the reader's
 * **second** question.
 *
 * Verified against `ai@7.0.95` rather than reasoned about (see
 * `tools.test.ts`, which pins it). Running an assistant turn carrying a
 * tool part back through `convertToModelMessages`:
 *
 *     execute-less (state "input-available")
 *       → user[text] | assistant[text, tool-call]
 *
 *     with execute  (state "output-available")
 *       → user[text] | assistant[text, tool-call] | tool[tool-result]
 *
 * The first is a `functionCall` with no `functionResponse` — history Gemini
 * rejects. The reader sees a widget mount perfectly, asks a follow-up, and gets
 * an opaque mid-stream failure whose cause is one turn upstream.
 *
 * So each tool gets an `execute` that does **no I/O and no model call**. It
 * validates its input and returns a small object. An answer that came with
 * text ends after that one step, so the tool costs no extra upstream request
 * and no extra quota — which matters against a shared free-tier pool. Only a
 * tool call with no text earns a second step, for the prose (see
 * `WIDGET_THEN_PROSE` in brains.ts).
 *
 * The widget is still rendered entirely on the client, from `part.input`. This
 * output is for the model's benefit, not the reader's: it tells the next turn
 * that a globe for Tokyo has already been shown, and it gives a hallucinated
 * zone somewhere to be reported that is better than a red box in the rail.
 *
 * **The client never trusts this.** `widget-registry.ts` re-validates every
 * input before mounting. This is advice to the model; that is the boundary.
 */
import { isValidTimeZone } from "@northguild/gmt/zoned/validate";
import { getDstTransitions } from "@northguild/gmt/zoned/get";
import { localTimeFacts } from "./local-time-facts";
import { z } from "zod";
import { tool, type InferUITools, type UIDataTypes, type UIMessage } from "ai";
import {
  DOX_TOOL_DOCS,
  ENABLED_TOOL_NAMES,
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
  showDtmDecoderInput,
  showHl7TimestampReaderInput,
  showEpcisEventReaderInput,
  showElapsedVsClockInput,
  showGnssRolloverCheckerInput,
  showGnssWeekDecoderInput,
  showLeapSecondTimelineInput,
  showSatelliteClockConverterInput,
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
  showLunarNewYearFinderInput,
  showCalendarConverterInput,
  showLunarBirthdayInput,
  showCalendarLagRulerInput,
  showFixedFeastFinderInput,
  showNineteenDayYearInput,
  showMayaCorrelationSplitInput,
  showCalendarRoundFinderInput,
  showLongCountOdometerInput,
  showMayaTwinWheelsInput,
  showWinter2033SplitInput,
  showRokuyoDayFinderInput,
  showRokuyoCalendarInput,
  showTwinBirthdaysFinderInput,
  showSunsetDaySwitchInput,
  showLunarCalendarsComparedInput,
  showLunarAnniversaryDatesInput,
  showLunarWallCalendarInput,
  showNewYearInsideTaguInput,
  showWatatYearMapInput,
  showWaxingAndWaningDatesInput,
  showSkippedAndRepeatedDaysInput,
  showSameLunarDayInput,
  showLosarAndTsagaanSarInput,
  showAlmanacYearGridInput,
  showFourMoonDaysPlannerInput,
  showBuddhistYearCheckInput,
  showLentWindowInput,
  showCrescentMonthStartsInput,
  showAnnouncedMonthStartInput,
  showRamadanAcrossYearsInput,
  showCrescentThresholdMapInput,
  showHolyDayAcrossThreeCalendarsInput,
  showBanglaRuleSplitInput,
  showOneDayThreeMonthNamesInput,
  showBikramSambatDateCheckInput,
  showWhenEachSolarMonthBeginsInput,
  showIndiaAndNepalDayByDayInput,
  showOneFestivalThreeDatesInput,
  showDaysBeforeNewYearInput,
  showBirthdayBySunriseInput,
  showPrintedBanglaDateCheckInput,
  showPrintedNanakshahiDateCheckInput,
  showNanakshahiDatesAcrossYearsInput,
  showWhere29FebruaryGoesInput,
  showBanglaAnniversaryDatesInput,
  showCalendricalBenchInput,
  showCalendricalConverterInput,
  showUsSunshineProtectionActInput,
  showTerrestrialTimeStackInput,
  showStoredTimeAuditInput,
  showHolidayRuleBuilderInput,
  showObservanceComparatorInput,
  showMovingFeastsInput,
  showDurationParserBenchInput,
  showX12TimeReaderInput,
  showDstInspectorInput,
  showDwellLedgerInput,
  showEtaDriftInput,
  showFreeTimeLedgerInput,
  showGlobeInput,
  showIntervalVisualizerInput,
  showJourneySplitInput,
  showPunctualityBoardInput,
  showTimetableReaderInput,
  showZonePlannerInput,
  columnBridgeProblems,
  databaseFormProblems,
  cronZoneProblems,
  idDecoderProblems,
  showPawukonCycleMapInput,
  showGalunganAcrossTheYearsInput,
  showTenWeeksSideBySideInput,
  showBalineseBirthdayInput,
  showJavaneseMonthStartsInput,
  showEightYearWinduInput,
  showWetonWheelInput,
  showOneDayTwoKurupInput,
} from "../src/lib/dox-tools";
import canadaZones from "../src/lib/canada-zones.json";
import moroccoZones from "../src/lib/morocco-region-zones.json";
import usZones from "../src/lib/us-region-zones.json";
import { STATE_CODES } from "../src/data/sunshine-protection-act-proposals";

/**
 * The DST inspector's call as the model makes it: the widget's own arguments plus the wall time
 * the reader asked about. The widget never sees `local` (the browser parses the call with the
 * shared schema, which drops it); only this server step reads it, to ask the library whether the
 * time exists (`local-time-facts.ts`).
 */
const dstInspectorCall = showDstInspectorInput.extend({
  local: z
    .string()
    .min(10)
    .max(32)
    .regex(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/,
      "must be a zoneless ISO date-time, e.g. 2027-03-28T03:30:00",
    )
    .optional(),
});

/**
 * What the chat is told about `local` and about calling this tool first, added to the shared doc
 * only here: the page tool and the widget have no such argument, so their text must not carry it
 * (`webmcp/tools/dst-inspector.ts` builds its description from the shared doc).
 */
const DST_CALL_FIRST =
  ", or sends a question or a coding request that names a wall-clock time on a date in a zone, even when it does not mention a clock change. Whether a zone skips or repeats a time depends on its own rules for that year, which you cannot know from memory, so call this tool FIRST, with no text before it, and write the answer from its result";
const DST_LOCAL_ARG =
  "local (the wall time asked about, as a zoneless ISO date-time such as 2027-03-28T03:30:00; the result says whether that time exists, happens twice or happens once, and gives the instants), ";

/**
 * A tool's doc as the chat prompt prints it: the shared doc, plus the chat-only pieces above for
 * the DST inspector. Every other tool is returned as it is.
 */
export function chatDocFor<
  T extends { name: string; when: string; args: string },
>(doc: T): T {
  if (doc.name !== "showDstInspector") return doc;
  return {
    ...doc,
    when: `${doc.when}${DST_CALL_FIRST}`,
    args: doc.args.replace("year (1900-2100), ", (m) => `${m}${DST_LOCAL_ARG}`),
  };
}

const docFor = (name: string) =>
  DOX_TOOL_DOCS.find((d) => d.name === name)?.purpose ?? name;

/** The zones in a call that this runtime cannot resolve. Empty is the good case. */
function unknownZones(zones: readonly string[]): string[] {
  return zones.filter((zone) => !isValidTimeZone(zone));
}

function accept(widget: string) {
  return { ok: true as const, widget };
}

function reject(widget: string, note: string) {
  return { ok: false as const, widget, note };
}

/**
 * Tools with a server-side `execute` attached, for `streamText`.
 *
 * A function rather than a constant so the Worker builds them per request —
 * they close over nothing today, but a tool that ever needs request context
 * should not require restructuring this.
 *
 * @param names Which tools to return, from `ENABLED_TOOL_NAMES`. Production
 *   passes the set `select-tools.ts` chose for the question; the default (every
 *   enabled tool) serves tests. A name outside `ENABLED_TOOL_NAMES` would offer
 *   a widget the panel cannot show, so `chat-handler.test.ts` asserts the
 *   offered set is always a subset of it.
 */
export function buildWorkerTools(
  names: readonly string[] = ENABLED_TOOL_NAMES,
) {
  const all = {
    showGlobe: tool({
      description: docFor("showGlobe"),
      inputSchema: showGlobeInput,
      execute: ({ zone }) =>
        isValidTimeZone(zone)
          ? accept("globe")
          : reject(
              "globe",
              `"${zone}" is not an IANA time zone this runtime knows. Say so plainly rather than inventing one.`,
            ),
    }),

    showDstInspector: tool({
      description: docFor("showDstInspector"),
      inputSchema: dstInspectorCall,
      execute: ({ zone, year, local }) => {
        if (!isValidTimeZone(zone)) {
          return reject(
            "dst-inspector",
            `"${zone}" is not an IANA time zone this runtime knows.`,
          );
        }
        const transitions = getDstTransitions(zone, year);
        const check =
          local === undefined ? undefined : localTimeFacts(local, zone);
        return {
          ...accept("dst-inspector"),
          /* The library's own answer, for the model to read before it writes.
             `transitions` is empty for a zone with no clock change that year. */
          transitions,
          ...(local === undefined
            ? {}
            : {
                check: check ?? {
                  kind: "unreadable" as const,
                  facts: [
                    `The library could not place ${local} in ${zone}; say so rather than guessing.`,
                  ],
                },
              }),
        };
      },
    }),

    showIntervalVisualizer: tool({
      description: docFor("showIntervalVisualizer"),
      inputSchema: showIntervalVisualizerInput,
      // No zone arguments to check; the widget validates its own date-times and
      // renders an inline error rather than throwing.
      execute: () => accept("interval-visualizer"),
    }),

    showConverterBench: tool({
      description: docFor("showConverterBench"),
      inputSchema: showConverterBenchInput,
      execute: ({ from, to }) => {
        const unknown = unknownZones([from, to]);
        return unknown.length > 0
          ? reject(
              "converter-bench",
              `not IANA time zones this runtime knows: ${unknown.join(", ")}.`,
            )
          : accept("converter-bench");
      },
    }),

    showDwellLedger: tool({
      description: docFor("showDwellLedger"),
      inputSchema: showDwellLedgerInput,
      execute: ({ zone, compareZone }) => {
        const unknown = unknownZones(
          compareZone === undefined ? [zone] : [zone, compareZone],
        );
        return unknown.length > 0
          ? reject(
              "dwell-ledger",
              `not IANA time zones this runtime knows: ${unknown.join(", ")}.`,
            )
          : accept("dwell-ledger");
      },
    }),

    showFreeTimeLedger: tool({
      description: docFor("showFreeTimeLedger"),
      inputSchema: showFreeTimeLedgerInput,
      execute: ({ zone }) =>
        isValidTimeZone(zone)
          ? accept("free-time-ledger")
          : reject(
              "free-time-ledger",
              `"${zone}" is not an IANA time zone this runtime knows.`,
            ),
    }),

    // No zones to check — every argument is a date or a window. An invalid
    // date is the widget's sentinel to show, not something this runtime can
    // reject in advance.
    showBillingDeadlines: tool({
      description: docFor("showBillingDeadlines"),
      inputSchema: showBillingDeadlinesInput,
      execute: () => accept("billing-deadlines"),
    }),

    showDeliveryScheduler: tool({
      description: docFor("showDeliveryScheduler"),
      inputSchema: showDeliverySchedulerInput,
      execute: ({ legs, startTimeZone }) => {
        const unknown = unknownZones([
          ...(Array.isArray(legs) ? legs.map((l) => l.timeZone) : []),
          ...(startTimeZone ? [startTimeZone] : []),
        ]);
        return unknown.length > 0
          ? reject(
              "delivery-scheduler",
              `not IANA time zones this runtime knows: ${unknown.join(", ")}.`,
            )
          : accept("delivery-scheduler");
      },
    }),

    showConnectionChecker: tool({
      description: docFor("showConnectionChecker"),
      inputSchema: showConnectionCheckerInput,
      execute: ({ portZone, onwardZone }) => {
        const unknown = unknownZones(
          onwardZone ? [portZone, onwardZone] : [portZone],
        );
        return unknown.length > 0
          ? reject(
              "connection-checker",
              `not IANA time zones this runtime knows: ${unknown.join(", ")}.`,
            )
          : accept("connection-checker");
      },
    }),

    showTimetableReader: tool({
      description: docFor("showTimetableReader"),
      inputSchema: showTimetableReaderInput,
      execute: ({ startTimeZone, timeZone }) => {
        const unknown = unknownZones([startTimeZone, timeZone]);
        return unknown.length > 0
          ? reject(
              "timetable-reader",
              `not IANA time zones this runtime knows: ${unknown.join(", ")}.`,
            )
          : accept("timetable-reader");
      },
    }),

    showCrossingClock: tool({
      description: docFor("showCrossingClock"),
      inputSchema: showCrossingClockInput,
      execute: ({ targetZone }) =>
        isValidTimeZone(targetZone)
          ? accept("crossing-clock")
          : reject(
              "crossing-clock",
              `"${targetZone}" is not an IANA time zone this runtime knows.`,
            ),
    }),

    showCutoffStack: tool({
      description: docFor("showCutoffStack"),
      inputSchema: showCutoffStackInput,
      execute: ({ timeZone }) => {
        const unknown = unknownZones([timeZone]);
        return unknown.length > 0
          ? reject(
              "cutoff-stack",
              `not IANA time zones this runtime knows: ${unknown.join(", ")}.`,
            )
          : accept("cutoff-stack");
      },
    }),

    showCutoffRuler: tool({
      description: docFor("showCutoffRuler"),
      inputSchema: showCutoffRulerInput,
      execute: ({ timeZone }) => {
        const unknown = unknownZones([timeZone]);
        return unknown.length > 0
          ? reject(
              "cutoff-ruler",
              `not IANA time zones this runtime knows: ${unknown.join(", ")}.`,
            )
          : accept("cutoff-ruler");
      },
    }),

    showCutoffCountdown: tool({
      description: docFor("showCutoffCountdown"),
      inputSchema: showCutoffCountdownInput,
      execute: ({ timeZone }) => {
        const unknown = unknownZones([timeZone]);
        return unknown.length > 0
          ? reject(
              "cutoff-countdown",
              `not IANA time zones this runtime knows: ${unknown.join(", ")}.`,
            )
          : accept("cutoff-countdown");
      },
    }),

    // Every argument is a time or a duration. An invalid one is the widget's
    // sentinel to show, not something this runtime can reject in advance.
    showPunctualityBoard: tool({
      description: docFor("showPunctualityBoard"),
      inputSchema: showPunctualityBoardInput,
      execute: () => accept("punctuality-board"),
    }),

    showEtaDrift: tool({
      description: docFor("showEtaDrift"),
      inputSchema: showEtaDriftInput,
      execute: () => accept("eta-drift"),
    }),

    // Every zone is a pinned clock. `time` is a UTC instant; the client checks it
    // and the zones against the planner's own coordinate table.
    showZonePlanner: tool({
      description: docFor("showZonePlanner"),
      inputSchema: showZonePlannerInput,
      execute: ({ zones }) => {
        const unknown = unknownZones(Array.isArray(zones) ? zones : []);
        return unknown.length > 0
          ? reject(
              "zone-planner",
              `not IANA time zones this runtime knows: ${unknown.join(", ")}.`,
            )
          : accept("zone-planner");
      },
    }),

    // The one zone is the onward leg's destination, and it is optional.
    showDepartureBoard: tool({
      description: docFor("showDepartureBoard"),
      inputSchema: showDepartureBoardInput,
      execute: ({ onwardZone }) => {
        const unknown = unknownZones(onwardZone ? [onwardZone] : []);
        return unknown.length > 0
          ? reject(
              "departure-board",
              `not IANA time zones this runtime knows: ${unknown.join(", ")}.`,
            )
          : accept("departure-board");
      },
    }),

    // The zones are the ones the reader named, to read an offsetless value in.
    showDtmDecoder: tool({
      description: docFor("showDtmDecoder"),
      inputSchema: showDtmDecoderInput,
      execute: ({ zone1, zone2, zone3, zone4 }) => {
        const unknown = unknownZones(
          [zone1, zone2, zone3, zone4].filter((z): z is string => Boolean(z)),
        );
        return unknown.length > 0
          ? reject(
              "dtm-decoder",
              `not IANA time zones this runtime knows: ${unknown.join(", ")}.`,
            )
          : accept("dtm-decoder");
      },
    }),

    // The zones are the ones the reader named, to read a value with no offset in.
    showHl7TimestampReader: tool({
      description: docFor("showHl7TimestampReader"),
      inputSchema: showHl7TimestampReaderInput,
      execute: ({ zone1, zone2, zone3, zone4 }) => {
        const unknown = unknownZones(
          [zone1, zone2, zone3, zone4].filter((z): z is string => Boolean(z)),
        );
        return unknown.length > 0
          ? reject(
              "hl7-timestamp-reader",
              `not IANA time zones this runtime knows: ${unknown.join(", ")}.`,
            )
          : accept("hl7-timestamp-reader");
      },
    }),

    // The zones are the ones the reader named, to read a local time in.
    showX12TimeReader: tool({
      description: docFor("showX12TimeReader"),
      inputSchema: showX12TimeReaderInput,
      execute: ({ zone, zone2, zone3, zone4 }) => {
        const unknown = unknownZones(
          [zone, zone2, zone3, zone4].filter((z): z is string => Boolean(z)),
        );
        return unknown.length > 0
          ? reject(
              "x12-time-reader",
              `not IANA time zones this runtime knows: ${unknown.join(", ")}.`,
            )
          : accept("x12-time-reader");
      },
    }),

    // The terminal's zone is a display zone the reader named; the events and the
    // options are the widget's to read, and a value the library refuses is its
    // sentinel to show.
    showDemurrageClock: tool({
      description: docFor("showDemurrageClock"),
      inputSchema: showDemurrageClockInput,
      execute: ({ zone }) => {
        const unknown = unknownZones(zone ? [zone] : []);
        return unknown.length > 0
          ? reject(
              "demurrage-clock",
              `not IANA time zones this runtime knows: ${unknown.join(", ")}.`,
            )
          : accept("demurrage-clock");
      },
    }),

    // The place is a zone id or a UTC offset, and a place the library does not
    // read is the widget's own NO SIGNAL, with its reason. Nothing is refused
    // here for a zone: this tool shows what an unreadable one does.
    showBlDateStamp: tool({
      description: docFor("showBlDateStamp"),
      inputSchema: showBlDateStampInput,
      execute: () => accept("bl-date-stamp"),
    }),

    // A value the library does not read is the widget's own NO SIGNAL, with its
    // reason. Nothing is refused here: this tool shows what a missing offset,
    // a `Z` and a time with no seconds do.
    showEpcisEventReader: tool({
      description: docFor("showEpcisEventReader"),
      inputSchema: showEpcisEventReaderInput,
      execute: () => accept("epcis-event-reader"),
    }),

    // The Delivery Scheduler's legs, so the same zone check: a zone that is not
    // a real one is refused here, and any other value the library does not read
    // is the widget's own NO SIGNAL, with its reason.
    showJourneySplit: tool({
      description: docFor("showJourneySplit"),
      inputSchema: showJourneySplitInput,
      execute: ({ legs, startTimeZone }) => {
        const unknown = unknownZones([
          ...(Array.isArray(legs) ? legs.map((l) => l.timeZone) : []),
          ...(startTimeZone ? [startTimeZone] : []),
        ]);
        return unknown.length > 0
          ? reject(
              "journey-split",
              `not IANA time zones this runtime knows: ${unknown.join(", ")}.`,
            )
          : accept("journey-split");
      },
    }),

    // The five GNSS and leap-second tools take instants, counters and eras, not
    // zones. A value the library does not read is the widget's own NO SIGNAL,
    // with its reason, so nothing is refused here.
    showGnssWeekDecoder: tool({
      description: docFor("showGnssWeekDecoder"),
      inputSchema: showGnssWeekDecoderInput,
      execute: () => accept("gnss-week-decoder"),
    }),
    showSatelliteClockConverter: tool({
      description: docFor("showSatelliteClockConverter"),
      inputSchema: showSatelliteClockConverterInput,
      execute: () => accept("satellite-clock-converter"),
    }),
    showGnssRolloverChecker: tool({
      description: docFor("showGnssRolloverChecker"),
      inputSchema: showGnssRolloverCheckerInput,
      execute: () => accept("gnss-rollover-checker"),
    }),
    showLeapSecondTimeline: tool({
      description: docFor("showLeapSecondTimeline"),
      inputSchema: showLeapSecondTimelineInput,
      execute: () => accept("leap-second-timeline"),
    }),
    showElapsedVsClock: tool({
      description: docFor("showElapsedVsClock"),
      inputSchema: showElapsedVsClockInput,
      execute: () => accept("elapsed-vs-clock"),
    }),
    showStoredTimeAudit: tool({
      description: docFor("showStoredTimeAudit"),
      inputSchema: showStoredTimeAuditInput,
      execute: () => accept("stored-time-audit"),
    }),
    // A rule the library does not read is a row's own NO SIGNAL, with its reason, so
    // only the zone is refused here, as the registry's `validate` does.
    showHolidayRuleBuilder: tool({
      description: docFor("showHolidayRuleBuilder"),
      inputSchema: showHolidayRuleBuilderInput,
      execute: ({ zone }) => {
        const unknown = unknownZones(zone ? [zone] : []);
        return unknown.length > 0
          ? reject(
              "holiday-rule-builder",
              `not IANA time zones this runtime knows: ${unknown.join(", ")}.`,
            )
          : accept("holiday-rule-builder");
      },
    }),
    showObservanceComparator: tool({
      description: docFor("showObservanceComparator"),
      inputSchema: showObservanceComparatorInput,
      execute: () => accept("observance-comparator"),
    }),
    showMovingFeasts: tool({
      description: docFor("showMovingFeasts"),
      inputSchema: showMovingFeastsInput,
      execute: () => accept("moving-feasts"),
    }),
    showCanadaClockChange: tool({
      description: docFor("showCanadaClockChange"),
      inputSchema: showCanadaClockChangeInput,
      // The checker pins only the zones in its own list; anything else would open unpinned.
      execute: ({ zone }) =>
        zone === undefined || canadaZones.zones.includes(zone)
          ? accept("canada-clock-change")
          : reject(
              "canada-clock-change",
              `"${zone}" is not one of the zones the checker lists. Call it again without a zone, or say so plainly.`,
            ),
    }),
    showDurationParserBench: tool({
      description: docFor("showDurationParserBench"),
      inputSchema: showDurationParserBenchInput,
      execute: () => accept("duration-parser-bench"),
    }),
    // An identifier no decoder reads is the widget's own NO SIGNAL, so only the
    // shape of the call is checked: a non-blank identifier and a Snowflake layout
    // of whole numbers.
    showIdTimestampDecoder: tool({
      description: docFor("showIdTimestampDecoder"),
      inputSchema: showIdTimestampDecoderInput,
      execute: (input) => {
        const problems = idDecoderProblems(input);
        return problems.length > 0
          ? reject("id-timestamp-decoder", problems.join(" "))
          : accept("id-timestamp-decoder");
      },
    }),
    // Zones are checked like every zone tool. A value no converter can store is a
    // card's own NO SIGNAL, but a zone, a unit, a form or a stored field the
    // widget cannot read would be dropped silently, so those are refused here.
    showColumnTimestampBridge: tool({
      description: docFor("showColumnTimestampBridge"),
      inputSchema: showColumnTimestampBridgeInput,
      execute: (input) => {
        const zone = (input as { zone?: unknown }).zone;
        const unknown = unknownZones(
          typeof zone === "string" && zone !== "" ? [zone] : [],
        );
        if (unknown.length > 0) {
          return reject(
            "column-timestamp-bridge",
            `not IANA time zones this runtime knows: ${unknown.join(", ")}.`,
          );
        }
        const problems = columnBridgeProblems(input as Record<string, unknown>);
        return problems.length > 0
          ? reject("column-timestamp-bridge", problems.join(" "))
          : accept("column-timestamp-bridge");
      },
    }),
    showMoroccoClockChange: tool({
      description: docFor("showMoroccoClockChange"),
      inputSchema: showMoroccoClockChangeInput,
      // The checker pins only the zones in its own list; anything else would open unpinned.
      execute: ({ zone }) =>
        zone === undefined || moroccoZones.zones.includes(zone)
          ? accept("morocco-clock-change")
          : reject(
              "morocco-clock-change",
              `"${zone}" is not one of the zones the checker lists. Call it again without a zone, or say so plainly.`,
            ),
    }),
    // The problems check comes first, so a missing year is named before a zone is
    // looked up. The cron grammar is never checked: a line the library refuses is
    // the widget's NO SIGNAL to show, not a failed call.
    showCronInAZone: tool({
      description: docFor("showCronInAZone"),
      inputSchema: showCronInAZoneInput,
      execute: (input) => {
        const v = input as Record<string, unknown>;
        const problems = cronZoneProblems(v);
        if (problems.length > 0) {
          return reject("cron-in-a-zone", problems.join(" "));
        }
        const zone = v["zone"];
        const unknown = typeof zone === "string" ? unknownZones([zone]) : [];
        return unknown.length > 0
          ? reject(
              "cron-in-a-zone",
              `not IANA time zones this runtime knows: ${unknown.join(", ")}.`,
            )
          : accept("cron-in-a-zone");
      },
    }),
    // The schema is the whole check: a date, a year or a locale the library
    // refuses is the widget's NO SIGNAL to show, not a failed call.
    showLeapDayBirthday: tool({
      description: docFor("showLeapDayBirthday"),
      inputSchema: showLeapDayBirthdayInput,
      execute: () => accept("leap-day-birthday"),
    }),
    // The schema is the whole check: an amount, a unit or a start the library
    // refuses is the widget's `no result` to show, not a failed call.
    showExpiryCalculator: tool({
      description: docFor("showExpiryCalculator"),
      inputSchema: showExpiryCalculatorInput,
      execute: () => accept("expiry-calculator"),
    }),
    // A contradiction is refused before a zone is looked up. The values themselves are never
    // checked: one the library refuses is the widget's NO SIGNAL to show.
    showDatabaseTimestampReader: tool({
      description: docFor("showDatabaseTimestampReader"),
      inputSchema: showDatabaseTimestampReaderInput,
      execute: (input) => {
        const problems = databaseFormProblems(input as Record<string, unknown>);
        if (problems.length > 0) {
          return reject("database-timestamp-reader", problems.join(" "));
        }
        // A blank zone is no zone: the reader then shows the wall-time call alone.
        const zone = input.zone ?? "";
        const unknown = zone.trim() !== "" ? unknownZones([zone]) : [];
        return unknown.length > 0
          ? reject(
              "database-timestamp-reader",
              `not IANA time zones this runtime knows: ${unknown.join(", ")}.`,
            )
          : accept("database-timestamp-reader");
      },
    }),
    showTai64nLogReader: tool({
      description: docFor("showTai64nLogReader"),
      inputSchema: showTai64nLogReaderInput,
      execute: () => accept("tai64n-log-reader"),
    }),
    showFixTimestampReader: tool({
      description: docFor("showFixTimestampReader"),
      inputSchema: showFixTimestampReaderInput,
      execute: () => accept("fix-timestamp-reader"),
    }),
    showFhirDateChecker: tool({
      description: docFor("showFhirDateChecker"),
      inputSchema: showFhirDateCheckerInput,
      execute: () => accept("fhir-date-checker"),
    }),
    showSsimDateReader: tool({
      description: docFor("showSsimDateReader"),
      inputSchema: showSsimDateReaderInput,
      execute: () => accept("ssim-date-reader"),
    }),
    showReportTimeResolver: tool({
      description: docFor("showReportTimeResolver"),
      inputSchema: showReportTimeResolverInput,
      execute: () => accept("report-time-resolver"),
    }),
    showSwiftValueDateReader: tool({
      description: docFor("showSwiftValueDateReader"),
      inputSchema: showSwiftValueDateReaderInput,
      execute: () => accept("swift-value-date-reader"),
    }),
    showGtfsTimeReader: tool({
      description: docFor("showGtfsTimeReader"),
      inputSchema: showGtfsTimeReaderInput,
      execute: () => accept("gtfs-time-reader"),
    }),
    showGtfsServiceDayClock: tool({
      description: docFor("showGtfsServiceDayClock"),
      inputSchema: showGtfsServiceDayClockInput,
      execute: () => accept("gtfs-service-day-clock"),
    }),
    showGtfsTripBoard: tool({
      description: docFor("showGtfsTripBoard"),
      inputSchema: showGtfsTripBoardInput,
      execute: () => accept("gtfs-trip-board"),
    }),
    showPtpClockConverter: tool({
      description: docFor("showPtpClockConverter"),
      inputSchema: showPtpClockConverterInput,
      execute: () => accept("ptp-clock-converter"),
    }),
    showScheduleChecker: tool({
      description: docFor("showScheduleChecker"),
      inputSchema: showScheduleCheckerInput,
      execute: () => accept("operating-schedule-checker"),
    }),
    showOpeningHoursBoard: tool({
      description: docFor("showOpeningHoursBoard"),
      inputSchema: showOpeningHoursBoardInput,
      execute: () => accept("opening-hours-board"),
    }),
    showLunarNewYearFinder: tool({
      description: docFor("showLunarNewYearFinder"),
      inputSchema: showLunarNewYearFinderInput,
      execute: () => accept("lunar-new-year-finder"),
    }),
    showCalendarConverter: tool({
      description: docFor("showCalendarConverter"),
      inputSchema: showCalendarConverterInput,
      execute: () => accept("calendar-converter"),
    }),
    showLunarBirthday: tool({
      description: docFor("showLunarBirthday"),
      inputSchema: showLunarBirthdayInput,
      execute: () => accept("lunar-birthday"),
    }),
    showCalendricalConverter: tool({
      description: docFor("showCalendricalConverter"),
      inputSchema: showCalendricalConverterInput,
      execute: () => accept("calendrical-converter"),
    }),
    showCalendricalBench: tool({
      description: docFor("showCalendricalBench"),
      inputSchema: showCalendricalBenchInput,
      execute: () => accept("calendrical-bench"),
    }),
    showCalendarLagRuler: tool({
      description: docFor("showCalendarLagRuler"),
      inputSchema: showCalendarLagRulerInput,
      execute: () => accept("calendar-lag-ruler"),
    }),
    showFixedFeastFinder: tool({
      description: docFor("showFixedFeastFinder"),
      inputSchema: showFixedFeastFinderInput,
      execute: () => accept("fixed-feast-finder"),
    }),
    showNineteenDayYear: tool({
      description: docFor("showNineteenDayYear"),
      inputSchema: showNineteenDayYearInput,
      execute: () => accept("nineteen-day-year"),
    }),
    showTwinBirthdaysFinder: tool({
      description: docFor("showTwinBirthdaysFinder"),
      inputSchema: showTwinBirthdaysFinderInput,
      execute: () => accept("twin-birthdays-finder"),
    }),
    showSunsetDaySwitch: tool({
      description: docFor("showSunsetDaySwitch"),
      inputSchema: showSunsetDaySwitchInput,
      execute: () => accept("sunset-day-switch"),
    }),
    showLunarCalendarsCompared: tool({
      description: docFor("showLunarCalendarsCompared"),
      inputSchema: showLunarCalendarsComparedInput,
      execute: () => accept("lunar-calendars-compared"),
    }),
    showLunarAnniversaryDates: tool({
      description: docFor("showLunarAnniversaryDates"),
      inputSchema: showLunarAnniversaryDatesInput,
      execute: () => accept("lunar-anniversary-dates"),
    }),
    showLunarWallCalendar: tool({
      description: docFor("showLunarWallCalendar"),
      inputSchema: showLunarWallCalendarInput,
      execute: () => accept("lunar-wall-calendar"),
    }),
    showNewYearInsideTagu: tool({
      description: docFor("showNewYearInsideTagu"),
      inputSchema: showNewYearInsideTaguInput,
      execute: () => accept("new-year-inside-tagu"),
    }),
    showWatatYearMap: tool({
      description: docFor("showWatatYearMap"),
      inputSchema: showWatatYearMapInput,
      execute: () => accept("watat-year-map"),
    }),
    showSkippedAndRepeatedDays: tool({
      description: docFor("showSkippedAndRepeatedDays"),
      inputSchema: showSkippedAndRepeatedDaysInput,
      execute: () => accept("skipped-and-repeated-days"),
    }),
    showSameLunarDay: tool({
      description: docFor("showSameLunarDay"),
      inputSchema: showSameLunarDayInput,
      execute: () => accept("same-lunar-day"),
    }),
    showLosarAndTsagaanSar: tool({
      description: docFor("showLosarAndTsagaanSar"),
      inputSchema: showLosarAndTsagaanSarInput,
      execute: () => accept("losar-and-tsagaan-sar"),
    }),
    showAlmanacYearGrid: tool({
      description: docFor("showAlmanacYearGrid"),
      inputSchema: showAlmanacYearGridInput,
      execute: () => accept("almanac-year-grid"),
    }),
    showFourMoonDaysPlanner: tool({
      description: docFor("showFourMoonDaysPlanner"),
      inputSchema: showFourMoonDaysPlannerInput,
      execute: () => accept("four-moon-days-planner"),
    }),
    showBuddhistYearCheck: tool({
      description: docFor("showBuddhistYearCheck"),
      inputSchema: showBuddhistYearCheckInput,
      execute: () => accept("buddhist-year-check"),
    }),
    showWaxingAndWaningDates: tool({
      description: docFor("showWaxingAndWaningDates"),
      inputSchema: showWaxingAndWaningDatesInput,
      execute: () => accept("waxing-and-waning-dates"),
    }),
    showAnnouncedMonthStart: tool({
      description: docFor("showAnnouncedMonthStart"),
      inputSchema: showAnnouncedMonthStartInput,
      execute: () => accept("announced-month-start"),
    }),
    showRamadanAcrossYears: tool({
      description: docFor("showRamadanAcrossYears"),
      inputSchema: showRamadanAcrossYearsInput,
      execute: () => accept("ramadan-across-years"),
    }),
    showCrescentThresholdMap: tool({
      description: docFor("showCrescentThresholdMap"),
      inputSchema: showCrescentThresholdMapInput,
      execute: () => accept("crescent-threshold-map"),
    }),
    showCrescentMonthStarts: tool({
      description: docFor("showCrescentMonthStarts"),
      inputSchema: showCrescentMonthStartsInput,
      execute: () => accept("crescent-month-starts"),
    }),
    showLentWindow: tool({
      description: docFor("showLentWindow"),
      inputSchema: showLentWindowInput,
      execute: () => accept("lent-window"),
    }),
    showMayaCorrelationSplit: tool({
      description: docFor("showMayaCorrelationSplit"),
      inputSchema: showMayaCorrelationSplitInput,
      execute: () => accept("maya-correlation-split"),
    }),
    showCalendarRoundFinder: tool({
      description: docFor("showCalendarRoundFinder"),
      inputSchema: showCalendarRoundFinderInput,
      execute: () => accept("calendar-round-finder"),
    }),
    showLongCountOdometer: tool({
      description: docFor("showLongCountOdometer"),
      inputSchema: showLongCountOdometerInput,
      execute: () => accept("long-count-odometer"),
    }),
    showMayaTwinWheels: tool({
      description: docFor("showMayaTwinWheels"),
      inputSchema: showMayaTwinWheelsInput,
      execute: () => accept("maya-twin-wheels"),
    }),
    showWinter2033Split: tool({
      description: docFor("showWinter2033Split"),
      inputSchema: showWinter2033SplitInput,
      execute: () => accept("winter-2033-split"),
    }),
    showRokuyoDayFinder: tool({
      description: docFor("showRokuyoDayFinder"),
      inputSchema: showRokuyoDayFinderInput,
      execute: () => accept("rokuyo-day-finder"),
    }),
    showRokuyoCalendar: tool({
      description: docFor("showRokuyoCalendar"),
      inputSchema: showRokuyoCalendarInput,
      execute: () => accept("rokuyo-calendar"),
    }),
    showBanglaRuleSplit: tool({
      description: docFor("showBanglaRuleSplit"),
      inputSchema: showBanglaRuleSplitInput,
      execute: () => accept("bangla-rule-split"),
    }),
    showOneDayThreeMonthNames: tool({
      description: docFor("showOneDayThreeMonthNames"),
      inputSchema: showOneDayThreeMonthNamesInput,
      execute: () => accept("one-day-three-month-names"),
    }),
    showBikramSambatDateCheck: tool({
      description: docFor("showBikramSambatDateCheck"),
      inputSchema: showBikramSambatDateCheckInput,
      execute: () => accept("bikram-sambat-date-check"),
    }),
    showWhenEachSolarMonthBegins: tool({
      description: docFor("showWhenEachSolarMonthBegins"),
      inputSchema: showWhenEachSolarMonthBeginsInput,
      execute: () => accept("when-each-solar-month-begins"),
    }),
    showOneFestivalThreeDates: tool({
      description: docFor("showOneFestivalThreeDates"),
      inputSchema: showOneFestivalThreeDatesInput,
      execute: () => accept("one-festival-three-dates"),
    }),
    showDaysBeforeNewYear: tool({
      description: docFor("showDaysBeforeNewYear"),
      inputSchema: showDaysBeforeNewYearInput,
      execute: () => accept("days-before-new-year"),
    }),
    showBirthdayBySunrise: tool({
      description: docFor("showBirthdayBySunrise"),
      inputSchema: showBirthdayBySunriseInput,
      execute: () => accept("birthday-by-sunrise"),
    }),
    showIndiaAndNepalDayByDay: tool({
      description: docFor("showIndiaAndNepalDayByDay"),
      inputSchema: showIndiaAndNepalDayByDayInput,
      execute: () => accept("india-and-nepal-day-by-day"),
    }),
    showPawukonCycleMap: tool({
      description: docFor("showPawukonCycleMap"),
      inputSchema: showPawukonCycleMapInput,
      execute: () => accept("pawukon-cycle-map"),
    }),
    showGalunganAcrossTheYears: tool({
      description: docFor("showGalunganAcrossTheYears"),
      inputSchema: showGalunganAcrossTheYearsInput,
      execute: () => accept("galungan-across-the-years"),
    }),
    showTenWeeksSideBySide: tool({
      description: docFor("showTenWeeksSideBySide"),
      inputSchema: showTenWeeksSideBySideInput,
      execute: () => accept("ten-weeks-side-by-side"),
    }),
    showBalineseBirthday: tool({
      description: docFor("showBalineseBirthday"),
      inputSchema: showBalineseBirthdayInput,
      execute: () => accept("balinese-birthday"),
    }),
    showJavaneseMonthStarts: tool({
      description: docFor("showJavaneseMonthStarts"),
      inputSchema: showJavaneseMonthStartsInput,
      execute: () => accept("javanese-month-starts"),
    }),
    showEightYearWindu: tool({
      description: docFor("showEightYearWindu"),
      inputSchema: showEightYearWinduInput,
      execute: () => accept("eight-year-windu"),
    }),
    showWetonWheel: tool({
      description: docFor("showWetonWheel"),
      inputSchema: showWetonWheelInput,
      execute: () => accept("weton-wheel"),
    }),
    showOneDayTwoKurup: tool({
      description: docFor("showOneDayTwoKurup"),
      inputSchema: showOneDayTwoKurupInput,
      execute: () => accept("one-day-two-kurup"),
    }),
    showPrintedBanglaDateCheck: tool({
      description: docFor("showPrintedBanglaDateCheck"),
      inputSchema: showPrintedBanglaDateCheckInput,
      execute: () => accept("printed-bangla-date-check"),
    }),
    showPrintedNanakshahiDateCheck: tool({
      description: docFor("showPrintedNanakshahiDateCheck"),
      inputSchema: showPrintedNanakshahiDateCheckInput,
      execute: () => accept("printed-nanakshahi-date-check"),
    }),
    showWhere29FebruaryGoes: tool({
      description: docFor("showWhere29FebruaryGoes"),
      inputSchema: showWhere29FebruaryGoesInput,
      execute: () => accept("where-29-february-goes"),
    }),
    showNanakshahiDatesAcrossYears: tool({
      description: docFor("showNanakshahiDatesAcrossYears"),
      inputSchema: showNanakshahiDatesAcrossYearsInput,
      execute: () => accept("nanakshahi-dates-across-years"),
    }),
    showBanglaAnniversaryDates: tool({
      description: docFor("showBanglaAnniversaryDates"),
      inputSchema: showBanglaAnniversaryDatesInput,
      execute: () => accept("bangla-anniversary-dates"),
    }),
    showHolyDayAcrossThreeCalendars: tool({
      description: docFor("showHolyDayAcrossThreeCalendars"),
      inputSchema: showHolyDayAcrossThreeCalendarsInput,
      execute: () => accept("holy-day-across-three-calendars"),
    }),
    showTerrestrialTimeStack: tool({
      description: docFor("showTerrestrialTimeStack"),
      inputSchema: showTerrestrialTimeStackInput,
      execute: () => accept("terrestrial-time-stack"),
    }),
    showJulianDayCounter: tool({
      description: docFor("showJulianDayCounter"),
      inputSchema: showJulianDayCounterInput,
      execute: () => accept("julian-day-counter"),
    }),
    showDoublePrecisionMeter: tool({
      description: docFor("showDoublePrecisionMeter"),
      inputSchema: showDoublePrecisionMeterInput,
      execute: () => accept("double-precision-meter"),
    }),
    showCcsdsTimeCodeDecoder: tool({
      description: docFor("showCcsdsTimeCodeDecoder"),
      inputSchema: showCcsdsTimeCodeDecoderInput,
      execute: () => accept("ccsds-time-code-decoder"),
    }),
    showCodeBDayRuler: tool({
      description: docFor("showCodeBDayRuler"),
      inputSchema: showCodeBDayRulerInput,
      execute: () => accept("code-b-day-ruler"),
    }),
    showUsSunshineProtectionAct: tool({
      description: docFor("showUsSunshineProtectionAct"),
      inputSchema: showUsSunshineProtectionActInput,
      // The page pins only the places in its own lists; anything else would open unpinned.
      execute: ({ view }) => {
        const place = view.kind === "today" ? view.zone : view.state;
        const listed =
          place === undefined ||
          (view.kind === "today"
            ? usZones.zones.includes(place)
            : STATE_CODES.includes(place));
        return listed
          ? accept("sunshine-protection-act")
          : reject(
              "sunshine-protection-act",
              `"${place}" is not one of the places the page lists. Call it again without one, or say so plainly.`,
            );
      },
    }),
  };

  return Object.fromEntries(
    Object.entries(all).filter(([name]) => names.includes(name)),
  ) as Partial<typeof all>;
}

export type DoxTools = ReturnType<typeof buildWorkerTools>;

/**
 * A `UIMessage` that knows about Dox's tools.
 *
 * Without this the SDK's `tools` options degrade to `Tool<unknown, unknown>`
 * and reject a real tool set — `safeValidateUIMessages` keys its `tools` option
 * on the message type's inferred tools, so the message type has to carry them.
 */
export type DoxUIMessage = UIMessage<
  never,
  UIDataTypes,
  InferUITools<DoxTools>
>;
