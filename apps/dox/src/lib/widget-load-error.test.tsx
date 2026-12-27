/**
 * @vitest-environment jsdom
 *
 * A widget whose library cannot load must say so. Every mount used to catch
 * that failure and return an inert handle, leaving controls that looked live
 * and did nothing; nothing tested the path, so nothing noticed. Here each
 * library-backed mount meets a `GMT_MODULES` whose every import rejects.
 */
import { canadaTense, moroccoTense } from "./clock-change-tense.fixture";
import { installJsdomShims } from "~/test/jsdom-shims";
import { within } from "@testing-library/dom";
import { setHtml, type SafeHtml } from "~/widgets/builders";
import { GMT_MODULES } from "./gmt-modules";
import {
  mountBillingDeadlines,
  renderBillingDeadlinesTemplate,
} from "./billing-deadlines-mount";
import {
  mountConnectionChecker,
  renderConnectionCheckerTemplate,
} from "./connection-checker-mount";
import {
  mountConverterBench,
  renderConverterTemplate,
} from "./converter-bench-mount";
import {
  mountDeliveryScheduler,
  renderDeliverySchedulerTemplate,
} from "./delivery-scheduler-mount";
import { mountDstInspector, renderDstTemplate } from "./dst-inspector-mount";
import {
  mountTimetableReader,
  renderTimetableReaderTemplate,
} from "./timetable-reader-mount";
import {
  mountCrossingClock,
  renderCrossingClockTemplate,
} from "./crossing-clock-mount";
import {
  mountCutoffStack,
  renderCutoffStackTemplate,
} from "./cutoff-stack-mount";
import {
  mountCutoffRuler,
  renderCutoffRulerTemplate,
} from "./cutoff-ruler-mount";
import {
  mountCutoffCountdown,
  renderCutoffCountdownTemplate,
} from "./cutoff-countdown-mount";
import {
  mountPunctualityBoard,
  renderPunctualityBoardTemplate,
} from "./punctuality-board-mount";
import { mountEtaDrift, renderEtaDriftTemplate } from "./eta-drift-mount";
import {
  mountDepartureBoard,
  renderDepartureBoardTemplate,
} from "./departure-board-mount";
import { mountDtmDecoder, renderDtmDecoderTemplate } from "./dtm-decoder-mount";
import {
  mountFhirDateChecker,
  renderFhirDateCheckerTemplate,
} from "./fhir-date-checker-mount";
import {
  mountHl7TimestampReader,
  renderHl7TimestampReaderTemplate,
} from "./hl7-timestamp-reader-mount";
import {
  mountBlDateStamp,
  renderBlDateStampTemplate,
} from "./bl-date-stamp-mount";
import {
  mountDemurrageClock,
  renderDemurrageClockTemplate,
} from "./demurrage-clock-mount";
import {
  mountEpcisEventReader,
  renderEpcisEventReaderTemplate,
} from "./epcis-event-reader-mount";
import {
  mountJourneySplit,
  renderJourneySplitTemplate,
} from "./journey-split-mount";
import {
  mountX12TimeReader,
  renderX12TimeReaderTemplate,
} from "./x12-time-reader-mount";
import {
  mountDwellLedger,
  renderDwellLedgerTemplate,
} from "./dwell-ledger-mount";
import {
  mountFreeTimeLedger,
  renderFreeTimeLedgerTemplate,
} from "./free-time-ledger-mount";
import {
  mountIntervalVisualizer,
  renderIntervalTemplate,
} from "./interval-visualizer-mount";
import { showUnavailable, WidgetLoadError, type MountFn } from "./widget-mount";
import {
  mountGnssWeekDecoder,
  renderGnssWeekDecoderTemplate,
} from "./gnss-week-decoder-mount";
import {
  mountSatelliteClockConverter,
  renderSatelliteClockConverterTemplate,
} from "./satellite-clock-converter-mount";
import {
  mountGnssRolloverChecker,
  renderGnssRolloverCheckerTemplate,
} from "./gnss-rollover-checker-mount";
import {
  mountLeapSecondTimeline,
  renderLeapSecondTimelineTemplate,
} from "./leap-second-timeline-mount";
import {
  mountElapsedVsClock,
  renderElapsedVsClockTemplate,
} from "./elapsed-vs-clock-mount";
import {
  mountStoredTimeAudit,
  renderStoredTimeAuditTemplate,
} from "./stored-time-audit-mount";
import {
  mountTai64nLogReader,
  renderTai64nLogReaderTemplate,
} from "./tai64n-log-reader-mount";
import {
  mountFixTimestampReader,
  renderFixTimestampReaderTemplate,
} from "./fix-timestamp-reader-mount";
import {
  mountSsimDateReader,
  renderSsimDateReaderTemplate,
} from "./ssim-date-reader-mount";
import {
  mountReportTimeResolver,
  renderReportTimeResolverTemplate,
} from "./report-time-resolver-mount";
import {
  mountJulianDayCounter,
  renderJulianDayCounterTemplate,
} from "./julian-day-counter-mount";
import {
  mountDoublePrecisionMeter,
  renderDoublePrecisionMeterTemplate,
} from "./double-precision-meter-mount";
import {
  mountCcsdsTimeCodeDecoder,
  renderCcsdsTimeCodeDecoderTemplate,
} from "./ccsds-time-code-decoder-mount";
import {
  mountCodeBDayRuler,
  renderCodeBDayRulerTemplate,
} from "./code-b-day-ruler-mount";
import {
  mountSwiftValueDateReader,
  renderSwiftValueDateReaderTemplate,
} from "./swift-value-date-reader-mount";
import {
  mountGtfsTimeReader,
  renderGtfsTimeReaderTemplate,
} from "./gtfs-time-reader-mount";
import {
  mountGtfsServiceDayClock,
  renderGtfsServiceDayClockTemplate,
} from "./gtfs-service-day-clock-mount";
import {
  mountGtfsTripBoard,
  renderGtfsTripBoardTemplate,
} from "./gtfs-trip-board-mount";
import {
  mountPtpClockConverter,
  renderPtpClockConverterTemplate,
} from "./ptp-clock-converter-mount";
import {
  mountOpeningHoursBoard,
  renderOpeningHoursBoardTemplate,
} from "./opening-hours-board-mount";
import {
  mountScheduleChecker,
  renderScheduleCheckerTemplate,
} from "./schedule-checker-mount";
import {
  mountTerrestrialTimeStack,
  renderTerrestrialTimeStackTemplate,
} from "./terrestrial-time-stack-mount";
import {
  mountHolidayRuleBuilder,
  renderHolidayRuleBuilderTemplate,
} from "./holiday-rule-builder-mount";
import {
  mountObservanceComparator,
  renderObservanceComparatorTemplate,
} from "./observance-comparator-mount";
import {
  mountMovingFeasts,
  renderMovingFeastsTemplate,
} from "./moving-feasts-mount";
import {
  mountCanadaClockChangeWidget,
  renderCanadaClockChangeWidgetTemplate,
} from "./canada-clock-change-mount";
import {
  mountMoroccoClockChangeWidget,
  renderMoroccoClockChangeWidgetTemplate,
} from "./morocco-clock-change-mount";
import {
  mountSunshineProtectionActWidget,
  renderSunshineProtectionActWidgetTemplate,
} from "./sunshine-protection-act-mount";
import {
  mountDurationParserBench,
  renderDurationParserBenchTemplate,
} from "./duration-parser-bench-mount";
import {
  mountDatabaseTimestampReader,
  renderDatabaseTimestampReaderTemplate,
} from "./database-timestamp-reader-mount";
import {
  mountIdTimestampDecoder,
  renderIdTimestampDecoderTemplate,
} from "./id-timestamp-decoder-mount";
import {
  mountCronInAZone,
  renderCronInAZoneTemplate,
} from "./cron-in-a-zone-mount";
import {
  mountLeapDayBirthday,
  renderLeapDayBirthdayTemplate,
} from "./leap-day-birthday-mount";
import {
  mountLunarNewYearFinder,
  renderLunarNewYearFinderTemplate,
} from "./lunar-new-year-finder-mount";
import {
  mountCalendarConverter,
  renderCalendarConverterTemplate,
} from "./calendar-converter-mount";
import {
  mountLunarBirthday,
  renderLunarBirthdayTemplate,
} from "./lunar-birthday-mount";
import {
  mountCalendricalConverter,
  renderCalendricalConverterTemplate,
} from "./calendrical-converter-mount";
import {
  mountFixedFeastFinder,
  renderFixedFeastFinderTemplate,
} from "./fixed-feast-finder-mount";
import {
  mountNineteenDayYear,
  renderNineteenDayYearTemplate,
} from "./nineteen-day-year-mount";
import {
  mountTwinBirthdaysFinder,
  renderTwinBirthdaysFinderTemplate,
} from "./twin-birthdays-finder-mount";
import {
  mountSunsetDaySwitch,
  renderSunsetDaySwitchTemplate,
} from "./sunset-day-switch-mount";
import {
  mountLunarCalendarsCompared,
  renderLunarCalendarsComparedTemplate,
} from "./lunar-calendars-compared-mount";
import {
  mountLunarAnniversaryDates,
  renderLunarAnniversaryDatesTemplate,
} from "./lunar-anniversary-dates-mount";
import {
  mountLunarWallCalendar,
  renderLunarWallCalendarTemplate,
} from "./lunar-wall-calendar-mount";
import {
  mountNewYearInsideTagu,
  renderNewYearInsideTaguTemplate,
} from "./new-year-inside-tagu-mount";
import {
  mountAlmanacYearGrid,
  renderAlmanacYearGridTemplate,
} from "./almanac-year-grid-mount";
import {
  mountCrescentMonthStarts,
  renderCrescentMonthStartsTemplate,
} from "./crescent-month-starts-mount";
import {
  mountAnnouncedMonthStart,
  renderAnnouncedMonthStartTemplate,
} from "./announced-month-start-mount";
import {
  mountCrescentThresholdMap,
  renderCrescentThresholdMapTemplate,
} from "./crescent-threshold-map-mount";
import {
  mountRamadanAcrossYears,
  renderRamadanAcrossYearsTemplate,
} from "./ramadan-across-years-mount";
import {
  mountLosarAndTsagaanSar,
  renderLosarAndTsagaanSarTemplate,
} from "./losar-and-tsagaan-sar-mount";
import {
  mountWatatYearMap,
  renderWatatYearMapTemplate,
} from "./watat-year-map-mount";
import {
  mountSkippedAndRepeatedDays,
  renderSkippedAndRepeatedDaysTemplate,
} from "./skipped-and-repeated-days-mount";
import {
  mountSameLunarDay,
  renderSameLunarDayTemplate,
} from "./same-lunar-day-mount";
import {
  mountWaxingAndWaningDates,
  renderWaxingAndWaningDatesTemplate,
} from "./waxing-and-waning-dates-mount";
import { mountLentWindow, renderLentWindowTemplate } from "./lent-window-mount";
import {
  mountHolyDay,
  renderHolyDayTemplate,
} from "./holy-day-across-three-calendars-mount";
import {
  mountMoonDays,
  renderMoonDaysTemplate,
} from "./four-moon-days-planner-mount";
import {
  mountBuddhistYear,
  renderBuddhistYearTemplate,
} from "./buddhist-year-check-mount";
import {
  mountOneDayThreeMonthNames,
  renderOneDayThreeMonthNamesTemplate,
} from "./one-day-three-month-names-mount";
import {
  mountBikramSambatDateCheck,
  renderBikramSambatDateCheckTemplate,
} from "./bikram-sambat-date-check-mount";
import {
  mountWhenEachSolarMonthBegins,
  renderWhenEachSolarMonthBeginsTemplate,
} from "./when-each-solar-month-begins-mount";
import {
  mountIndiaAndNepalDayByDay,
  renderIndiaAndNepalDayByDayTemplate,
} from "./india-and-nepal-day-by-day-mount";
import {
  mountPawukonCycleMap,
  renderPawukonCycleMapTemplate,
} from "./pawukon-cycle-map-mount";
import {
  mountGalunganAcrossTheYears,
  renderGalunganAcrossTheYearsTemplate,
} from "./galungan-across-the-years-mount";
import {
  mountTenWeeksSideBySide,
  renderTenWeeksSideBySideTemplate,
} from "./ten-weeks-side-by-side-mount";
import {
  mountBalineseBirthday,
  renderBalineseBirthdayTemplate,
} from "./balinese-birthday-mount";
import {
  mountJavaneseMonthStarts,
  renderJavaneseMonthStartsTemplate,
} from "./javanese-month-starts-mount";
import {
  mountEightYearWindu,
  renderEightYearWinduTemplate,
} from "./eight-year-windu-mount";
import { mountWetonWheel, renderWetonWheelTemplate } from "./weton-wheel-mount";
import {
  mountOneDayTwoKurup,
  renderOneDayTwoKurupTemplate,
} from "./one-day-two-kurup-mount";
import {
  mountBanglaRuleSplit,
  renderBanglaRuleSplitTemplate,
} from "./bangla-rule-split-mount";
import {
  mountOneFestivalThreeDates,
  renderOneFestivalThreeDatesTemplate,
} from "./one-festival-three-dates-mount";
import {
  mountDaysBeforeNewYear,
  renderDaysBeforeNewYearTemplate,
} from "./days-before-new-year-mount";
import {
  mountBirthdayBySunrise,
  renderBirthdayBySunriseTemplate,
} from "./birthday-by-sunrise-mount";
import {
  mountPrintedBanglaDateCheck,
  renderPrintedBanglaDateCheckTemplate,
} from "./printed-bangla-date-check-mount";
import {
  mountPrintedNanakshahiDateCheck,
  renderPrintedNanakshahiDateCheckTemplate,
} from "./printed-nanakshahi-date-check-mount";
import {
  mountNanakshahiDatesAcrossYears,
  renderNanakshahiDatesAcrossYearsTemplate,
} from "./nanakshahi-dates-across-years-mount";
import {
  mountWhere29FebruaryGoes,
  renderWhere29FebruaryGoesTemplate,
} from "./where-29-february-goes-mount";
import {
  mountBanglaAnniversaryDates,
  renderBanglaAnniversaryDatesTemplate,
} from "./bangla-anniversary-dates-mount";
import {
  mountMayaCorrelationSplit,
  renderMayaCorrelationSplitTemplate,
} from "./maya-correlation-split-mount";
import {
  mountCalendarRoundFinder,
  renderCalendarRoundFinderTemplate,
} from "./calendar-round-finder-mount";
import {
  mountLongCountOdometer,
  renderLongCountOdometerTemplate,
} from "./long-count-odometer-mount";
import {
  mountMayaTwinWheels,
  renderMayaTwinWheelsTemplate,
} from "./maya-twin-wheels-mount";
import {
  renderWinter2033SplitTemplate,
  mountWinter2033Split,
} from "./winter-2033-split-mount";
import {
  mountRokuyoDayFinder,
  renderRokuyoDayFinderTemplate,
} from "./rokuyo-day-finder-mount";
import {
  mountRokuyoCalendar,
  renderRokuyoCalendarTemplate,
} from "./rokuyo-calendar-mount";
import {
  mountCalendarLagRuler,
  renderCalendarLagRulerTemplate,
} from "./calendar-lag-ruler-mount";
import {
  mountCalendricalBench,
  renderCalendricalBenchTemplate,
} from "./calendrical-bench-mount";
import {
  mountExpiryCalculator,
  renderExpiryCalculatorTemplate,
} from "./expiry-calculator-mount";
import {
  mountColumnTimestampBridge,
  renderColumnTimestampBridgeTemplate,
} from "./column-timestamp-bridge-mount";

installJsdomShims();

const MOUNTS: [string, () => SafeHtml, MountFn<never>][] = [
  [
    "dwell ledger",
    () => renderDwellLedgerTemplate("load-error"),
    mountDwellLedger as MountFn<never>,
  ],
  [
    "free time ledger",
    () => renderFreeTimeLedgerTemplate("load-error"),
    mountFreeTimeLedger as MountFn<never>,
  ],
  [
    "billing deadlines",
    () => renderBillingDeadlinesTemplate("test"),
    mountBillingDeadlines as MountFn<never>,
  ],
  [
    "DST inspector",
    () => renderDstTemplate("load-error"),
    mountDstInspector as MountFn<never>,
  ],
  [
    "interval visualizer",
    () => renderIntervalTemplate("load-error"),
    mountIntervalVisualizer as MountFn<never>,
  ],
  [
    "converter bench",
    () => renderConverterTemplate("converter-bench"),
    mountConverterBench as MountFn<never>,
  ],
  [
    "delivery scheduler",
    () => renderDeliverySchedulerTemplate("load-error"),
    mountDeliveryScheduler as MountFn<never>,
  ],
  [
    "connection checker",
    () => renderConnectionCheckerTemplate("test"),
    mountConnectionChecker as MountFn<never>,
  ],
  [
    "timetable reader",
    () => renderTimetableReaderTemplate("test"),
    mountTimetableReader as MountFn<never>,
  ],
  [
    "crossing clock",
    () => renderCrossingClockTemplate("load-error"),
    mountCrossingClock as MountFn<never>,
  ],
  [
    "cutoff stack",
    () => renderCutoffStackTemplate("load-error"),
    mountCutoffStack as MountFn<never>,
  ],
  [
    "cutoff ruler",
    () => renderCutoffRulerTemplate("test"),
    mountCutoffRuler as MountFn<never>,
  ],
  [
    "cutoff countdown",
    () => renderCutoffCountdownTemplate("test"),
    mountCutoffCountdown as MountFn<never>,
  ],
  [
    "punctuality board",
    () => renderPunctualityBoardTemplate("load-error"),
    mountPunctualityBoard as MountFn<never>,
  ],
  [
    "eta drift chart",
    () => renderEtaDriftTemplate("test"),
    mountEtaDrift as MountFn<never>,
  ],
  [
    "departure board",
    () => renderDepartureBoardTemplate("load-error"),
    mountDepartureBoard as MountFn<never>,
  ],
  [
    "dtm decoder",
    () => renderDtmDecoderTemplate("dtm-decoder"),
    mountDtmDecoder as MountFn<never>,
  ],
  [
    "hl7 timestamp reader",
    () => renderHl7TimestampReaderTemplate("hl7-timestamp-reader"),
    mountHl7TimestampReader as MountFn<never>,
  ],
  [
    "fhir date checker",
    () => renderFhirDateCheckerTemplate("fhir-date-checker"),
    mountFhirDateChecker as MountFn<never>,
  ],
  [
    "x12 time reader",
    () => renderX12TimeReaderTemplate("x12-time-reader"),
    mountX12TimeReader as MountFn<never>,
  ],
  [
    "demurrage clock",
    () => renderDemurrageClockTemplate("load-error"),
    mountDemurrageClock as MountFn<never>,
  ],
  [
    "b/l date stamp",
    () => renderBlDateStampTemplate("test"),
    mountBlDateStamp as MountFn<never>,
  ],
  [
    "epcis event reader",
    () => renderEpcisEventReaderTemplate("test"),
    mountEpcisEventReader as MountFn<never>,
  ],
  [
    "journey split",
    () => renderJourneySplitTemplate("test"),
    mountJourneySplit as MountFn<never>,
  ],
  [
    "gnss week decoder",
    () => renderGnssWeekDecoderTemplate("test"),
    mountGnssWeekDecoder as MountFn<never>,
  ],
  [
    "satellite clock converter",
    () => renderSatelliteClockConverterTemplate("test"),
    mountSatelliteClockConverter as MountFn<never>,
  ],
  [
    "gnss rollover checker",
    () => renderGnssRolloverCheckerTemplate("test"),
    mountGnssRolloverChecker as MountFn<never>,
  ],
  [
    "leap second timeline",
    () => renderLeapSecondTimelineTemplate("leap-second-timeline"),
    mountLeapSecondTimeline as MountFn<never>,
  ],
  [
    "elapsed vs. clock difference",
    () => renderElapsedVsClockTemplate("test"),
    mountElapsedVsClock as MountFn<never>,
  ],
  [
    "stored time audit",
    () => renderStoredTimeAuditTemplate("test"),
    mountStoredTimeAudit as MountFn<never>,
  ],
  [
    "tai64n log reader",
    () => renderTai64nLogReaderTemplate("test"),
    mountTai64nLogReader as MountFn<never>,
  ],
  [
    "fix timestamp reader",
    () => renderFixTimestampReaderTemplate("test"),
    mountFixTimestampReader as MountFn<never>,
  ],
  [
    "ssim date reader",
    () => renderSsimDateReaderTemplate("test"),
    mountSsimDateReader as MountFn<never>,
  ],
  [
    "report time resolver",
    () => renderReportTimeResolverTemplate("test"),
    mountReportTimeResolver as MountFn<never>,
  ],
  [
    "swift value date reader",
    () => renderSwiftValueDateReaderTemplate("test"),
    mountSwiftValueDateReader as MountFn<never>,
  ],
  [
    "gtfs time reader",
    () => renderGtfsTimeReaderTemplate("test"),
    mountGtfsTimeReader as MountFn<never>,
  ],
  [
    "gtfs service day clock",
    () => renderGtfsServiceDayClockTemplate("test"),
    mountGtfsServiceDayClock as MountFn<never>,
  ],
  [
    "gtfs trip board",
    () => renderGtfsTripBoardTemplate("test"),
    mountGtfsTripBoard as MountFn<never>,
  ],
  [
    "ptp clock converter",
    () => renderPtpClockConverterTemplate("test"),
    mountPtpClockConverter as MountFn<never>,
  ],
  [
    "operating schedule checker",
    () => renderScheduleCheckerTemplate("test", {}),
    mountScheduleChecker as MountFn<never>,
  ],
  [
    "opening hours board",
    () => renderOpeningHoursBoardTemplate("test", {}),
    mountOpeningHoursBoard as MountFn<never>,
  ],
  [
    "terrestrial time stack",
    () => renderTerrestrialTimeStackTemplate("test"),
    mountTerrestrialTimeStack as MountFn<never>,
  ],
  [
    "julian day counter",
    () => renderJulianDayCounterTemplate("test"),
    mountJulianDayCounter as MountFn<never>,
  ],
  [
    "double precision meter",
    () => renderDoublePrecisionMeterTemplate("test"),
    mountDoublePrecisionMeter as MountFn<never>,
  ],
  [
    "ccsds time code decoder",
    () => renderCcsdsTimeCodeDecoderTemplate("test"),
    mountCcsdsTimeCodeDecoder as MountFn<never>,
  ],
  [
    "code b day ruler",
    () => renderCodeBDayRulerTemplate("test"),
    mountCodeBDayRuler as MountFn<never>,
  ],
  [
    "holiday rule builder",
    () => renderHolidayRuleBuilderTemplate("test"),
    mountHolidayRuleBuilder as MountFn<never>,
  ],
  [
    "observance comparator",
    () => renderObservanceComparatorTemplate("test"),
    mountObservanceComparator as MountFn<never>,
  ],
  [
    "moving feasts",
    () => renderMovingFeastsTemplate("test"),
    mountMovingFeasts as MountFn<never>,
  ],
  [
    "canada clock-change checker",
    () => renderCanadaClockChangeWidgetTemplate("canada", canadaTense),
    mountCanadaClockChangeWidget as MountFn<never>,
  ],
  [
    "morocco clock-change checker",
    () => renderMoroccoClockChangeWidgetTemplate("morocco", moroccoTense),
    mountMoroccoClockChangeWidget as MountFn<never>,
  ],
  [
    "sunshine protection act",
    () => renderSunshineProtectionActWidgetTemplate("sunshine"),
    mountSunshineProtectionActWidget as MountFn<never>,
  ],
  [
    "duration parser bench",
    () => renderDurationParserBenchTemplate("load-error"),
    mountDurationParserBench as MountFn<never>,
  ],
  [
    "id timestamp decoder",
    () => renderIdTimestampDecoderTemplate("id-timestamp-decoder"),
    mountIdTimestampDecoder as MountFn<never>,
  ],
  [
    "column timestamp bridge",
    () => renderColumnTimestampBridgeTemplate("column-timestamp-bridge"),
    mountColumnTimestampBridge as MountFn<never>,
  ],
  [
    "cron in a zone",
    () => renderCronInAZoneTemplate("cron-in-a-zone"),
    mountCronInAZone as MountFn<never>,
  ],
  [
    "leap-day birthday",
    () => renderLeapDayBirthdayTemplate("test"),
    mountLeapDayBirthday as MountFn<never>,
  ],
  [
    "lunar new year finder",
    () => renderLunarNewYearFinderTemplate("test"),
    mountLunarNewYearFinder as MountFn<never>,
  ],
  [
    "calendar converter",
    () => renderCalendarConverterTemplate("test"),
    mountCalendarConverter as MountFn<never>,
  ],
  [
    "lunar birthday",
    () => renderLunarBirthdayTemplate("test"),
    mountLunarBirthday as MountFn<never>,
  ],
  [
    "calendrical converter",
    () => renderCalendricalConverterTemplate("test"),
    mountCalendricalConverter as MountFn<never>,
  ],
  [
    "calendrical bench",
    () => renderCalendricalBenchTemplate("test"),
    mountCalendricalBench as MountFn<never>,
  ],
  [
    "calendar lag ruler",
    () => renderCalendarLagRulerTemplate("test"),
    mountCalendarLagRuler as MountFn<never>,
  ],
  [
    "fixed feast finder",
    () => renderFixedFeastFinderTemplate("test"),
    mountFixedFeastFinder as MountFn<never>,
  ],
  [
    "nineteen-day-year",
    () => renderNineteenDayYearTemplate("test"),
    mountNineteenDayYear as MountFn<never>,
  ],
  [
    "twin-birthdays-finder",
    () => renderTwinBirthdaysFinderTemplate("test"),
    mountTwinBirthdaysFinder as MountFn<never>,
  ],
  [
    "sunset-day-switch",
    () => renderSunsetDaySwitchTemplate("test"),
    mountSunsetDaySwitch as MountFn<never>,
  ],
  [
    "lunar calendars compared",
    () => renderLunarCalendarsComparedTemplate("test"),
    mountLunarCalendarsCompared as MountFn<never>,
  ],
  [
    "lunar anniversary dates",
    () => renderLunarAnniversaryDatesTemplate("test"),
    mountLunarAnniversaryDates as MountFn<never>,
  ],
  [
    "lunar wall calendar",
    () => renderLunarWallCalendarTemplate("test"),
    mountLunarWallCalendar as MountFn<never>,
  ],
  [
    "new year inside tagu",
    () => renderNewYearInsideTaguTemplate("test"),
    mountNewYearInsideTagu as MountFn<never>,
  ],
  [
    "losar and tsagaan sar",
    () => renderLosarAndTsagaanSarTemplate("test"),
    mountLosarAndTsagaanSar as MountFn<never>,
  ],
  [
    "watat year map",
    () => renderWatatYearMapTemplate("test"),
    mountWatatYearMap as MountFn<never>,
  ],
  [
    "skipped and repeated days",
    () => renderSkippedAndRepeatedDaysTemplate("test"),
    mountSkippedAndRepeatedDays as MountFn<never>,
  ],
  [
    "same lunar day every month",
    () => renderSameLunarDayTemplate("test"),
    mountSameLunarDay as MountFn<never>,
  ],
  [
    "almanac year grid",
    () => renderAlmanacYearGridTemplate("test"),
    mountAlmanacYearGrid as MountFn<never>,
  ],
  [
    "announced month start",
    () => renderAnnouncedMonthStartTemplate("test"),
    mountAnnouncedMonthStart as MountFn<never>,
  ],
  [
    "crescent threshold map",
    () => renderCrescentThresholdMapTemplate("test"),
    mountCrescentThresholdMap as MountFn<never>,
  ],
  [
    "Ramadan across years",
    () => renderRamadanAcrossYearsTemplate("test"),
    mountRamadanAcrossYears as MountFn<never>,
  ],
  [
    "crescent month starts",
    () => renderCrescentMonthStartsTemplate("test"),
    mountCrescentMonthStarts as MountFn<never>,
  ],
  [
    "waxing and waning dates",
    () => renderWaxingAndWaningDatesTemplate("test"),
    mountWaxingAndWaningDates as MountFn<never>,
  ],
  [
    "lent window",
    () => renderLentWindowTemplate("test"),
    mountLentWindow as MountFn<never>,
  ],
  [
    "holy day across three calendars",
    () => renderHolyDayTemplate("test"),
    mountHolyDay as MountFn<never>,
  ],
  [
    "four moon days planner",
    () => renderMoonDaysTemplate("test"),
    mountMoonDays as MountFn<never>,
  ],
  [
    "buddhist year check",
    () => renderBuddhistYearTemplate("test"),
    mountBuddhistYear as MountFn<never>,
  ],
  [
    "maya correlation split",
    () => renderMayaCorrelationSplitTemplate("test"),
    mountMayaCorrelationSplit as MountFn<never>,
  ],
  [
    "calendar round finder",
    () => renderCalendarRoundFinderTemplate("test"),
    mountCalendarRoundFinder as MountFn<never>,
  ],
  [
    "long count odometer",
    () => renderLongCountOdometerTemplate("test"),
    mountLongCountOdometer as MountFn<never>,
  ],
  [
    "maya twin wheels",
    () => renderMayaTwinWheelsTemplate("test"),
    mountMayaTwinWheels as MountFn<never>,
  ],
  [
    "Winter 2033 Split",
    () => renderWinter2033SplitTemplate("test"),
    mountWinter2033Split as MountFn<never>,
  ],
  [
    "Rokuyō Day Finder",
    () => renderRokuyoDayFinderTemplate("test"),
    mountRokuyoDayFinder as MountFn<never>,
  ],
  [
    "rokuyo calendar",
    () => renderRokuyoCalendarTemplate("test"),
    mountRokuyoCalendar as MountFn<never>,
  ],
  [
    "One Day, Three Readings",
    () => renderOneDayThreeMonthNamesTemplate("test"),
    mountOneDayThreeMonthNames as MountFn<never>,
  ],
  [
    "Bikram Sambat Date Check",
    () => renderBikramSambatDateCheckTemplate("test"),
    mountBikramSambatDateCheck as MountFn<never>,
  ],
  [
    "When Each Solar Month Begins",
    () => renderWhenEachSolarMonthBeginsTemplate("test"),
    mountWhenEachSolarMonthBegins as MountFn<never>,
  ],
  [
    "India and Nepal, Day by Day",
    () => renderIndiaAndNepalDayByDayTemplate("test"),
    mountIndiaAndNepalDayByDay as MountFn<never>,
  ],
  [
    "Pawukon Cycle Map",
    () => renderPawukonCycleMapTemplate("test"),
    mountPawukonCycleMap as MountFn<never>,
  ],
  [
    "Galungan Across the Years",
    () => renderGalunganAcrossTheYearsTemplate("test"),
    mountGalunganAcrossTheYears as MountFn<never>,
  ],
  [
    "Ten Weeks Side by Side",
    () => renderTenWeeksSideBySideTemplate("test"),
    mountTenWeeksSideBySide as MountFn<never>,
  ],
  [
    "Balinese Birthday",
    () => renderBalineseBirthdayTemplate("test"),
    mountBalineseBirthday as MountFn<never>,
  ],
  [
    "Javanese Month Starts",
    () => renderJavaneseMonthStartsTemplate("test"),
    mountJavaneseMonthStarts as MountFn<never>,
  ],
  [
    "The Eight-Year Windu",
    () => renderEightYearWinduTemplate("test"),
    mountEightYearWindu as MountFn<never>,
  ],
  [
    "Weton Wheel",
    () => renderWetonWheelTemplate("test"),
    mountWetonWheel as MountFn<never>,
  ],
  [
    "One Day, Two Kurup",
    () => renderOneDayTwoKurupTemplate("test"),
    mountOneDayTwoKurup as MountFn<never>,
  ],
  [
    "Bangla Rule Split",
    () => renderBanglaRuleSplitTemplate("test"),
    mountBanglaRuleSplit as MountFn<never>,
  ],
  [
    "One Festival, Three Dates",
    () => renderOneFestivalThreeDatesTemplate("test"),
    mountOneFestivalThreeDates as MountFn<never>,
  ],
  [
    "The Days Before New Year",
    () => renderDaysBeforeNewYearTemplate("test"),
    mountDaysBeforeNewYear as MountFn<never>,
  ],
  [
    "Birthday by Sunrise",
    () => renderBirthdayBySunriseTemplate("test"),
    mountBirthdayBySunrise as MountFn<never>,
  ],
  [
    "Printed Bangla Date Check",
    () => renderPrintedBanglaDateCheckTemplate("test"),
    mountPrintedBanglaDateCheck as MountFn<never>,
  ],
  [
    "Printed Nanakshahi Date Check",
    () => renderPrintedNanakshahiDateCheckTemplate("test"),
    mountPrintedNanakshahiDateCheck as MountFn<never>,
  ],
  [
    "Nanakshahi Dates Across Years",
    () => renderNanakshahiDatesAcrossYearsTemplate("test"),
    mountNanakshahiDatesAcrossYears as MountFn<never>,
  ],
  [
    "Where 29 February Goes",
    () => renderWhere29FebruaryGoesTemplate("test"),
    mountWhere29FebruaryGoes as MountFn<never>,
  ],
  [
    "Bangla Anniversary Dates",
    () => renderBanglaAnniversaryDatesTemplate("test"),
    mountBanglaAnniversaryDates as MountFn<never>,
  ],
  [
    "expiry calculator",
    () => renderExpiryCalculatorTemplate("test"),
    mountExpiryCalculator as MountFn<never>,
  ],
  [
    "database timestamp reader",
    () => renderDatabaseTimestampReaderTemplate("test"),
    mountDatabaseTimestampReader as MountFn<never>,
  ],
];

describe("a widget whose library fails to load", () => {
  const originals = { ...GMT_MODULES };
  const offline = new Error("Failed to fetch dynamically imported module");

  beforeEach(() => {
    for (const key of Object.keys(GMT_MODULES)) {
      GMT_MODULES[key] = () => Promise.reject(offline);
    }
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    Object.assign(GMT_MODULES, originals);
    vi.restoreAllMocks();
  });

  it.each(MOUNTS)(
    "%s throws WidgetLoadError carrying the cause",
    async (_name, template, mount) => {
      const root = document.createElement("div");
      setHtml(root, template());
      document.body.append(root);

      const failure = await mount(
        root,
        {} as never,
        new AbortController().signal,
      ).then(
        () => null,
        (error: unknown) => error,
      );
      root.remove();
      expect(failure).toBeInstanceOf(WidgetLoadError);
      expect((failure as Error).cause).toBe(offline);
    },
  );
});

describe("showUnavailable", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("adds one notice with a reload link, keeps the content, and logs the cause", () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    const root = document.createElement("div");
    const kept = document.createElement("button");
    kept.textContent = "controls";
    root.append(kept);
    document.body.append(root);

    const cause = new Error("offline");
    showUnavailable(root, cause);
    showUnavailable(root, cause);

    const view = within(root);
    const notices = view.getAllByRole("status");
    expect(notices).toHaveLength(1);
    expect(notices[0]).toHaveTextContent("couldn\u2019t load");
    // An empty href is the page reloading itself; aria-query does not count it as a link.
    expect(within(notices[0]).getByText("Reload the page")).toHaveAttribute(
      "href",
      "",
    );
    // The server-rendered content is kept, not replaced.
    expect(view.getByRole("button", { name: "controls" })).toBeInTheDocument();
    expect(logged).toHaveBeenCalledWith("widget failed to load", cause);
    root.remove();
  });
});
