/**
 * Every widget kind a permalink can address, and the `/tools` page each one lives on. Kept apart
 * from `widget-permalink.ts` so the per-kind table grows without growing the encoder.
 */
import { withBase } from "./site";

export type WidgetKind =
  | "globe"
  | "dst"
  | "interval"
  | "converter"
  | "dwell"
  | "freetime"
  | "billing"
  | "delivery"
  | "connection"
  | "timetable"
  | "crossing"
  | "cutoffstack"
  | "cutoffruler"
  | "cutoffcountdown"
  | "punctuality"
  | "etadrift"
  | "departure"
  | "planner"
  | "dtm"
  | "hl7"
  | "xtime"
  | "demclock"
  | "bldate"
  | "epcis"
  | "journeysplit"
  | "gnssweek"
  | "satclock"
  | "rollover"
  | "leapline"
  | "elapsed"
  | "storedaudit"
  | "holidays"
  | "observance"
  | "feasts"
  | "canadaclock"
  | "durationbench"
  | "iddecode"
  | "colbridge"
  | "moroccoclock"
  | "cronzone"
  | "leapday"
  | "lunar-new-year"
  | "calendar-converter"
  | "lunar-birthday"
  | "calendrical-converter"
  | "calendrical-bench"
  | "calendar-lag-ruler"
  | "fixed-feast-finder"
  | "nineteen-day-year"
  | "twin-birthdays-finder"
  | "sunset-day-switch"
  | "lunar-calendars-compared"
  | "lunar-anniversary-dates"
  | "lunar-wall-calendar"
  | "new-year-inside-tagu"
  | "watat-year-map"
  | "waxing-and-waning-dates"
  | "lent-window"
  | "holy-day-across-three-calendars"
  | "four-moon-days-planner"
  | "buddhist-year-check"
  | "same-lunar-day"
  | "skipped-and-repeated-days"
  | "losar-and-tsagaan-sar"
  | "almanac-year-grid"
  | "bangla-rule-split"
  | "one-festival-three-dates"
  | "days-before-new-year"
  | "birthday-by-sunrise"
  | "one-day-three-month-names"
  | "bikram-sambat-date-check"
  | "when-each-solar-month-begins"
  | "india-and-nepal-day-by-day"
  | "printed-bangla-date-check"
  | "printed-nanakshahi-date-check"
  | "bangla-anniversary-dates"
  | "nanakshahi-dates-across-years"
  | "where-29-february-goes"
  | "crescent-month-starts"
  | "announced-month-start"
  | "ramadan-across-years"
  | "crescent-threshold-map"
  | "maya-correlation-split"
  | "calendar-round-finder"
  | "long-count-odometer"
  | "maya-twin-wheels"
  | "winter-2033-split"
  | "rokuyo-day-finder"
  | "rokuyo-calendar"
  | "expiry"
  | "dbstamp"
  | "tai64n"
  | "fixstamp"
  | "ssim"
  | "reporttime"
  | "fhir"
  | "ttstack"
  | "jdcount"
  | "dpmeter"
  | "ccsds"
  | "dayruler"
  | "swiftdate"
  | "gtfstime"
  | "gtfsday"
  | "gtfstrip"
  | "ptpclock"
  | "schedule"
  | "hours"
  | "sunshineact"
  | "pawukon-cycle-map"
  | "galungan-across-the-years"
  | "ten-weeks-side-by-side"
  | "balinese-birthday"
  | "javanese-month-starts"
  | "eight-year-windu"
  | "weton-wheel"
  | "one-day-two-kurup";

/**
 * Where each widget actually lives, so the encoder never guesses a route.
 *
 * Every entry is a `/tools/` page whose whole subject is that widget. Three of
 * these used to point at reference pages that merely embed the widget partway
 * down — which resolved, but landed a reader who clicked "the view I was
 * looking at" on a function's API documentation instead of on the thing they
 * wanted, and needed an anchor to get near it at all. A dedicated page is the
 * better destination and needs no anchor, because the widget *is* the page.
 *
 * A permalink that 404s would violate the same DOX-C rule as a hallucinated
 * citation, so `widget-permalink.test.ts` asserts each of these is a real
 * content file rather than trusting the string.
 */
export const WIDGET_PAGE_PATHS: Record<WidgetKind, string> = {
  globe: "/tools/zoned-earth/",
  dst: "/tools/dst-inspector/",
  interval: "/tools/interval-visualizer/",
  converter: "/tools/converter-bench/",
  dwell: "/tools/dwell-ledger/",
  freetime: "/tools/free-time-ledger/",
  billing: "/tools/billing-deadlines/",
  delivery: "/tools/delivery-scheduler/",
  connection: "/tools/connection-checker/",
  timetable: "/tools/timetable-reader/",
  crossing: "/tools/crossing-clock/",
  cutoffstack: "/tools/cutoff-stack/",
  cutoffruler: "/tools/cutoff-ruler/",
  cutoffcountdown: "/tools/cutoff-countdown/",
  punctuality: "/tools/punctuality-board/",
  etadrift: "/tools/eta-drift/",
  departure: "/tools/departure-board/",
  planner: "/tools/zone-planner/",
  dtm: "/tools/dtm-decoder/",
  hl7: "/tools/hl7-timestamp-reader/",
  xtime: "/tools/x12-time-reader/",
  demclock: "/tools/demurrage-clock/",
  bldate: "/tools/bl-date-stamp/",
  epcis: "/tools/epcis-event-reader/",
  journeysplit: "/tools/journey-split/",
  gnssweek: "/tools/gnss-week-decoder/",
  satclock: "/tools/satellite-clock-converter/",
  rollover: "/tools/gnss-rollover-checker/",
  leapline: "/tools/leap-second-timeline/",
  elapsed: "/tools/elapsed-vs-clock-difference/",
  storedaudit: "/tools/stored-time-audit/",
  holidays: "/tools/holiday-rule-builder/",
  observance: "/tools/observance-comparator/",
  feasts: "/tools/moving-feasts/",
  // `/check` is a directory with no index page of its own, so the built-site guard reads a bare
  // "/check/…" string in the bundle as a request for a public file. The literal sits inside
  // `withBase`, the call the guard accepts; `encodeWidgetPermalink` applies `withBase` again, which
  // leaves a path already under the base alone.
  canadaclock: withBase("/check/canada-2026-clock-change/"),
  durationbench: "/tools/duration-parser-bench/",
  iddecode: "/tools/id-timestamp-decoder/",
  colbridge: "/tools/column-timestamp-bridge/",
  moroccoclock: withBase("/check/morocco-2026-clock-change/"),
  sunshineact: withBase("/check/us-sunshine-protection-act/"),
  cronzone: "/tools/cron-in-a-zone/",
  leapday: "/tools/leap-day-birthday/",
  "lunar-new-year": "/tools/lunar-new-year-finder/",
  "calendar-converter": "/tools/calendar-converter/",
  "lunar-birthday": "/tools/lunar-birthday/",
  "calendrical-converter": "/tools/calendrical-converter/",
  "calendrical-bench": "/tools/calendrical-arithmetic-bench/",
  "calendar-lag-ruler": "/tools/calendar-lag-ruler/",
  "fixed-feast-finder": "/tools/fixed-feast-finder/",
  "nineteen-day-year": "/tools/nineteen-day-year/",
  "twin-birthdays-finder": "/tools/twin-birthdays-finder/",
  "sunset-day-switch": "/tools/sunset-day-switch/",
  "lunar-calendars-compared": "/tools/lunar-calendars-compared/",
  "lunar-anniversary-dates": "/tools/lunar-anniversary-dates/",
  "lunar-wall-calendar": "/tools/lunar-wall-calendar/",
  "new-year-inside-tagu": "/tools/new-year-inside-tagu/",
  "watat-year-map": "/tools/watat-year-map/",
  "waxing-and-waning-dates": "/tools/waxing-and-waning-dates/",
  "lent-window": "/tools/lent-window-across-years/",
  "holy-day-across-three-calendars": "/tools/holy-day-across-three-calendars/",
  "four-moon-days-planner": "/tools/four-moon-days-planner/",
  "buddhist-year-check": "/tools/buddhist-year-check/",
  "same-lunar-day": "/tools/same-lunar-day/",
  "skipped-and-repeated-days": "/tools/skipped-and-repeated-days/",
  "losar-and-tsagaan-sar": "/tools/losar-and-tsagaan-sar/",
  "almanac-year-grid": "/tools/almanac-year-grid/",
  "bangla-rule-split": "/tools/bangla-rule-split/",
  "one-festival-three-dates": "/tools/one-festival-three-dates/",
  "days-before-new-year": "/tools/days-before-new-year/",
  "birthday-by-sunrise": "/tools/birthday-by-sunrise/",
  "one-day-three-month-names": "/tools/one-day-three-month-names/",
  "bikram-sambat-date-check": "/tools/bikram-sambat-date-check/",
  "when-each-solar-month-begins": "/tools/when-each-solar-month-begins/",
  "india-and-nepal-day-by-day": "/tools/india-and-nepal-day-by-day/",
  "pawukon-cycle-map": "/tools/pawukon-cycle-map/",
  "galungan-across-the-years": "/tools/galungan-across-the-years/",
  "ten-weeks-side-by-side": "/tools/ten-weeks-side-by-side/",
  "balinese-birthday": "/tools/balinese-birthday/",
  "javanese-month-starts": "/tools/javanese-month-starts/",
  "eight-year-windu": "/tools/eight-year-windu/",
  "weton-wheel": "/tools/weton-wheel/",
  "one-day-two-kurup": "/tools/one-day-two-kurup/",
  "printed-bangla-date-check": "/tools/printed-bangla-date-check/",
  "printed-nanakshahi-date-check": "/tools/printed-nanakshahi-date-check/",
  "bangla-anniversary-dates": "/tools/bangla-anniversary-dates/",
  "nanakshahi-dates-across-years": "/tools/nanakshahi-dates-across-years/",
  "where-29-february-goes": "/tools/where-29-february-goes/",
  "crescent-month-starts": "/tools/crescent-month-starts/",
  "announced-month-start": "/tools/announced-month-start/",
  "ramadan-across-years": "/tools/ramadan-across-years/",
  "crescent-threshold-map": "/tools/crescent-threshold-map/",
  "maya-correlation-split": "/tools/maya-correlation-split/",
  "calendar-round-finder": "/tools/calendar-round-finder/",
  "long-count-odometer": "/tools/long-count-odometer/",
  "maya-twin-wheels": "/tools/maya-twin-wheels/",
  "winter-2033-split": "/tools/winter-2033-split/",
  "rokuyo-day-finder": "/tools/rokuyo-day-finder/",
  "rokuyo-calendar": "/tools/rokuyo-calendar/",
  expiry: "/tools/expiry-calculator/",
  dbstamp: "/tools/database-timestamp-reader/",
  tai64n: "/tools/tai64n-log-reader/",
  fixstamp: "/tools/fix-timestamp-reader/",
  ssim: "/tools/ssim-date-reader/",
  reporttime: "/tools/report-time-resolver/",
  fhir: "/tools/fhir-date-checker/",
  swiftdate: "/tools/swift-value-date-reader/",
  gtfstime: "/tools/gtfs-time-reader/",
  gtfsday: "/tools/gtfs-service-day-clock/",
  gtfstrip: "/tools/gtfs-trip-board/",
  ptpclock: "/tools/ptp-clock-converter/",
  schedule: "/tools/operating-schedule-checker/",
  hours: "/tools/opening-hours-board/",
  ttstack: "/tools/terrestrial-time-stack/",
  jdcount: "/tools/julian-day-counter/",
  dpmeter: "/tools/double-precision-meter/",
  ccsds: "/tools/ccsds-time-code-decoder/",
  dayruler: "/tools/code-b-day-ruler/",
};
