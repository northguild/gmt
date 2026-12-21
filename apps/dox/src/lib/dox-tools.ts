/**
 * DOX-C3b (#139) — the tools Dox may call to answer with a live widget instead
 * of only prose.
 *
 * Shared deliberately between the Worker and the browser. The Worker passes
 * these to `streamText`; the chat rail validates a streamed tool call against
 * the *same* schemas before mounting anything. One definition, so the two can
 * never disagree about what a valid call looks like.
 *
 * The schemas, the names and the prompt copy live in `dox-tool-schemas.ts`,
 * which imports no `ai`, so the WebMCP tool modules can share them without
 * the chat's SDK. This module re-exports all of it and adds `DOX_TOOLS`.
 *
 * Client-safe: this module imports only `ai` and `zod`, both of which the chat
 * island already bundles. It must not reach `scripts/` — see
 * `client-graph.test.ts`.
 */
import { type FlexibleSchema, tool } from "ai";
import {
  DOX_TOOL_DOCS,
  type DoxToolName,
  showBillingDeadlinesInput,
  showBlDateStampInput,
  showCanadaClockChangeInput,
  showCcsdsTimeCodeDecoderInput,
  showCodeBDayRulerInput,
  showColumnTimestampBridgeInput,
  showConnectionCheckerInput,
  showConverterBenchInput,
  showCronInAZoneInput,
  showCrossingClockInput,
  showCutoffCountdownInput,
  showCutoffRulerInput,
  showCutoffStackInput,
  showDatabaseTimestampReaderInput,
  showDeliverySchedulerInput,
  showDemurrageClockInput,
  showDepartureBoardInput,
  showDoublePrecisionMeterInput,
  showDstInspectorInput,
  showDtmDecoderInput,
  showDurationParserBenchInput,
  showDwellLedgerInput,
  showElapsedVsClockInput,
  showEpcisEventReaderInput,
  showEtaDriftInput,
  showExpiryCalculatorInput,
  showFhirDateCheckerInput,
  showFixTimestampReaderInput,
  showFreeTimeLedgerInput,
  showGlobeInput,
  showGnssRolloverCheckerInput,
  showGnssWeekDecoderInput,
  showGtfsServiceDayClockInput,
  showGtfsTimeReaderInput,
  showGtfsTripBoardInput,
  showHl7TimestampReaderInput,
  showHolidayRuleBuilderInput,
  showIdTimestampDecoderInput,
  showIntervalVisualizerInput,
  showJourneySplitInput,
  showJulianDayCounterInput,
  showLeapDayBirthdayInput,
  showLeapSecondTimelineInput,
  showMoroccoClockChangeInput,
  showMovingFeastsInput,
  showObservanceComparatorInput,
  showPtpClockConverterInput,
  showScheduleCheckerInput,
  showOpeningHoursBoardInput,
  showLunarNewYearFinderInput,
  showCalendarConverterInput,
  showLunarBirthdayInput,
  showCalendarLagRulerInput,
  showFixedFeastFinderInput,
  showNineteenDayYearInput,
  showTwinBirthdaysFinderInput,
  showSunsetDaySwitchInput,
  showLunarCalendarsComparedInput,
  showLunarAnniversaryDatesInput,
  showLunarWallCalendarInput,
  showCalendricalBenchInput,
  showCalendricalConverterInput,
  showPunctualityBoardInput,
  showReportTimeResolverInput,
  showSatelliteClockConverterInput,
  showSsimDateReaderInput,
  showStoredTimeAuditInput,
  showSwiftValueDateReaderInput,
  showTai64nLogReaderInput,
  showTerrestrialTimeStackInput,
  showTimetableReaderInput,
  showUsSunshineProtectionActInput,
  showX12TimeReaderInput,
  showZonePlannerInput,
} from "./dox-tool-schemas";

export * from "./dox-tool-schemas";

/** A tool described by the purpose of `DOX_TOOL_DOCS[index]`. */
function docTool<INPUT>(index: number, inputSchema: FlexibleSchema<INPUT>) {
  return tool({ description: DOX_TOOL_DOCS[index].purpose, inputSchema });
}

/**
 * Tool definitions without `execute` — the Worker attaches one (see
 * `worker/tools.ts`). Exported for the client, which needs the schemas and the
 * names but must never carry server behaviour.
 */
export const DOX_TOOLS = {
  showGlobe: docTool(0, showGlobeInput),
  showDstInspector: docTool(1, showDstInspectorInput),
  showIntervalVisualizer: docTool(2, showIntervalVisualizerInput),
  showConverterBench: docTool(3, showConverterBenchInput),
  showDwellLedger: docTool(4, showDwellLedgerInput),
  showFreeTimeLedger: docTool(5, showFreeTimeLedgerInput),
  showBillingDeadlines: docTool(6, showBillingDeadlinesInput),
  showDeliveryScheduler: docTool(7, showDeliverySchedulerInput),
  showConnectionChecker: docTool(8, showConnectionCheckerInput),
  showTimetableReader: docTool(9, showTimetableReaderInput),
  showCrossingClock: docTool(10, showCrossingClockInput),
  showCutoffStack: docTool(11, showCutoffStackInput),
  showCutoffRuler: docTool(12, showCutoffRulerInput),
  showCutoffCountdown: docTool(13, showCutoffCountdownInput),
  showPunctualityBoard: docTool(14, showPunctualityBoardInput),
  showEtaDrift: docTool(15, showEtaDriftInput),
  showDepartureBoard: docTool(16, showDepartureBoardInput),
  showZonePlanner: docTool(17, showZonePlannerInput),
  showDtmDecoder: docTool(18, showDtmDecoderInput),
  showX12TimeReader: docTool(19, showX12TimeReaderInput),
  showDemurrageClock: docTool(20, showDemurrageClockInput),
  showBlDateStamp: docTool(21, showBlDateStampInput),
  showEpcisEventReader: docTool(22, showEpcisEventReaderInput),
  showJourneySplit: docTool(23, showJourneySplitInput),
  showGnssWeekDecoder: docTool(24, showGnssWeekDecoderInput),
  showSatelliteClockConverter: docTool(25, showSatelliteClockConverterInput),
  showGnssRolloverChecker: docTool(26, showGnssRolloverCheckerInput),
  showLeapSecondTimeline: docTool(27, showLeapSecondTimelineInput),
  showElapsedVsClock: docTool(28, showElapsedVsClockInput),
  showStoredTimeAudit: docTool(29, showStoredTimeAuditInput),
  showHolidayRuleBuilder: docTool(30, showHolidayRuleBuilderInput),
  showObservanceComparator: docTool(31, showObservanceComparatorInput),
  showMovingFeasts: docTool(32, showMovingFeastsInput),
  showCanadaClockChange: docTool(33, showCanadaClockChangeInput),
  showDurationParserBench: docTool(34, showDurationParserBenchInput),
  showIdTimestampDecoder: docTool(35, showIdTimestampDecoderInput),
  showColumnTimestampBridge: docTool(36, showColumnTimestampBridgeInput),
  showMoroccoClockChange: docTool(37, showMoroccoClockChangeInput),
  showCronInAZone: docTool(38, showCronInAZoneInput),
  showLeapDayBirthday: docTool(39, showLeapDayBirthdayInput),
  showExpiryCalculator: docTool(40, showExpiryCalculatorInput),
  showDatabaseTimestampReader: docTool(41, showDatabaseTimestampReaderInput),
  showTai64nLogReader: docTool(42, showTai64nLogReaderInput),
  showTerrestrialTimeStack: docTool(43, showTerrestrialTimeStackInput),
  showFixTimestampReader: docTool(44, showFixTimestampReaderInput),
  showHl7TimestampReader: docTool(45, showHl7TimestampReaderInput),
  showSsimDateReader: docTool(46, showSsimDateReaderInput),
  showReportTimeResolver: docTool(47, showReportTimeResolverInput),
  showJulianDayCounter: docTool(48, showJulianDayCounterInput),
  showDoublePrecisionMeter: docTool(49, showDoublePrecisionMeterInput),
  showCcsdsTimeCodeDecoder: docTool(50, showCcsdsTimeCodeDecoderInput),
  showCodeBDayRuler: docTool(51, showCodeBDayRulerInput),
  showFhirDateChecker: docTool(52, showFhirDateCheckerInput),
  showSwiftValueDateReader: docTool(53, showSwiftValueDateReaderInput),
  showGtfsTimeReader: docTool(54, showGtfsTimeReaderInput),
  showUsSunshineProtectionAct: docTool(55, showUsSunshineProtectionActInput),
  showGtfsServiceDayClock: docTool(56, showGtfsServiceDayClockInput),
  showGtfsTripBoard: docTool(58, showGtfsTripBoardInput),
  showPtpClockConverter: docTool(57, showPtpClockConverterInput),
  showScheduleChecker: docTool(59, showScheduleCheckerInput),
  showOpeningHoursBoard: docTool(60, showOpeningHoursBoardInput),
  showLunarNewYearFinder: docTool(61, showLunarNewYearFinderInput),
  showCalendarConverter: docTool(62, showCalendarConverterInput),
  showLunarBirthday: docTool(63, showLunarBirthdayInput),
  showCalendricalConverter: docTool(64, showCalendricalConverterInput),
  showCalendricalBench: docTool(65, showCalendricalBenchInput),
  showCalendarLagRuler: docTool(66, showCalendarLagRulerInput),
  showFixedFeastFinder: docTool(67, showFixedFeastFinderInput),
  showNineteenDayYear: docTool(68, showNineteenDayYearInput),
  showTwinBirthdaysFinder: docTool(69, showTwinBirthdaysFinderInput),
  showSunsetDaySwitch: docTool(70, showSunsetDaySwitchInput),
  showLunarCalendarsCompared: docTool(71, showLunarCalendarsComparedInput),
  showLunarAnniversaryDates: docTool(72, showLunarAnniversaryDatesInput),
  showLunarWallCalendar: docTool(73, showLunarWallCalendarInput),
} as const;

/** Every tool name, in the order `DOX_TOOLS` lists them. */
export const DOX_TOOL_NAMES = Object.keys(DOX_TOOLS) as DoxToolName[];
