/**
 * DOX-C3b (#139) — the tools Dox may call to answer with a live widget instead
 * of only prose.
 *
 * Shared deliberately between the Worker and the browser. The Worker passes
 * these to `streamText`; the chat rail validates a streamed tool call against
 * the *same* schemas before mounting anything. One definition, so the two can
 * never disagree about what a valid call looks like.
 *
 * Client-safe: this module imports only `zod`, which the chat
 * island already bundles. It must not reach `scripts/` — see
 * `client-graph.test.ts`.
 */
import { COMPUTED_CALENDARS } from "~/data/computed-rule-calendars";
import { MONTHS, monthText } from "../data/bangla-calendar";
import { MONTH_CHOICES as NANAKSHAHI_MONTHS } from "../data/nanakshahi-calendar";
import { CRESCENT_RANGE, NEPAL_SAMBAT_RANGE } from "../data/calendar-ranges";
import { ROKUYO_NAMES } from "../data/rokuyo-names";
import {
  FORTNIGHT_CALENDARS,
  type FortnightCalendarId,
} from "../data/fortnight-calendars";
import type { IsoWeekday } from "@northguild/gmt";
import { z } from "zod";
import {
  FEAST_PRESETS,
  type FeastPresetId,
} from "~/data/fixed-feast-finder-presets";
import { CALENDAR_SYSTEMS } from "./calendar-systems";
import {
  BENCH_OPS,
  BENCH_OVERFLOWS,
  BENCH_UNITS,
} from "./calendrical-bench-options";
import { calendarNames } from "./calendrical-calendars";
import { DB_FORMS, formOf } from "./database-timestamp-forms";
import {
  GNSS_DECODER_MODES,
  GNSS_WEEK_COUNTERS,
  RINEX_WEEK_SYSTEMS,
} from "./gnss-names";
import { YEAR_COUNT } from "./iso-window-fit";
import { LUNAR_CALENDARS, type LunarCalendarId } from "./lunar-calendars";
import { SCHEDULE_TEXT_MAX } from "./schedule-text-max";

/**
 * The shape of an IANA zone identifier — `Area/Location`, optionally with a
 * third segment (`America/Argentina/Salta`).
 *
 * This deliberately does **not** prove the zone exists. `"Mars/Olympus_Mons"`
 * passes it, and is meant to: a regex cannot know the tz database, and pretending
 * otherwise would put the check in the wrong place. Existence is decided at the
 * mount boundary against `@northguild/gmt`'s own validator, which is both the
 * honest place for it and the site making its own argument. See
 * `widget-registry.ts`.
 */
const zoneSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(
    /^[A-Za-z0-9_+-]+(\/[A-Za-z0-9_+-]+){0,2}$/,
    "must look like an IANA zone identifier, e.g. Europe/London",
  );

/** An ISO-8601 local or zoned date-time, as the widgets' inputs accept. */
const dateTimeSchema = z.string().min(4).max(64);

/**
 * An ISO 8601 duration, as `scheduleDelivery` and `crossingTime` read a
 * leg's `duration` or `dwellAfter`. This checks shape, not validity — an
 * invalid duration is the widget's sentinel to show, not a reason to refuse
 * the call before it reaches the library.
 */
const durationSchema = z.string().min(3).max(32);

/**
 * An ISO date, as `billingTimeline` reads `anchorOn` and the other billing
 * dates. This checks shape, not validity — an invalid date is the widget's
 * sentinel to show, not a reason to refuse the call before it reaches the
 * library.
 */
const plainDateSchema = z.string().min(10).max(64);

/**
 * One zone, not a list.
 *
 * The spec sketched `showGlobe({ zones })`, which presumes the globe can pin a
 * set. It cannot: `GlobeHost.selectZone` sets *the* selected zone (`globe.ts`'s
 * `setSelected`), and the clock panel beside it already lists every plottable
 * zone, virtualized. A `zones` array would have silently kept only the last
 * entry — a tool argument the model believes in and the widget ignores is worse
 * than a narrower tool.
 */
export const showGlobeInput = z.object({
  zone: zoneSchema,
});

export const showDstInspectorInput = z.object({
  zone: zoneSchema,
  year: z.number().int().min(1900).max(2100),
  preset: z.enum(["gap", "overlap", "normal", "fixed"]).optional(),
  disambiguation: z
    .enum(["compatible", "earlier", "later", "reject"])
    .optional(),
  offset: z.enum(["prefer", "use", "ignore", "reject"]).optional(),
});

export const showIntervalVisualizerInput = z.object({
  aStart: dateTimeSchema,
  aEnd: dateTimeSchema,
  bStart: dateTimeSchema,
  bEnd: dateTimeSchema,
});

/**
 * A dwell: two instants and the zone its days are counted in.
 *
 * `zone` is required here although `dwellTime` can take it from a bracketed
 * entry: a model answering "23:00 in Johannesburg" sends a wall time with no
 * offset, and the widget reads it in this zone (`resolveWallTime`). Without a
 * zone there is nothing to count days in, which the widget can still show, but
 * is not a question worth a tool call.
 */
export const showDwellLedgerInput = z.object({
  entry: dateTimeSchema,
  exit: dateTimeSchema,
  zone: zoneSchema,
  compareZone: zoneSchema.optional(),
});

/**
 * A container's clock and the tariff it is read against.
 *
 * `firstDay`, `basis` and `chargeBasis` are required here as they are in the
 * library: each is worth days of charges, so a model must say which the reader
 * meant rather than have one picked for them. `zone` is the terminal's.
 */
export const showFreeTimeLedgerInput = z.object({
  clockStart: dateTimeSchema,
  clockEnd: dateTimeSchema,
  freeDays: z.number().int().min(0).max(365),
  firstDay: z.enum(["eventDay", "nextDay"]),
  basis: z.enum(["calendar", "working"]),
  chargeBasis: z.enum(["calendar", "working"]),
  zone: zoneSchema,
  weekend: z.array(z.number().int().min(1).max(7)).max(7).optional(),
  holidays: z.array(z.string().min(10).max(10)).max(64).optional(),
  tiers: z.array(z.number().int().min(1)).max(16).optional(),
});

export const showConverterBenchInput = z.object({
  value: dateTimeSchema,
  from: zoneSchema,
  to: zoneSchema,
  locale: z.string().max(16).optional(),
});

/**
 * The deadline chain around a demurrage or detention invoice: the anchor, the
 * dates as they exist, and the three windows. Windows are required here as
 * they are in the library — a missing window is a wrong deadline, so a model
 * must say which the reader meant rather than have one defaulted.
 */
export const showBillingDeadlinesInput = z.object({
  anchorOn: plainDateSchema,
  invoiceIssuedOn: plainDateSchema.optional(),
  requestReceivedOn: plainDateSchema.optional(),
  issueDays: z.number().int().min(0).max(3650),
  disputeDays: z.number().int().min(0).max(3650),
  resolutionDays: z.number().int().min(0).max(3650),
  agreedResolutionOn: plainDateSchema.optional(),
});

/**
 * A multi-leg journey (TRAN-9): 1 to 4 legs chained by `scheduleDelivery`.
 * `departure` is optional on every leg here — the library requires it only
 * on the first, and a later leg either chains from the previous leg's
 * arrival plus its `dwellAfter` or names its own scheduled departure — so the
 * shape schema cannot enforce which; that is the widget's sentinel to show.
 */
export const showDeliverySchedulerInput = z.object({
  legs: z
    .array(
      z.object({
        departure: dateTimeSchema.optional(),
        duration: durationSchema,
        timeZone: zoneSchema,
        dwellAfter: durationSchema.optional(),
        mode: z.string().min(1).max(16).optional(),
      }),
    )
    .min(1)
    .max(4),
  startTimeZone: zoneSchema.optional(),
});

/**
 * One handoff (TRAN-9): an arriving leg, the handling time at the port (the
 * minimum connect time) and a scheduled onward departure, checked by
 * `scheduleDelivery`.
 */
export const showConnectionCheckerInput = z.object({
  inboundDeparture: dateTimeSchema,
  inboundDuration: durationSchema,
  portZone: zoneSchema,
  handlingMinutes: z.number().int().min(0).max(240),
  onwardDeparture: dateTimeSchema,
  onwardDuration: durationSchema.optional(),
  onwardZone: zoneSchema.optional(),
});

/**
 * A transport timetable's printed local departure times (TRAN-9), read as
 * exact instants through `scheduleDelivery`'s `startTimeZone`. `offsets` is
 * optional and, when given, one entry per `departures` entry — a blank entry
 * leaves that row's offset unset.
 */
export const showTimetableReaderInput = z.object({
  startTimeZone: zoneSchema,
  departures: z.array(dateTimeSchema).min(1).max(4),
  offsets: z.array(z.string().max(9)).max(4).optional(),
  duration: durationSchema,
  timeZone: zoneSchema,
});

/**
 * A crossing (TRAN-9): a canal transit, a strait passage, a border queue,
 * logged as two instants and read on the clock of the zone that
 * administers it.
 */
export const showCrossingClockInput = z.object({
  entry: dateTimeSchema,
  exit: dateTimeSchema,
  targetZone: zoneSchema,
});

/**
 * A sailing's whole stack of cut-offs (TRAN-10): 1 to 4 named deadlines
 * counted back from one departure by `cutoffSchedule`. `weekend` and
 * `holidays` are optional, but `roll` is required whenever either is given —
 * there is no default, so the model must ask rather than guess which way a
 * cut-off on a closed day moves.
 */
export const showCutoffStackInput = z.object({
  anchor: dateTimeSchema,
  timeZone: zoneSchema,
  cutoffs: z
    .array(
      z.object({
        name: z.string().min(1).max(24),
        offset: durationSchema,
        atLocalTime: z.string().min(4).max(12).optional(),
      }),
    )
    .min(1)
    .max(4),
  weekend: z.array(z.number().int().min(1).max(7)).max(7).optional(),
  holidays: z.array(plainDateSchema).max(5).optional(),
  roll: z
    .enum([
      "preceding",
      "following",
      "modifiedPreceding",
      "modifiedFollowing",
      "none",
    ])
    .optional(),
});

/**
 * One departure's "N days before" read three ways by `cutoffAt` (TRAN-10):
 * N calendar days, N × 24 exact hours, and N days before at a fixed local
 * time.
 */
export const showCutoffRulerInput = z.object({
  anchor: dateTimeSchema,
  timeZone: zoneSchema,
  days: z.number().int().min(1).max(7),
  atLocalTime: z.string().min(4).max(12),
});

/**
 * A cut-off compared with a moment (TRAN-10) by `isPastCutoff` and
 * `timeToCutoff`. `now` is optional: omitting it means the reader's own
 * clock, read live by the widget — never a value this tool invents.
 */
export const showCutoffCountdownInput = z.object({
  cutoff: dateTimeSchema,
  now: dateTimeSchema.optional(),
  timeZone: zoneSchema,
});

/**
 * Planned and actual times judged by `scheduleDeviation`,
 * `classifyPunctuality` and `punctualityRate` (TRAN-57). `late` is required:
 * GMT holds no default tolerance, so a model must ask rather than guess what
 * on time means. `early` and `compareLate` are optional.
 */
export const showPunctualityBoardInput = z.object({
  pairs: z
    .array(z.object({ planned: dateTimeSchema, actual: dateTimeSchema }))
    .min(1)
    .max(6),
  late: durationSchema,
  early: durationSchema.optional(),
  compareLate: durationSchema.optional(),
});

/**
 * The timestamps of one event (TRAN-57): each a class (PLN, EST, REQ, ACT), the
 * time it names and when it was recorded. `bestAvailable` picks one and
 * `estimateDrift` measures how far the estimate moved. `tolerance` is optional.
 */
export const showEtaDriftInput = z.object({
  events: z
    .array(
      z.object({
        classifier: z.enum(["PLN", "EST", "REQ", "ACT"]),
        at: dateTimeSchema,
        recordedAt: dateTimeSchema,
      }),
    )
    .min(1)
    .max(6),
  tolerance: durationSchema.optional(),
});

/**
 * An arrival against a timetable (TRAN-57): `nextDeparture` finds the first
 * departure at or after the arrival plus the minimum connection. Give either
 * `departures` (a list) or `headway` with `from` and `to` (a service every N
 * minutes). `onwardDuration` and `onwardZone` let the widget hand the result to
 * the Delivery Scheduler.
 */
export const showDepartureBoardInput = z.object({
  after: dateTimeSchema,
  departures: z.array(dateTimeSchema).min(1).max(6).optional(),
  headway: durationSchema.optional(),
  from: dateTimeSchema.optional(),
  to: dateTimeSchema.optional(),
  minimumConnection: durationSchema.optional(),
  onwardDuration: durationSchema.optional(),
  onwardZone: zoneSchema.optional(),
});

/**
 * The Zone Planner: zones pinned side by side on one slider, so a meeting time
 * can be proposed across them. `time` is the reference instant the slider shifts
 * from, a UTC instant ending in `Z`; without it the planner starts at now,
 * rounded forward to the next 5 minutes.
 */
export const showZonePlannerInput = z.object({
  zones: z.array(zoneSchema).min(1).max(8),
  time: z.string().min(10).max(64).optional(),
});

/**
 * A short code of the EDI timestamp tools: a UN/EDIFACT 2379 format code, an X12
 * 623 time code or an X12 1250 qualifier. Checks shape, not validity: a code
 * the library does not read is the widget's sentinel to show, never a schema
 * failure.
 */
const ediCodeSchema = z.string().min(1).max(8);

/**
 * The DTM Decoder: a UN/EDIFACT `DTM` segment, or a value and its 2379 format
 * code, classified by `classifyEdifactDtmFormat` and read by the parser of its
 * kind. `zone1` to `zone4` are zones the reader named,
 * to read an offsetless value in.
 */
export const showDtmDecoderInput = z.object({
  input: z.string().min(1).max(64),
  format: ediCodeSchema.optional(),
  zone1: zoneSchema.optional(),
  zone2: zoneSchema.optional(),
  zone3: zoneSchema.optional(),
  zone4: zoneSchema.optional(),
});

/**
 * The X12 Time Reader: an X12 date (element 373), time (element 337) and time
 * code (element 623), read by `parseX12DateAndTime` (or `parseX12Date` or
 * `parseX12Time`), `classifyX12TimeCode` and `x12TimeCodeOffset` or
 * `x12TimeCodeZone`, and optionally a `DTP` value (an element 1251 value and its
 * 1250 qualifier) classified and read by the parser of its kind. `zone` to `zone4` are zones the reader named, to
 * read a local time in. Every field is optional because any of the three
 * elements may be empty; one of the date, the time, or the `DTP` value is
 * needed, or the widget has nothing to read.
 */
export const showX12TimeReaderInput = z
  .object({
    date: z.string().min(1).max(64).optional(),
    time: z.string().min(1).max(64).optional(),
    timeCode: ediCodeSchema.optional(),
    zone: zoneSchema.optional(),
    zone2: zoneSchema.optional(),
    zone3: zoneSchema.optional(),
    zone4: zoneSchema.optional(),
    format: ediCodeSchema.optional(),
    value: z.string().min(1).max(64).optional(),
  })
  .refine(
    (v) =>
      v.date !== undefined || v.time !== undefined || v.value !== undefined,
    {
      message: "Send a date, a time or a DTP value.",
    },
  );

/**
 * The Demurrage Clock: a container's events, and the four clocks that run
 * between them, each read by `demurrageClock`. `direction` is required here as
 * it is in the library: the same clock runs between different events on each
 * leg, so a model must say which the reader meant and never infer it from the
 * events. `type` and `scope` are the library's names; a value it does not read is
 * the widget's sentinel to show, not a reason to refuse the call. Each `at` carries
 * its offset or `Z`. `zone` is the terminal's clock, a display zone that is not an
 * argument of the library call, and is passed only when the reader named one.
 */
export const showDemurrageClockInput = z.object({
  events: z
    .array(
      z.object({
        type: z.string().min(1).max(32),
        at: dateTimeSchema,
      }),
    )
    .min(1)
    .max(6),
  scope: z.enum(["demurrage", "detention", "storage", "combined"]),
  direction: z.enum(["import", "export"]),
  startEvent: z.enum(["discharged", "available"]).optional(),
  zone: zoneSchema.optional(),
});

/**
 * A place for `bolTimestamp`: an IANA zone id or a UTC offset (`+08:00`). This
 * checks shape only, as `zoneSchema` does, and it also takes an offset. A zone
 * the library does not read is not a reason to refuse the call: the B/L Date
 * Stamp shows its own `NO SIGNAL`, with the reason, which is the lesson.
 */
const placeSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(
    /^[A-Za-z0-9_+:-]+(\/[A-Za-z0-9_+-]+){0,2}$/,
    "must look like an IANA zone identifier or a UTC offset, e.g. Europe/London or +08:00",
  );

/**
 * The B/L Date Stamp: a moment, the event it stamps and the place of the event,
 * read by `bolTimestamp`. `value` carries its offset or `Z`. `timeZone` is the
 * place as the reader named it, a zone id or an offset, and is never guessed
 * from a port. `zone2` to `zone4` are other calendars to set beside it. `latest`
 * is the reader's own latest date allowed.
 */
export const showBlDateStampInput = z.object({
  value: dateTimeSchema,
  event: z.enum(["shippedOnBoard", "received", "issue"]),
  timeZone: placeSchema,
  zone2: placeSchema.optional(),
  zone3: placeSchema.optional(),
  zone4: placeSchema.optional(),
  latest: plainDateSchema.optional(),
});

/**
 * The EPCIS Event Reader: the two required time fields of a GS1 EPCIS event,
 * read by `parseEpcisEvent` and written back by `formatEpcisEvent`. Both values
 * are passed exactly as the reader gave them, and a value the library does not
 * read is the widget's `NO SIGNAL` to show, not a reason to refuse the call.
 * `eventTimeZoneOffset` is optional here because leaving it out is the lesson:
 * the library does not assume UTC, and the tool is never given a default.
 */
export const showEpcisEventReaderInput = z.object({
  eventTime: z.string().min(1).max(64),
  eventTimeZoneOffset: z.string().min(1).max(16).optional(),
});

/**
 * The Journey Split: the Delivery Scheduler's legs, with the journey's hours
 * sorted into moving and waiting. The legs are the same, so the schema is the
 * same one: `multimodalETA` takes the legs `scheduleDelivery` takes. `departure`
 * is optional on every leg here, as it is there, and which leg needs one is the
 * widget's sentinel to show.
 */
export const showJourneySplitInput = showDeliverySchedulerInput;

/**
 * The GNSS Week Decoder: a satellite week number and time of week read to UTC
 * on a rollover era, a RINEX navigation-file week, or a UTC instant turned into
 * each counter's week, time of week and era. The library takes an era as an
 * integer or `"rolling"`; a string keeps the schema flat for every provider.
 * The era is never defaulted, because the library requires it: `broadcast`
 * needs exactly one of `rolloverEra` and `rolloverNotBefore`. A value the
 * library does not read is the widget's `NO SIGNAL` to show, not a reason to
 * refuse the call.
 */
export const showGnssWeekDecoderInput = z
  .object({
    mode: z.enum(GNSS_DECODER_MODES),
    counter: z.enum(GNSS_WEEK_COUNTERS).optional(),
    system: z.enum(RINEX_WEEK_SYSTEMS).optional(),
    week: z.number().int().min(0).optional(),
    timeOfWeekSeconds: z.number().min(0).optional(),
    rolloverEra: z
      .string()
      .regex(/^(?:0|[1-9]\d{0,5}|rolling)$/)
      .optional(),
    rolloverNotBefore: z.string().min(10).max(64).optional(),
    utc: z.string().min(10).max(64).optional(),
  })
  .refine(
    (v) =>
      v.mode === "broadcast"
        ? v.counter !== undefined &&
          v.week !== undefined &&
          v.timeOfWeekSeconds !== undefined &&
          (v.rolloverEra === undefined) !== (v.rolloverNotBefore === undefined)
        : v.mode === "rinex"
          ? v.system !== undefined &&
            v.week !== undefined &&
            v.timeOfWeekSeconds !== undefined
          : v.utc !== undefined,
    {
      message:
        "broadcast needs counter, week, timeOfWeekSeconds and exactly one of rolloverEra and rolloverNotBefore; rinex needs system, week and timeOfWeekSeconds; utc needs utc.",
    },
  );

/**
 * The Satellite Clock Converter: one instant, as a UTC instant or a string
 * ending in the name of a time scale. The string is passed exactly as the
 * reader gave it; one the library does not read is the widget's `NO SIGNAL`.
 */
export const showSatelliteClockConverterInput = z.object({
  value: z.string().min(10).max(64),
});

/**
 * The GNSS Rollover Checker: a week counter and the firmware's era, given as
 * the build date the receiver counts from or as an era number, with the date
 * to check. Exactly one of the two era forms is required, and neither is
 * defaulted. `date` is left out for today.
 */
export const showGnssRolloverCheckerInput = z
  .object({
    counter: z.enum(GNSS_WEEK_COUNTERS),
    firmwareNotBefore: z.string().min(10).max(64).optional(),
    firmwareEra: z
      .string()
      .regex(/^(?:0|[1-9]\d{0,5})$/)
      .optional(),
    date: z.string().min(10).max(64).optional(),
  })
  .refine(
    (v) =>
      (v.firmwareNotBefore === undefined) !== (v.firmwareEra === undefined),
    {
      message: "Send exactly one of firmwareNotBefore and firmwareEra.",
    },
  );

/**
 * The Leap Second Timeline: a date for TAI - UTC, two dates to count the leap
 * seconds between, and a timestamp to check for a real 23:59:60. Each is
 * optional and at least one is needed. Dates are passed as the reader gave
 * them; one the library does not read is the widget's `NO SIGNAL`.
 */
export const showLeapSecondTimelineInput = z
  .object({
    date: z.string().min(10).max(64).optional(),
    check: z.string().min(10).max(64).optional(),
    from: z.string().min(10).max(64).optional(),
    to: z.string().min(10).max(64).optional(),
  })
  .refine(
    (v) =>
      v.date !== undefined ||
      v.check !== undefined ||
      v.from !== undefined ||
      v.to !== undefined,
    { message: "Send a date, a check, a from or a to." },
  );

/**
 * Elapsed vs. Clock Difference: two UTC instants, passed exactly as the reader
 * gave them.
 */
export const showElapsedVsClockInput = z.object({
  start: z.string().min(10).max(64),
  end: z.string().min(10).max(64),
});

/**
 * Stored Time Audit: the reader's stored RFC 9557 strings, one per line,
 * exactly as given (`line` picks which one to draw). The chat args are the
 * permalink args.
 */
export const showStoredTimeAuditInput = z.object({
  values: z
    .string()
    .min(1)
    .max(1000)
    // Not trimmed: the args are passed exactly as given. A blank list is
    // refused so the card opens on the reader's empty box, not a preset.
    .refine((s) => s.trim() !== "", { message: "Send at least one line." }),
  line: z
    .string()
    .regex(/^(?:[1-9]|1[0-2])$/)
    .optional(),
});

/**
 * Terrestrial Time Stack: one value exactly as the reader gave it, a UTC
 * instant or a string ending in TAI, TT or TCG. The chat args are the
 * permalink args; a blank value is left out.
 */
export const showTerrestrialTimeStackInput = z.object({
  value: z.string().max(64).optional(),
});

/**
 * TAI64N Log Reader: the reader's log lines, one per line, exactly as given
 * (`line` picks the row to draw, `instant` fills the writer). The chat args are
 * the permalink args.
 */
export const showTai64nLogReaderInput = z.object({
  values: z
    .string()
    .min(1)
    .max(1000)
    // Not trimmed: a leading space is part of the line. A blank list is refused.
    .refine((s) => s.trim() !== "", { message: "Send at least one line." }),
  line: z
    .string()
    .regex(/^(?:[1-9]|1[0-2])$/)
    .optional(),
  instant: z.string().max(64).optional(),
});

/**
 * FIX Timestamp Reader: the `UTCTimestamp` to read (`stamp`) and the instant to write at the
 * five precisions (`instant`). Neither is trimmed: the library reads the text as given, and a
 * stamp with a stray space is refused. The widget's permalink calls `instant` `write`.
 */
export const showFixTimestampReaderInput = z.object({
  stamp: z.string().max(64).optional(),
  instant: z.string().max(64).optional(),
});

/**
 * The HL7 Timestamp Reader: one HL7 v2 date-time (a `DTM`, or a `TS` with its degree of
 * precision after `^`), read by `parseHL7`. `zone1` to `zone4` are zones the reader named, to
 * read a value with no offset in. The value is kept as typed, so it is not trimmed. The widget
 * judges the value itself: one the library does not read is the widget's NO SIGNAL, not a
 * failed tool call.
 */
export const showHl7TimestampReaderInput = z.object({
  value: z.string().min(1).max(64),
  zone1: zoneSchema.optional(),
  zone2: zoneSchema.optional(),
  zone3: zoneSchema.optional(),
  zone4: zoneSchema.optional(),
});

/**
 * The FHIR Date Checker: one FHIR R4 `date`, `dateTime` or `instant` value, exactly as the reader
 * gave it. The value is kept as typed, so it is not trimmed. The widget judges the value itself:
 * one the library does not read is the widget's NO SIGNAL, not a failed tool call.
 */
export const showFhirDateCheckerInput = z.object({
  value: z.string().min(1).max(64),
});

/**
 * SSIM Date Reader: the SSIM text to read (`value`), the window its two-digit year is read in
 * (`yearWindow`: a first year or "rolling"), the locale the comparison passes the pattern
 * parser (`locale`) and an ISO date to write back (`date`). Nothing is trimmed, upper-cased or
 * defaulted: a call with no `yearWindow` opens with the window blank, and the chat never picks
 * a century. The widget's permalink calls `yearWindow` `window`.
 */
export const showSsimDateReaderInput = z
  .object({
    value: z.string().max(16).optional(),
    yearWindow: z
      .union([z.literal("rolling"), z.number().int().min(0).max(9900)])
      .optional(),
    locale: z.string().min(2).max(35).optional(),
    date: z.string().max(32).optional(),
  })
  .refine((a) => a.value !== undefined || a.date !== undefined, {
    message: "Give a value to read or a date to write.",
  });

/**
 * Julian Day Counter: the value to read (`value`), what it is (`read`: an instant, a JD, an MJD
 * or seconds since J2000.0) and the scale the days are counted on (`scale`). Nothing is trimmed
 * or corrected, and a scale the reader did not name is never filled in. The chat args are the
 * permalink args.
 */
export const showJulianDayCounterInput = z.object({
  value: z.string().max(64).optional(),
  read: z.enum(["instant", "jd", "mjd", "j2000"]).optional(),
  scale: z.enum(["UTC", "TAI", "TT", "TCG"]).optional(),
});

/**
 * The Double Precision Meter: how far a single Julian Date, an MJD and seconds since J2000.0
 * drift from the instant they encode. `value` is the UTC instant as the reader gave it; `scale`
 * only when they named one.
 */
export const showDoublePrecisionMeterInput = z.object({
  value: z.string().max(64).optional(),
  scale: z.enum(["UTC", "TAI", "TT", "TCG"]).optional(),
});

/**
 * Report Time Resolver: a METAR, SPECI or TAF time group (`group`) read against a reference the
 * reader states (`reference`), and NOTAM items B) and C) (`itemB`, `itemC`) read in a window the
 * reader states (`yearWindow`: a first year or "rolling"). Nothing is trimmed, upper-cased or
 * defaulted: a call with no `reference` opens with Reference blank, never now, and a call with no
 * `yearWindow` opens with the window blank. `metarPreset` and `notamPreset` open a section on one
 * of its presets. The widget's permalink calls these `ref`, `b`, `c` and `window`.
 */
export const showReportTimeResolverInput = z
  .object({
    group: z.string().max(16).optional(),
    reference: z.string().max(64).optional(),
    itemB: z.string().max(16).optional(),
    itemC: z.string().max(16).optional(),
    yearWindow: z
      .union([z.literal("rolling"), z.number().int().min(0).max(9900)])
      .optional(),
    metarPreset: z.string().max(32).optional(),
    notamPreset: z.string().max(32).optional(),
  })
  .strict();

/**
 * The CCSDS Time Code Decoder: one CCSDS 301.0-B-4 ASCII time code to read (`code`), an instant
 * to write as Code A and Code B (`instant`) and the number of fraction digits to write
 * (`digits`: "auto" or "0" to "9"). Neither text is trimmed or upper-cased: the library reads
 * the text as given. The chat args are the permalink args.
 */
export const showCcsdsTimeCodeDecoderInput = z.object({
  code: z.string().max(64).optional(),
  instant: z.string().max(64).optional(),
  digits: z
    .enum(["auto", "0", "1", "2", "3", "4", "5", "6", "7", "8", "9"])
    .optional(),
});

/**
 * The Code B Day Ruler: two years to compare (`year`, `compareYear`) and one day of the year
 * (`day`, 1 to 366). A year is passed as typed, so a blank or refused year stays the tool's own
 * state. The chat args are the permalink args.
 */
export const showCodeBDayRulerInput = z.object({
  year: z.number().int().min(1).max(9999).optional(),
  compareYear: z.number().int().min(1).max(9999).optional(),
  day: z.number().int().min(1).max(366).optional(),
});

/**
 * SWIFT Value Date Reader: the six-character value date to read (`value`) and an ISO date to
 * write back (`date`). Nothing is trimmed, upper-cased or repaired, and the chat never fills in
 * `value` from a date or `date` from a value.
 */
export const showSwiftValueDateReaderInput = z
  .object({
    value: z.string().max(16).optional(),
    date: z.string().max(32).optional(),
  })
  .refine((a) => a.value !== undefined || a.date !== undefined, {
    message: "Give a value date to read or an ISO date to write.",
  });

/**
 * GTFS Time Reader: a GTFS `Time` to read (`value`, such as 25:35:00), and the two numbers to
 * write one from (`seconds`, the written time less whole days, and `dayOverflow`, whole days past
 * the service day).
 * Every argument is a string of at most 16 characters, passed exactly as the reader gave it.
 * The chat never trims a value, never coerces a number, and never passes a zone or a date.
 */
export const showGtfsTimeReaderInput = z
  .object({
    value: z.string().max(16).optional(),
    seconds: z.string().max(16).optional(),
    dayOverflow: z.string().max(16).optional(),
  })
  .refine(
    (a) =>
      a.value !== undefined ||
      a.seconds !== undefined ||
      a.dayOverflow !== undefined,
    {
      message:
        "Give a GTFS time to read, or the seconds and days past the service day to write.",
    },
  );

/**
 * GTFS Service Day Clock: a service date (`serviceDate`), a stop time (`time`) and the agency's
 * zone (`timeZone`) to read, or one of the page's presets. Every string is passed exactly as the
 * reader gave it (at most 16, 16 and 64 characters), never trimmed or repaired, and the chat
 * never resolves an agency or a stop to a zone. `preset` is one of the page's ids
 * (`gtfs-service-day-clock.test.ts` holds this list to `PRESETS`).
 */
export const showGtfsServiceDayClockInput = z
  .object({
    serviceDate: z.string().max(16).optional(),
    time: z.string().max(16).optional(),
    timeZone: z.string().max(64).optional(),
    preset: z
      .enum([
        "spring-forward",
        "spring-start",
        "fall-back",
        "ordinary",
        "past-midnight",
        "lord-howe",
        "no-noon",
        "offset",
      ])
      .optional(),
  })
  .refine(
    (a) =>
      a.serviceDate !== undefined ||
      a.time !== undefined ||
      a.timeZone !== undefined ||
      a.preset !== undefined,
    {
      message:
        "Give a service date, a stop time and a zone, or a preset to open.",
    },
  );

/**
 * GTFS Trip Board: one trip's `stop_times.txt` rows with a header line (`stopTimes`, at most 2,000
 * characters), the service date (`date`) and the agency's zone (`zone`), or one of the page's
 * presets. Every string is passed exactly as the reader gave it, never trimmed or repaired, and the
 * chat never resolves a stop or an agency to a zone. `preset` is one of the page's ids
 * (`gtfs-trip-board.test.ts` holds this list to `PRESETS`).
 */
export const showGtfsTripBoardInput = z
  .object({
    stopTimes: z.string().max(2000).optional(),
    date: z.string().max(16).optional(),
    zone: z.string().max(64).optional(),
    preset: z
      .enum(["border", "night-train", "andes-june", "andes-january", "no-noon"])
      .optional(),
  })
  .refine(
    (a) =>
      a.stopTimes !== undefined ||
      a.date !== undefined ||
      a.zone !== undefined ||
      a.preset !== undefined,
    {
      message:
        "Give a trip's rows with a header line, a service date and a zone, or a preset to open.",
    },
  );

/**
 * PTP Clock Converter: a PTP timestamp to read (`seconds`, `nanoseconds` and the announced
 * `offset`), or a UTC `instant` to write one from. Every argument is a string, because JSON
 * carries no bigint, passed exactly as the reader gave it. The chat never coerces a number and
 * never checks a range: the library says what it takes.
 */
export const showPtpClockConverterInput = z
  .object({
    seconds: z.string().max(24).optional(),
    nanoseconds: z.string().max(24).optional(),
    offset: z.string().max(24).optional(),
    instant: z.string().max(64).optional(),
  })
  .refine(
    (a) =>
      a.instant !== undefined ||
      (a.seconds !== undefined &&
        a.nanoseconds !== undefined &&
        a.offset !== undefined),
    {
      message:
        "Give a PTP timestamp to read (seconds, nanoseconds and offset), or a UTC instant to write.",
    },
  );

/**
 * An `OperatingSchedule` as the reader typed it, JSON text and nothing else. Shared by every
 * chat tool that reads a schedule; the cap is the permalink's, so a link and a call agree.
 */
export const operatingScheduleTextSchema = z
  .string()
  .min(1)
  .max(SCHEDULE_TEXT_MAX);

/**
 * Operating Schedule Checker (CORE-115). The interval is never defaulted: a blank start or end
 * means the tool asks for one. `preset` ids are the presets file's, a test keeps them equal.
 */
export const showScheduleCheckerInput = z
  .object({
    schedule: operatingScheduleTextSchema.optional(),
    start: z.string().max(64).optional(),
    end: z.string().max(64).optional(),
    preset: z
      .enum([
        "tokyo-desk",
        "johannesburg-holidays",
        "london-weekday-8",
        "kolkata-annotated-holiday",
        "sao-paulo-two-overrides",
        "sydney-night-curfew",
      ])
      .optional(),
  })
  .refine((a) => a.schedule !== undefined || a.preset !== undefined, {
    message: "Give the schedule's JSON to check, or a preset.",
  });

/**
 * Opening Hours Board (CORE-115). Nothing is defaulted: a blank instant, week, duration or horizon
 * means the tool asks for one. `preset` ids are the Board's presets, a test keeps them equal.
 */
export const showOpeningHoursBoardInput = z
  .object({
    schedule: operatingScheduleTextSchema.optional(),
    from: z.string().max(64).optional(),
    to: z.string().max(64).optional(),
    weekOf: z.string().max(64).optional(),
    duration: z.string().max(64).optional(),
    within: z.string().max(64).optional(),
    disambiguation: z
      .enum(["compatible", "earlier", "later", "reject"])
      .optional(),
    preset: z
      .enum([
        "tokyo-desk",
        "johannesburg-holidays",
        "kolkata-annotated-holiday",
        "sao-paulo-two-overrides",
        "sydney-night-curfew",
      ])
      .optional(),
  })
  .refine((a) => a.schedule !== undefined || a.preset !== undefined, {
    message: "Give the schedule's JSON, or a preset.",
  });

/** Typed as the library's `IsoWeekday`, so a parsed shift is a `HolidayRule` shift. */
const isoWeekdaySchema = z
  .number()
  .int()
  .min(1)
  .max(7) as unknown as z.ZodType<IsoWeekday>;

/** Where a holiday on one weekday is observed. */
const observanceShiftSchema = z.union([
  z.literal("nextWorkingDay"),
  z.object({ next: isoWeekdaySchema }),
  z.object({ previous: isoWeekdaySchema }),
]);

/** An observance policy: ISO weekday keys, each with a shift. A weekday left
 * out moves nothing. */
const observancePolicySchema = z.object({
  1: observanceShiftSchema.optional(),
  2: observanceShiftSchema.optional(),
  3: observanceShiftSchema.optional(),
  4: observanceShiftSchema.optional(),
  5: observanceShiftSchema.optional(),
  6: observanceShiftSchema.optional(),
  7: observanceShiftSchema.optional(),
});

/** A day of the month, or `-1` for its last. */
const monthDaySchema = z.union([
  z.number().int().min(1).max(31),
  z.literal(-1),
]);

/** The `version` each computed calendar that has one takes. */
const COMPUTED_VERSIONS = COMPUTED_CALENDARS.flatMap((c) =>
  c.version === undefined
    ? []
    : [`${c.id}: ${c.version.choices.map((v) => v.value).join(" | ")}`],
).join("; ");

/**
 * One holiday rule as plain data: the library's rule, except that the two computed kinds name a
 * calendar or a cycle and the tool builds their functions.
 */
const holidayRuleSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("fixed"),
    name: z.string().max(64),
    month: z.number().int().min(1).max(12),
    day: monthDaySchema,
    observed: observancePolicySchema.optional(),
  }),
  z.object({
    kind: z.literal("calendarFixed"),
    name: z.string().max(64),
    calendar: z.string().min(1).max(32),
    monthCode: z.string().regex(/^M\d{2}L?$/),
    day: monthDaySchema,
    observed: observancePolicySchema.optional(),
  }),
  z.object({
    kind: z.literal("computedFixed"),
    name: z.string().max(64),
    calendar: z.enum(
      COMPUTED_CALENDARS.map((c) => c.id) as [string, ...string[]],
    ),
    version: z.string().max(64).optional().describe(COMPUTED_VERSIONS),
    fortnight: z
      .string()
      .max(16)
      .optional()
      .describe("shukla or krishna; thva or ga for nepal-sambat"),
    monthCode: z.string().regex(/^M\d{2}L?$/),
    day: z.union([z.number().int().min(1).max(32), z.literal(-1)]),
    observed: observancePolicySchema.optional(),
  }),
  z.object({
    kind: z.literal("computedCycle"),
    name: z.string().max(64),
    cycle: z.enum(["balinese-pawukon", "javanese-weton"]),
    /** ISO weekday, 1 to 7. */
    dayOfWeek: isoWeekdaySchema,
    wuku: z.number().int().min(1).max(30).optional(),
    pasaran: z.number().int().min(1).max(5).optional(),
    observed: observancePolicySchema.optional(),
  }),
  z.object({
    kind: z.literal("nthWeekday"),
    name: z.string().max(64),
    month: z.number().int().min(1).max(12),
    weekday: isoWeekdaySchema,
    n: z.union([z.number().int().min(-5).max(5), z.literal("last")]),
  }),
  z.object({
    kind: z.literal("easterRelative"),
    name: z.string().max(64),
    offsetDays: z.number().int().min(-400).max(400),
    computus: z.enum(["gregory", "julian"]),
  }),
  z.object({
    kind: z.literal("dates"),
    name: z.string().max(64),
    dates: z.array(plainDateSchema).max(60),
  }),
]);

/**
 * The Holiday Rule Builder: the rules, the weekend, a year and a zone, exactly
 * as the reader gave them. The rules are never invented. A rule list is cut at
 * the widget's own row limit. The chat args are the permalink args.
 */
export const showHolidayRuleBuilderInput = z.object({
  rules: z.array(holidayRuleSchema).min(1).max(12).optional(),
  weekend: z.array(isoWeekdaySchema).max(7).optional(),
  year: z.number().int().min(1900).max(2100).optional(),
  zone: zoneSchema.optional(),
});

/**
 * The Observance Comparator: one to three holidays as month and day, the years
 * to compare and the weekend, with up to four policies the reader gave.
 */
export const showObservanceComparatorInput = z.object({
  holidays: z
    .array(
      z.object({
        month: z.number().int().min(1).max(12),
        day: z.number().int().min(1).max(31),
      }),
    )
    .min(1)
    .max(3)
    .optional(),
  years: z
    .object({
      from: z.number().int().min(1900).max(2100),
      to: z.number().int().min(1900).max(2100),
    })
    .optional(),
  weekend: z.array(isoWeekdaySchema).max(7).optional(),
  policies: z.array(observancePolicySchema).min(1).max(4).optional(),
  year: z.number().int().min(1900).max(2100).optional(),
});

/** The Easter offsets Moving Feasts has a row for (`FEAST_OFFSETS`). */
const FEAST_OFFSET_DAYS: readonly number[] = [-46, -2, 0, 1, 39, 49, 50];

/**
 * Moving Feasts: a year, with the Easter offsets and the weekday-in-month rule
 * the reader named. Each is optional; the widget fills the rest with its first
 * example. An offset the widget has no row for is refused here, so the model
 * hears why rather than the widget showing its defaults.
 */
export const showMovingFeastsInput = z.object({
  year: z.number().int().min(1900).max(2100).optional(),
  offsets: z
    .array(z.number().int())
    .max(7)
    .refine((list) => list.every((n) => FEAST_OFFSET_DAYS.includes(n)), {
      message: `Each offset is one of ${FEAST_OFFSET_DAYS.join(", ")}.`,
    })
    .optional(),
  month: z.number().int().min(1).max(12).optional(),
  weekday: isoWeekdaySchema.optional(),
  n: z.union([z.number().int().min(-5).max(5), z.literal("last")]).optional(),
});

/**
 * Canada 2026 clock-change checker: optionally one zone to pin on its map.
 *
 * The id is checked against the checker's own list (`canada-zones.json`) in the Worker's
 * `execute` and the registry's `validate`, not here: a zone outside the list is a call to
 * refuse with a reason, not a malformed one.
 */
export const showCanadaClockChangeInput = z.object({
  zone: zoneSchema.optional(),
});

/**
 * Duration Parser Bench: the reader's duration string exactly as given (never
 * trimmed or corrected: a leading space is a case the bench shows). The chat
 * args are the permalink args.
 */
export const showDurationParserBenchInput = z.object({
  text: z.string().min(1).max(64),
  locale: z.string().min(2).max(35).optional(),
});

/** What is wrong with an ID Timestamp Decoder call; empty when it is sound. */
export function idDecoderProblems(v: unknown): string[] {
  const a = (v ?? {}) as Record<string, unknown>;
  const out: string[] = [];
  const id = a["id"];
  if (typeof id !== "string" || id === "")
    out.push("id must be text, not blank.");
  else if (id.length > 96) out.push("id is at most 96 characters.");
  const layout: [string, RegExp][] = [
    ["epochMs", /^-?\d{1,16}$/],
    ["shift", /^\d{1,2}$/],
    ["timestampBits", /^\d{1,2}$/],
  ];
  for (const [key, grammar] of layout) {
    const value = a[key];
    if (
      value !== undefined &&
      (typeof value !== "string" || !grammar.test(value))
    ) {
      out.push(`${key} must be a whole number as text.`);
    }
  }
  return out;
}

/**
 * ID Timestamp Decoder: an identifier exactly as the reader gave it (never
 * trimmed or re-cased: the decoders judge the strict form), and the Snowflake
 * layout only when the reader gave one. The chat args are the permalink args.
 */
export const showIdTimestampDecoderInput = z.object({
  id: z.string().min(1).max(96),
  epochMs: z
    .string()
    .regex(/^-?\d{1,16}$/)
    .optional(),
  shift: z
    .string()
    .regex(/^\d{1,2}$/)
    .optional(),
  timestampBits: z
    .string()
    .regex(/^\d{1,2}$/)
    .optional(),
});

const BRIDGE_UNITS = ["second", "millisecond", "microsecond", "nanosecond"];
const BRIDGE_INT96_FORMS = ["record", "bytes"];

/**
 * The same grammars the widget reads a field with (`column-timestamp-bridge.ts`),
 * so a field the widget would answer "Type a whole number" to is refused here
 * with a reason the model can act on, not shown as a silent blank.
 */
const BRIDGE_FIELD_GRAMMAR: Readonly<Record<string, [RegExp, string]>> = {
  julianDay: [/^-?\d{1,11}$/, "a whole number of up to 11 digits"],
  nanos: [/^-?\d{1,11}$/, "a whole number of up to 11 digits"],
  durNanos: [/^-?\d{1,11}$/, "a whole number of up to 11 digits"],
  nanosOfDay: [/^-?\d{1,20}$/, "a whole number of up to 20 digits"],
  int64: [/^-?\d{1,20}$/, "a whole number of up to 20 digits"],
  seconds: [/^-?\d{1,20}$/, "a whole number of up to 20 digits"],
  durSeconds: [/^-?\d{1,20}$/, "a whole number of up to 20 digits"],
  bytes: [/^[0-9a-fA-F]{24}$/, "24 hex digits"],
};

/**
 * What is wrong with a Column Timestamp Bridge call, as sentences; empty when
 * it is sound. The schema and the Worker both ask, so a direct call is held to
 * the same rules. Contradictions are refused rather than guessed at: a field
 * the mode or form does not read would be dropped without a word. The widget
 * still judges every range itself.
 */
export function columnBridgeProblems(v: Record<string, unknown>): string[] {
  const text = (k: string) =>
    typeof v[k] === "string" ? (v[k] as string) : "";
  const given = (k: string) => text(k) !== "";
  const storedKeys = [
    "julianDay",
    "nanosOfDay",
    "bytes",
    "int64",
    "seconds",
    "nanos",
    "durSeconds",
    "durNanos",
  ];
  const stored = storedKeys.some(given);
  const out: string[] = [];
  if (!given("value") && !stored) {
    out.push("Send a value, or a stored value to decode.");
  }
  if (v["value"] !== undefined && typeof v["value"] !== "string") {
    out.push("value must be text.");
  }
  if (
    v["mode"] !== undefined &&
    v["mode"] !== "encode" &&
    v["mode"] !== "decode"
  ) {
    out.push("mode is encode or decode.");
  }
  if (v["unit"] !== undefined && !BRIDGE_UNITS.includes(v["unit"] as string)) {
    out.push(`unit is one of ${BRIDGE_UNITS.join(", ")}.`);
  }
  if (
    v["int96Form"] !== undefined &&
    !BRIDGE_INT96_FORMS.includes(v["int96Form"] as string)
  ) {
    out.push("int96Form is record or bytes.");
  }
  for (const key of storedKeys) {
    const [grammar, words] = BRIDGE_FIELD_GRAMMAR[key]!;
    if (given(key) && !grammar.test(text(key))) {
      out.push(`${key} must be ${words}.`);
    }
  }
  if (v["mode"] === "encode" && stored) {
    out.push("Stored values need mode decode. Leave mode out or send decode.");
  }
  if (v["mode"] === "decode" && given("value")) {
    out.push("value is for encode mode. Decode reads the stored-value fields.");
  }
  if (v["mode"] === undefined && given("value") && stored) {
    out.push("value (encode) and stored values (decode) disagree: send mode.");
  }
  if (v["int96Form"] === "record" && given("bytes")) {
    out.push("bytes needs int96Form bytes. Leave int96Form out or send bytes.");
  }
  const record = given("julianDay") || given("nanosOfDay");
  if (v["int96Form"] === "bytes" && record) {
    out.push("julianDay and nanosOfDay need int96Form record.");
  }
  if (given("bytes") && record) {
    out.push(
      "Send the INT96 as bytes or as julianDay and nanosOfDay, not both.",
    );
  }
  return out;
}

/**
 * Column Timestamp Bridge: an instant (or a wall time) exactly as the reader gave
 * it, the Arrow column's unit and timezone, and an ISO duration. Or stored
 * values to read back. Every key is the permalink key, so a chat call and a
 * shared link say the same thing. The widget judges every value itself, so the
 * schema checks length and shape only.
 */
const short = z.string().max(96).optional();
export const showColumnTimestampBridgeInput = z
  .object({
    mode: z
      .enum(["encode", "decode"])
      .optional()
      .describe(
        "encode (default when value is given): convert one instant, which needs value. decode: read stored values, which needs at least one stored-value field. Optional: stored values alone select decode.",
      ),
    value: short.describe(
      "Required in encode mode: an ISO instant, or a zoneless wall time to show an Arrow column with no timezone. Exactly as the reader gave it.",
    ),
    unit: z
      .enum(["second", "millisecond", "microsecond", "nanosecond"])
      .optional()
      .describe("The Arrow column's unit (default second)."),
    zone: short.describe(
      "The Arrow column's IANA timezone. Leave out for a zoneless column; send only when the reader named one.",
    ),
    duration: short.describe(
      "Optional in encode mode: an ISO 8601 duration to show as a protobuf Duration.",
    ),
    int96Form: z
      .enum(["record", "bytes"])
      .optional()
      .describe(
        "Decode mode: record (julianDay and nanosOfDay) or bytes (the 12 stored bytes). Optional: bytes alone selects bytes.",
      ),
    julianDay: short.describe(
      "Decode mode, INT96 record: the whole-number Julian day.",
    ),
    nanosOfDay: short.describe(
      "Decode mode, INT96 record: the whole-number nanoseconds into that day.",
    ),
    bytes: short.describe(
      "Decode mode, INT96 bytes: 24 hex digits, the 12 stored bytes in file order.",
    ),
    int64: short.describe(
      "Decode mode: an Arrow int64 count in the unit, a whole number.",
    ),
    seconds: short.describe("Decode mode: a protobuf Timestamp's seconds."),
    nanos: short.describe(
      "Decode mode: a protobuf Timestamp's nanos, 0 to 999999999.",
    ),
    durSeconds: short.describe("Decode mode: a protobuf Duration's seconds."),
    durNanos: short.describe(
      "Decode mode: a protobuf Duration's nanos, signed like its seconds.",
    ),
  })
  .superRefine((v, ctx) => {
    for (const message of columnBridgeProblems(v)) {
      ctx.addIssue({ code: "custom", message });
    }
  });

/**
 * Morocco 2026 clock-change checker: optionally one zone to pin on its map. Checked against the
 * checker's own list (`morocco-region-zones.json`) in the Worker and the registry, like Canada's.
 */
export const showMoroccoClockChangeInput = z.object({
  zone: zoneSchema.optional(),
});

/**
 * Sunshine Protection Act checker: the view to open, and optionally the one place to pin. The top
 * level is an object because tool calling wants one; the view is a union, so a zone cannot ride
 * along with the states view. A zone is checked against the page's own list (`us-region-zones.json`)
 * and a state against its 56 codes in the Worker and the registry.
 */
export const showUsSunshineProtectionActInput = z.object({
  view: z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("today"), zone: zoneSchema.optional() }),
    z.object({
      kind: z.literal("proposals"),
      state: z
        .string()
        .regex(/^[A-Z]{2}$/)
        .optional(),
    }),
  ]),
});

/**
 * What is wrong with a Cron in a Zone call, as sentences; empty when it is sound.
 * The schema and the Worker both ask, so a direct call is held to the same rules.
 * The cron grammar is never checked here: a line the library refuses is the
 * widget's NO SIGNAL to show, not a failed tool call.
 */
export function cronZoneProblems(v: Record<string, unknown>): string[] {
  const out: string[] = [];
  const line = v["line"];
  if (typeof line !== "string" || line === "" || line.length > 64) {
    out.push(
      "line is the cron line exactly as the reader wrote it, 1 to 64 characters.",
    );
  }
  const zone = v["zone"];
  if (
    zone !== undefined &&
    (typeof zone !== "string" || zone === "" || zone.length > 64)
  ) {
    out.push(
      "zone is an IANA time zone id, sent only when the reader named it.",
    );
  }
  const year = v["year"];
  if (
    typeof year !== "number" ||
    !Number.isInteger(year) ||
    year < 1900 ||
    year > 2100
  ) {
    out.push("year is required: a whole year from 1900 to 2100, such as 2024.");
  }
  const change = v["change"];
  if (
    change !== undefined &&
    !(typeof change === "string" && /^(?:[1-9]|1\d|20)$/.test(change))
  ) {
    out.push('change is a digit string from "1" to "20".');
  }
  const after = v["after"];
  if (after !== undefined && (typeof after !== "string" || after.length > 64)) {
    out.push("after is an instant of up to 64 characters.");
  }
  return out;
}

/**
 * Cron in a Zone: a cron line, a zone, a year and which of that year's clock
 * changes to draw. Every key is the permalink key. The widget judges the line,
 * the zone and the instant itself, so the schema checks shape only.
 */
export const showCronInAZoneInput = z
  .object({
    line: z
      .string()
      .min(1)
      .max(64)
      .describe(
        "The five-field cron line exactly as the reader wrote it, never corrected.",
      ),
    zone: z
      .string()
      .min(1)
      .max(64)
      .optional()
      .describe(
        "An IANA time zone id. Send one only when the reader named the zone; the widget starts on Europe/London otherwise.",
      ),
    year: z
      .number()
      .int()
      .min(1900)
      .max(2100)
      .describe(
        "The year whose clock changes to draw. Required, with no default.",
      ),
    change: z
      .string()
      .regex(/^(?:[1-9]|1\d|20)$/)
      .optional()
      .describe(
        'Which of the year\'s clock changes, in time order: "1" is the first, "2" the second. Default "1".',
      ),
    after: z
      .string()
      .max(64)
      .optional()
      .describe(
        "Optional: an instant. The two next-run lists start strictly after it.",
      ),
  })
  .superRefine((v, ctx) => {
    for (const message of cronZoneProblems(v)) {
      ctx.addIssue({ code: "custom", message });
    }
  });

/**
 * Leap-Day Birthday: a yearly date (a month-day, a date of birth or a date-time),
 * an optional year and an optional locale. Every key is the permalink key. The
 * widget judges the value, the year and the locale itself, so the schema checks
 * shape only: a date the library refuses is the widget's NO SIGNAL to show, not
 * a failed tool call.
 */
export const showLeapDayBirthdayInput = z.object({
  value: z
    .string()
    .min(1)
    .max(64)
    .describe(
      "The date exactly as the reader gave it: --MM-DD, MM-DD, a date such as 2000-02-29 or a date-time. Never corrected, and never a date the reader did not give.",
    ),
  year: z
    .number()
    .int()
    .min(-271821)
    .max(275760)
    .optional()
    .describe(
      "The first of the eight years to draw. Send it only when the reader named a year; the tool starts on the reader's current year otherwise.",
    ),
  locale: z
    .string()
    .min(1)
    .max(64)
    .regex(/^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8}){0,4}$/)
    .optional()
    .describe(
      "A BCP 47 language tag such as de-DE. Send it only when the reader named a language; never infer it from a name or a place.",
    ),
});

/**
 * Expiry Calculator: one length of time, from a date or from now, in the four forms a
 * receiver wants. Every key is the permalink key. The widget judges the amount, the unit and
 * the start itself, so the schema checks shape only: a length or a start the library refuses
 * is the widget's `no result` to show, not a failed tool call.
 */
export const showExpiryCalculatorInput = z.object({
  amount: z
    .number()
    .int()
    .describe(
      "The length, a whole number in the unit. A negative amount is allowed with a start and has no result from now.",
    ),
  unit: z
    .enum(["years", "months", "weeks", "days", "hours", "minutes"])
    .describe("The unit of the length."),
  start: z
    .string()
    .min(1)
    .max(64)
    .optional()
    .describe(
      "A UTC instant such as 2027-06-15T12:00:00Z, exactly as the reader gave it. Send it only when the reader named a start; none means now, and a negative amount needs one.",
    ),
});

/**
 * What is wrong with a Database Timestamp Reader call, as sentences; empty when it is sound.
 * The schema and the Worker both ask, so a direct call is held to the same rules. A value the
 * form has no field for, a missing value, or a zone on a form that reads none is refused, never
 * dropped. The reader judges every value itself.
 */
export function databaseFormProblems(v: Record<string, unknown>): string[] {
  const form = typeof v["form"] === "string" ? formOf(v["form"]) : undefined;
  if (form === undefined) return [];
  const given = ["value", "value2", "value3"].filter(
    (k) => v[k] !== undefined,
  ).length;
  const out: string[] = [];
  if (given !== form.fields.length) {
    out.push(
      `${form.id} takes ${form.fields.length} value${form.fields.length === 1 ? "" : "s"} (${form.fields.map((f) => f.label).join(", ")}) and the call gave ${given}.`,
    );
  }
  if (v["zone"] !== undefined && !form.zone) {
    out.push(
      `${form.id} has no session time zone field; send zone only for a form that reads one.`,
    );
  }
  return out;
}

/**
 * Database Timestamp Reader: one value a database driver returned, in the form the reader's
 * database and type select. Every key is the permalink key. The reader judges every value
 * itself, so the schema checks length and shape only.
 */
export const showDatabaseTimestampReaderInput = z
  .object({
    form: z
      .enum(DB_FORMS.map((f) => f.id) as [string, ...string[]])
      .describe(
        "The form the reader's database and type select, by id. Never guess a form the reader did not name or show.",
      ),
    value: z
      .string()
      .max(96)
      .describe(
        "The first value, exactly as the reader gave it, never trimmed or corrected.",
      ),
    value2: z
      .string()
      .max(96)
      .optional()
      .describe(
        "The second value, only for a form with two fields, exactly as given.",
      ),
    value3: z
      .string()
      .max(96)
      .optional()
      .describe(
        "The third value, only for a form with three fields, exactly as given.",
      ),
    zone: z
      .string()
      .optional()
      .describe(
        "The session time zone, only for MySQL TIMESTAMP and only when the reader named it. Never infer it from a place, a server or a vendor default.",
      ),
  })
  .superRefine((v, ctx) => {
    for (const message of databaseFormProblems(v)) {
      ctx.addIssue({ code: "custom", message });
    }
  });

export type DoxToolName =
  | "showGlobe"
  | "showDstInspector"
  | "showIntervalVisualizer"
  | "showConverterBench"
  | "showDwellLedger"
  | "showFreeTimeLedger"
  | "showBillingDeadlines"
  | "showDeliveryScheduler"
  | "showConnectionChecker"
  | "showTimetableReader"
  | "showCrossingClock"
  | "showCutoffStack"
  | "showCutoffRuler"
  | "showCutoffCountdown"
  | "showPunctualityBoard"
  | "showEtaDrift"
  | "showDepartureBoard"
  | "showZonePlanner"
  | "showDtmDecoder"
  | "showX12TimeReader"
  | "showDemurrageClock"
  | "showBlDateStamp"
  | "showEpcisEventReader"
  | "showJourneySplit"
  | "showGnssWeekDecoder"
  | "showSatelliteClockConverter"
  | "showGnssRolloverChecker"
  | "showLeapSecondTimeline"
  | "showElapsedVsClock"
  | "showStoredTimeAudit"
  | "showHolidayRuleBuilder"
  | "showObservanceComparator"
  | "showMovingFeasts"
  | "showCanadaClockChange"
  | "showDurationParserBench"
  | "showIdTimestampDecoder"
  | "showColumnTimestampBridge"
  | "showMoroccoClockChange"
  | "showCronInAZone"
  | "showLeapDayBirthday"
  | "showExpiryCalculator"
  | "showDatabaseTimestampReader"
  | "showTai64nLogReader"
  | "showTerrestrialTimeStack"
  | "showFixTimestampReader"
  | "showHl7TimestampReader"
  | "showSsimDateReader"
  | "showReportTimeResolver"
  | "showJulianDayCounter"
  | "showDoublePrecisionMeter"
  | "showCcsdsTimeCodeDecoder"
  | "showCodeBDayRuler"
  | "showFhirDateChecker"
  | "showSwiftValueDateReader"
  | "showGtfsTimeReader"
  | "showUsSunshineProtectionAct"
  | "showGtfsServiceDayClock"
  | "showGtfsTripBoard"
  | "showPtpClockConverter"
  | "showScheduleChecker"
  | "showOpeningHoursBoard"
  | "showLunarNewYearFinder"
  | "showCalendarConverter"
  | "showLunarBirthday"
  | "showCalendricalConverter"
  | "showCalendricalBench"
  | "showCalendarLagRuler"
  | "showFixedFeastFinder"
  | "showNineteenDayYear"
  | "showTwinBirthdaysFinder"
  | "showSunsetDaySwitch"
  | "showLunarCalendarsCompared"
  | "showLunarAnniversaryDates"
  | "showLunarWallCalendar"
  | "showNewYearInsideTagu"
  | "showWatatYearMap"
  | "showWaxingAndWaningDates"
  | "showLentWindow"
  | "showMayaCorrelationSplit"
  | "showCalendarRoundFinder"
  | "showLongCountOdometer"
  | "showMayaTwinWheels"
  | "showWinter2033Split"
  | "showRokuyoDayFinder"
  | "showRokuyoCalendar"
  | "showHolyDayAcrossThreeCalendars"
  | "showFourMoonDaysPlanner"
  | "showBuddhistYearCheck"
  | "showSameLunarDay"
  | "showSkippedAndRepeatedDays"
  | "showLosarAndTsagaanSar"
  | "showAlmanacYearGrid"
  | "showBanglaRuleSplit"
  | "showOneDayThreeMonthNames"
  | "showBikramSambatDateCheck"
  | "showWhenEachSolarMonthBegins"
  | "showIndiaAndNepalDayByDay"
  | "showOneFestivalThreeDates"
  | "showPrintedBanglaDateCheck"
  | "showPrintedNanakshahiDateCheck"
  | "showNanakshahiDatesAcrossYears"
  | "showWhere29FebruaryGoes"
  | "showBanglaAnniversaryDates"
  | "showCrescentMonthStarts"
  | "showAnnouncedMonthStart"
  | "showRamadanAcrossYears"
  | "showCrescentThresholdMap"
  | "showDaysBeforeNewYear"
  | "showBirthdayBySunrise"
  | "showPawukonCycleMap"
  | "showGalunganAcrossTheYears"
  | "showTenWeeksSideBySide"
  | "showBalineseBirthday"
  | "showJavaneseMonthStarts"
  | "showEightYearWindu"
  | "showWetonWheel"
  | "showOneDayTwoKurup";

/** The preset id every tool page with presets takes; the page lists the ids. */
const presetArg = z
  .string()
  .min(1)
  .max(64)
  .optional()
  .describe("A preset id the tool page lists. Send it only when it fits.");

/** A locale for a written date, passed as typed; the library judges it. */
const localeArg = z
  .string()
  .min(1)
  .max(35)
  .optional()
  .describe(
    "A BCP 47 locale for the written date, such as en, de or ru. Send it only when the reader named a language.",
  );

/**
 * Lunar New Year Finder: an optional year, an optional strip calendar and an optional preset
 * id. Every key is the permalink key. The widget judges the year itself, so the schema checks
 * shape only.
 */
export const showLunarNewYearFinderInput = z.object({
  year: z
    .number()
    .int()
    .min(-271821)
    .max(275760)
    .optional()
    .describe(
      "The year to read. Send it only when the reader named a year; the tool starts on the reader's current year otherwise.",
    ),
  calendar: z
    .enum(["chinese", "dangi"])
    .optional()
    .describe(
      "The calendar whose months the strip lists: chinese, or dangi for the Korean calendar. Send it only when the reader named one.",
    ),
  preset: presetArg,
});

/**
 * Calendar Converter: an optional date, calendar and locale, and an optional preset id. Every
 * key is the permalink key. The date is passed as typed and the library judges it, so the schema
 * checks shape only.
 */
export const showCalendarConverterInput = z.object({
  date: z
    .string()
    .max(64)
    .optional()
    .describe(
      "The ISO date to convert, YYYY-MM-DD, as the reader gave it. Send it only when the reader named a date.",
    ),
  calendar: z
    .enum(CALENDAR_SYSTEMS)
    .optional()
    .describe(
      "The calendar to show the date in. Send it only when the reader named one; never choose one for them.",
    ),
  locale: z
    .string()
    .min(1)
    .max(35)
    .optional()
    .describe(
      "A BCP 47 locale for the written date, such as zh, ko or he. Send it only when the reader named a language.",
    ),
  preset: presetArg,
});

/**
 * Calendrical Converter: an optional ISO date and locale, and an optional preset id. Every key
 * is the permalink key. The date is passed as typed and the library judges it, so the schema
 * checks shape only.
 */
export const showCalendricalConverterInput = z.object({
  date: z
    .string()
    .max(64)
    .optional()
    .describe(
      "The ISO date to convert, YYYY-MM-DD, as the reader gave it. Send it only when the reader named a date.",
    ),
  locale: localeArg,
  preset: presetArg,
});

/**
 * Calendrical Arithmetic Bench: an optional start date, operation, amounts, overflow, diff-back
 * unit and locale, and an optional preset id. Every key is the permalink key. Text is passed as
 * typed and the library judges it, so the schema checks shape only.
 */
export const showCalendarLagRulerInput = z.object({
  year: z
    .union([z.number().int().min(-271821).max(275760), z.string().max(16)])
    .optional()
    .describe(
      "The year to read, as the reader gave it. Send it only when the reader named a year; the tool starts on the reader's current year otherwise.",
    ),
  preset: presetArg,
});

/**
 * Nineteen-Day Year: an optional year, day of the year and locale, and an optional preset id.
 * Every key is the permalink key. Text is passed as typed and the library judges it, so the schema
 * checks shape only.
 */
export const showNineteenDayYearInput = z.object({
  year: z
    .string()
    .max(16)
    .optional()
    .describe(
      "The Baháʼí year, as the reader gave it. Send it only when the reader named a year; the tool starts on today's Baháʼí year otherwise.",
    ),
  day: z
    .string()
    .max(16)
    .optional()
    .describe(
      "The day of the year, counted from 1, as the reader gave it. A day outside the year is refused. Send it only when the reader named a day.",
    ),
  locale: localeArg,
  preset: presetArg,
});

/**
 * Twin Birthdays Finder: an optional Badíʿ year or ISO year, weekend and locale, and an optional
 * preset id. Every key but `isoYear` is the permalink key. Text is passed as typed and the library
 * judges it, so the schema checks shape only.
 */
export const showTwinBirthdaysFinderInput = z.object({
  year: z
    .string()
    .max(16)
    .optional()
    .describe(
      "The Baháʼí (Badíʿ) year, as the reader gave it. Send it only when the reader named a Baháʼí year; the tool starts on today's Baháʼí year otherwise.",
    ),
  isoYear: z
    .string()
    .max(16)
    .optional()
    .describe(
      "The ISO year the two days fall in, as the reader gave it. The tool reads the Baháʼí year of 1 November of that year. Send it only when the reader named an ISO year and no Baháʼí year.",
    ),
  weekend: z
    .string()
    .max(16)
    .optional()
    .describe(
      'The weekend as ISO weekday numbers: "6,7" for Saturday and Sunday, "5,6" for Friday and Saturday, "7" for Sunday only. Send it only when the reader named a weekend.',
    ),
  locale: localeArg,
  preset: presetArg,
});

/**
 * Sunset Day Switch: an optional local moment, the sunset time of that day, and an optional
 * preset id. Text is passed as typed and the library judges it, so the schema checks shape only.
 * A moment with no sunset opens the tool awaiting one: the tool never supplies a sunset time.
 */
export const showSunsetDaySwitchInput = z.object({
  moment: z
    .string()
    .max(96)
    .optional()
    .describe(
      "The local moment as a date, a time and a time zone, for example 2026-12-20T23:00:00+00:00[Europe/London]. Send it only when the reader named a moment; a time with no zone is read as UTC.",
    ),
  sunset: z
    .string()
    .max(16)
    .optional()
    .describe(
      "The sunset time that day for the reader's place, as HH:MM in the moment's own local time. Send it only when the reader gave it. Never work one out or guess one: leave it out and the tool asks the reader.",
    ),
  preset: presetArg,
});

/**
 * Fixed Feast Finder: an optional month code, day, year and locale, and an optional preset id.
 * Every key is the permalink key. Text is passed as typed and the library judges it, so the schema
 * checks shape only.
 */
export const showFixedFeastFinderInput = z.object({
  monthCode: z
    .string()
    .max(8)
    .optional()
    .describe(
      "The month code, M01 to M12, as the reader gave it. Send it only when the reader named a month.",
    ),
  day: z
    .string()
    .max(8)
    .optional()
    .describe(
      "The day of the month, as the reader gave it. Send it only when the reader named a day.",
    ),
  year: z
    .string()
    .max(16)
    .optional()
    .describe(
      "The year to read, as the reader gave it. Send it only when the reader named a year.",
    ),
  locale: localeArg,
  preset: z
    .enum(FEAST_PRESETS.map((p) => p.id) as [FeastPresetId, ...FeastPresetId[]])
    .optional()
    .describe("A preset id the tool page lists. Send it only when it fits."),
});

/** One key of a crescent criterion, passed as typed: the library judges it. */
const crescentArg = (max: number, what: string) =>
  z
    .string()
    .max(max)
    .optional()
    .describe(
      `${what}, as the reader gave it. Never supply one the reader did not name.`,
    );

/**
 * The criterion keys the crescent tools share, spread into each tool's input. Every key is the
 * permalink key.
 */
export const crescentShape = {
  example: crescentArg(32, "The id of an example the tool page lists"),
  altitude: crescentArg(16, "The least altitude of the Moon, in degrees"),
  elongation: crescentArg(
    16,
    "The least elongation of the Moon from the Sun, in degrees",
  ),
  altitudeFrame: crescentArg(
    16,
    'How altitude is measured, "topocentric" or "geocentric"',
  ),
  elongationFrame: crescentArg(
    16,
    'How elongation is measured, "topocentric" or "geocentric"',
  ),
  latitude: crescentArg(16, "The place's latitude, in degrees north"),
  longitude: crescentArg(16, "The place's longitude, in degrees east"),
  zone: crescentArg(64, "The place's IANA time zone"),
};

/**
 * Crescent Month Starts: a year, which sources are on and which month is shown, or a preset id,
 * with one criterion of the reader's own. Every key is the permalink key.
 */
export const showCrescentMonthStartsInput = z.object({
  preset: presetArg,
  year: crescentArg(
    16,
    `The year of the Islamic calendar, ${CRESCENT_RANGE.firstYear} to ${CRESCENT_RANGE.lastYear}`,
  ),
  shown: crescentArg(
    16,
    "The letters of the sources on, from A to E, U (Umm al-Qura) and T (tabular)",
  ),
  month: crescentArg(8, "The month code shown, M01 to M12"),
  ...crescentShape,
});

/**
 * Announced Month Start: a month, the announced day typed for it and for the month before, or a
 * preset id, with one criterion of the reader's own. Every key is the permalink key.
 */
export const showAnnouncedMonthStartInput = z.object({
  preset: presetArg,
  year: crescentArg(
    16,
    `The year of the Islamic calendar, ${CRESCENT_RANGE.firstYear} to ${CRESCENT_RANGE.lastYear}`,
  ),
  month: crescentArg(8, "The month code, M01 to M12"),
  announced: crescentArg(16, "The announced first day of the month, ISO date"),
  before: crescentArg(
    16,
    "The announced first day of the month before, ISO date, only if it was announced",
  ),
  ...crescentShape,
});

/**
 * Ramadan Across Years: a first year and the open page's year, or a preset id, with one criterion
 * of the reader's own. Every key is the permalink key.
 */
export const showRamadanAcrossYearsInput = z.object({
  preset: presetArg,
  firstYear: crescentArg(
    16,
    `The first of the eight years of the Islamic calendar, ${CRESCENT_RANGE.firstYear} to ${CRESCENT_RANGE.lastYear - (YEAR_COUNT - 1)}`,
  ),
  year: crescentArg(16, "The year whose page is shown"),
  ...crescentShape,
});

/**
 * Crescent Threshold Map: a month and a place with one pair of values, or a preset id. Every key is
 * the permalink key.
 */
export const showCrescentThresholdMapInput = z.object({
  preset: presetArg,
  year: crescentArg(
    16,
    `The year of the Islamic calendar, ${CRESCENT_RANGE.firstYear} to ${CRESCENT_RANGE.lastYear}`,
  ),
  month: crescentArg(8, "The month code, M01 to M12"),
  ...crescentShape,
});

/**
 * Lunar Calendars Compared: an optional ISO year and an optional preset id. Every key is the
 * permalink key. The widget judges the year itself, so the schema checks shape only.
 */
export const showLunarCalendarsComparedInput = z.object({
  year: z
    .number()
    .int()
    .min(-271821)
    .max(275760)
    .optional()
    .describe(
      "The ISO year to compare. Send it only when the reader named a year; the tool starts on the reader's current year otherwise.",
    ),
  preset: presetArg,
});

/**
 * Lunar Anniversary Dates: an optional month code, day and first year, and an optional preset id.
 * Every key is the permalink key. Text is passed as typed and the library judges it, so the schema
 * checks shape only.
 */
export const showLunarAnniversaryDatesInput = z.object({
  monthCode: z
    .string()
    .max(8)
    .optional()
    .describe(
      "The lunar month code, such as M08 or the leap month M06L, as the reader gave it. Send it only when the reader named a month.",
    ),
  day: z
    .union([z.number().int().min(1).max(30), z.string().max(8)])
    .optional()
    .describe(
      "The day of the lunar month, as the reader gave it. Send it only when the reader named a day.",
    ),
  year: z
    .union([z.number().int().min(-271821).max(275760), z.string().max(16)])
    .optional()
    .describe(
      "The first of the eight lunar years, as the reader gave it. Send it only when the reader named a year; the tool starts on the reader's current year otherwise.",
    ),
  preset: presetArg,
});

/**
 * Lunar Wall Calendar: an optional ISO date, a switch for the second calendar and an optional
 * preset id. Every key is the permalink key. The date is passed as typed and the library judges
 * it, so the schema checks shape only.
 */
export const showLunarWallCalendarInput = z.object({
  date: z
    .string()
    .max(64)
    .optional()
    .describe(
      "The ISO date, YYYY-MM-DD, whose month to show, as the reader gave it. Send it only when the reader named a date; the tool starts on the reader's current month otherwise.",
    ),
  compare: z
    .boolean()
    .optional()
    .describe(
      "Whether to draw the Chinese date as well and hatch the days the two calendars read differently. Send true when the reader asks how the calendars differ.",
    ),
  preset: presetArg,
});

/**
 * Maya Correlation Split: an optional ISO date or Long Count, two correlation constants and an
 * optional preset id. Every key is the permalink key. Text is passed as typed and the library
 * judges it, so the schema checks shape only.
 */
export const showMayaCorrelationSplitInput = z.object({
  preset: presetArg,
  from: z
    .enum(["date", "long-count"])
    .optional()
    .describe(
      "Whether value is an ISO date or a Maya Long Count. Send it only when the reader named one.",
    ),
  value: z
    .string()
    .max(32)
    .optional()
    .describe(
      "The ISO date or Long Count, as the reader gave it. Send it only when the reader named one.",
    ),
  a: z
    .string()
    .max(16)
    .optional()
    .describe(
      "The first correlation constant, as the reader gave it. Never supply one the reader did not name.",
    ),
  b: z
    .string()
    .max(16)
    .optional()
    .describe(
      "The second correlation constant, as the reader gave it. Never supply one the reader did not name.",
    ),
});

/**
 * Calendar Round Finder: an optional Tzolkʼin and Haabʼ pair, a date and a correlation, and an
 * optional preset id. Every key is the permalink key. Text is passed as typed and the library
 * judges it, so the schema checks shape only.
 */
export const showCalendarRoundFinderInput = z.object({
  tzNumber: z
    .string()
    .max(8)
    .optional()
    .describe(
      "The Tzolkʼin number, as the reader gave it. Send it only when the reader named one.",
    ),
  tzName: z
    .string()
    .max(8)
    .optional()
    .describe(
      "The Tzolkʼin day name by its number in the cycle, as the reader gave it. Send it only when the reader named one.",
    ),
  haabMonth: z
    .string()
    .max(8)
    .optional()
    .describe(
      "The Haabʼ month by its number in the cycle, as the reader gave it. Send it only when the reader named one.",
    ),
  haabDay: z
    .string()
    .max(8)
    .optional()
    .describe(
      "The Haabʼ day of the month, as the reader gave it. Send it only when the reader named one.",
    ),
  onOrBefore: z
    .string()
    .max(32)
    .optional()
    .describe(
      "The ISO date to search back from, as the reader gave it. Send it only when the reader named a date.",
    ),
  correlation: z
    .string()
    .max(16)
    .optional()
    .describe(
      "The correlation constant, as the reader gave it. Never supply one the reader did not name.",
    ),
  preset: presetArg,
});

/**
 * Long Count Odometer: an optional Long Count and correlation, and an optional preset id. Every
 * key is the permalink key. Text is passed as typed and the library judges it, so the schema
 * checks shape only.
 */
export const showLongCountOdometerInput = z.object({
  preset: presetArg,
  longCount: z
    .string()
    .max(32)
    .optional()
    .describe(
      "A Long Count as typed, for example 13.0.0.0.0. The library judges it. Send it only when the reader gave one.",
    ),
  correlation: z
    .string()
    .max(16)
    .optional()
    .describe(
      "The correlation as typed: the Julian Day Number of Long Count 0.0.0.0.0. Never invent one; send it only when the reader named it.",
    ),
});

/**
 * Maya Twin Wheels: an optional end date, correlation and day of the window, and an optional
 * preset id. Every key is the permalink key. Text is passed as typed and the library judges it,
 * so the schema checks shape only.
 */
export const showWinter2033SplitInput = z.object({
  preset: presetArg,
  mode: z
    .enum(["date", "lunar"])
    .optional()
    .describe(
      "date to read one ISO date, lunar to find the ISO date of a lunar date.",
    ),
  date: z
    .string()
    .max(32)
    .optional()
    .describe("The ISO date to read, as the reader gave it."),
  year: z
    .union([z.number().int(), z.string().max(8)])
    .optional()
    .describe("The lunar year: the ISO year in which it begins."),
  monthCode: z
    .string()
    .max(8)
    .optional()
    .describe("The lunar month code, M01 to M12, or with L for a leap month."),
  day: z
    .union([z.number().int(), z.string().max(8)])
    .optional()
    .describe("The lunar day of the month."),
});

/**
 * Rokuyō Day Finder: an optional day name, ISO year, ISO weekday, day to show and preset. Every
 * key is the permalink key. The name is optional so that the tool opens without one; nothing
 * supplies it.
 */
export const showRokuyoDayFinderInput = z.object({
  preset: presetArg,
  rokuyo: z
    .enum(Object.keys(ROKUYO_NAMES) as [string, ...string[]])
    .optional()
    .describe(
      "The rokuyō code, only when the reader named it. Never suggest one.",
    ),
  year: z.number().int().optional().describe("The ISO year."),
  weekday: z
    .number()
    .int()
    .min(1)
    .max(7)
    .optional()
    .describe(
      "ISO weekday, 1 for Monday to 7 for Sunday, only when the reader named one.",
    ),
  date: z.string().max(32).optional().describe("The ISO date of one day."),
});

export const showMayaTwinWheelsInput = z.object({
  end: z
    .string()
    .max(32)
    .optional()
    .describe(
      "The end date of the window, ISO, as the reader gave it. Send it only when the reader named a date; the tool starts on today otherwise.",
    ),
  correlation: z
    .string()
    .max(16)
    .optional()
    .describe(
      "The correlation number, as the reader gave it. Send it only when the reader named one.",
    ),
  day: z
    .number()
    .int()
    .min(0)
    .optional()
    .describe(
      "The day of the window to show, from 0. Send it only when the reader named one.",
    ),
  preset: presetArg,
});

export const showCalendricalBenchInput = z.object({
  start: z
    .string()
    .max(64)
    .optional()
    .describe(
      "The ISO start date, YYYY-MM-DD, as the reader gave it. Send it only when the reader named a date.",
    ),
  op: z
    .enum(BENCH_OPS)
    .optional()
    .describe("add or subtract. Send it only when the reader said which."),
  years: z
    .string()
    .max(16)
    .optional()
    .describe("Years to add or subtract, as typed."),
  months: z
    .string()
    .max(16)
    .optional()
    .describe("Months to add or subtract, as typed."),
  weeks: z
    .string()
    .max(16)
    .optional()
    .describe("Weeks to add or subtract, as typed."),
  days: z
    .string()
    .max(16)
    .optional()
    .describe("Days to add or subtract, as typed."),
  overflow: z
    .enum(BENCH_OVERFLOWS)
    .optional()
    .describe(
      "constrain moves a day that does not exist to the last one; reject gives no date. Send it only when the reader named it.",
    ),
  unit: z
    .enum(BENCH_UNITS)
    .optional()
    .describe(
      "The unit each result is measured back in. Send it only when the reader named one.",
    ),
  locale: localeArg,
  preset: presetArg,
});

export const showRokuyoCalendarInput = z.object({
  date: z
    .string()
    .max(64)
    .optional()
    .describe(
      "An ISO date the reader gave. Send it only when the reader gave one; the tool opens on today otherwise.",
    ),
  preset: presetArg,
});

/**
 * Lunar Birthday: an optional birth date, calendar, first year and locale, and an optional preset
 * id. Every key is the permalink key. The date is passed as typed and the library judges it, so
 * the schema checks shape only.
 */
export const showLunarBirthdayInput = z.object({
  birth: z
    .string()
    .max(64)
    .optional()
    .describe(
      "The ISO birth date, YYYY-MM-DD, as the reader gave it. Send it only when the reader named a date.",
    ),
  calendar: z
    .enum(
      LUNAR_CALENDARS.map((c) => c.id) as [
        LunarCalendarId,
        ...LunarCalendarId[],
      ],
    )
    .optional()
    .describe(
      "The calendar the birthday is kept in: chinese, dangi for the Korean calendar, vietnamese for the Vietnamese calendar, burmese for the Burmese calendar, khmer-lunar, lao-lunar or thai-lunar for the Khmer, Lao or Thai lunar calendar, tibetan for the Tibetan calendar, or mongolian for the Mongolian calendar. Send it only when the reader named one; never guess it from a name or a place.",
    ),
  year: z
    .number()
    .int()
    .min(-271821)
    .max(275760)
    .optional()
    .describe(
      "The first of the eight years to show. Send it only when the reader named a year; the tool starts on the reader's current year otherwise.",
    ),
  locale: z
    .string()
    .min(1)
    .max(35)
    .optional()
    .describe(
      "A BCP 47 locale for the written date, such as zh or ko. Send it only when the reader named a language.",
    ),
  preset: presetArg,
});

/**
 * New Year Inside Tagu: an optional Burmese lunar year and a day counted from M01 1, and an
 * optional preset id. Every key is the permalink key. Text is passed as typed and the library
 * judges it, so the schema checks shape only.
 */
export const showNewYearInsideTaguInput = z.object({
  year: z
    .string()
    .max(16)
    .optional()
    .describe(
      "The Burmese lunar year, as the reader gave it. Send it only when the reader named a year; the tool starts on today's lunar year otherwise.",
    ),
  day: z
    .string()
    .max(16)
    .optional()
    .describe(
      "The cursor day, counted from M01 1 of the year, as the reader gave it. Send it only when the reader named a day.",
    ),
  preset: presetArg,
});

/**
 * Watat Year Map: an optional first year of the window, an optional chosen year, and an
 * optional preset id. Every key is the permalink key. Text is passed as typed and the library
 * judges it, so the schema checks shape only.
 */
export const showWatatYearMapInput = z.object({
  firstYear: z
    .string()
    .max(16)
    .optional()
    .describe(
      "The first Burmese year of the window, as the reader gave it. Send it only when the reader named a starting year.",
    ),
  year: z
    .string()
    .max(16)
    .optional()
    .describe(
      "The chosen Burmese year, as the reader gave it. Send it only when the reader named a year.",
    ),
  preset: presetArg,
});

const lentDateArg = z.object({
  monthCode: z
    .string()
    .max(8)
    .optional()
    .describe("The month code, such as M04 or M03L, as the reader gave it."),
  day: z
    .string()
    .max(8)
    .optional()
    .describe("The day of that month, as the reader gave it."),
});

/**
 * Lent Window Across Years: a first year, a chosen year, two lunar dates (a month code and a day
 * each) and an optional preset id. The dates are given as `start` and `end`, or as the flat
 * permalink keys. Text is passed as typed and the library judges it, so the schema checks shape
 * only.
 */
export const showLentWindowInput = z.object({
  firstYear: z
    .string()
    .max(16)
    .optional()
    .describe(
      "The first of the eight Burmese years, as the reader gave it. Send it only when the reader named a starting year.",
    ),
  year: z
    .string()
    .max(16)
    .optional()
    .describe(
      "The chosen Burmese year, as the reader gave it. Send it only when the reader named a year.",
    ),
  start: lentDateArg
    .optional()
    .describe(
      "The lunar date the window starts on. Send it only when the reader named one.",
    ),
  end: lentDateArg
    .optional()
    .describe(
      "The lunar date the window ends on. Send it only when the reader named one.",
    ),
  startMonth: z.string().max(8).optional(),
  startDay: z.string().max(8).optional(),
  endMonth: z.string().max(8).optional(),
  endDay: z.string().max(8).optional(),
  preset: presetArg,
});

/**
 * Same Lunar Day Every Month: a calendar, a start date as typed, what to do with a month that
 * lacks the number, and an optional preset id.
 */
export const showSameLunarDayInput = z.object({
  calendar: z.enum(["tibetan", "mongolian"]).optional(),
  start: z
    .string()
    .max(32)
    .optional()
    .describe(
      "The ISO date to start from, as the reader gave it. Send it only when the reader named a date.",
    ),
  overflow: z.enum(["constrain", "reject"]).optional(),
  preset: presetArg,
});

/**
 * Holy Day Across Three Calendars: a holy day, an ISO year and an optional preset id; a month code
 * and a day of the month only with `other`. The year is passed as typed and the library judges it.
 */
export const showHolyDayAcrossThreeCalendarsInput = z
  .object({
    day: z
      .enum(["makha", "visakha", "asalha", "other"])
      .optional()
      .describe(
        "The holy day the reader named, or other for a lunar day given by month code and day.",
      ),
    year: z
      .string()
      .max(16)
      .optional()
      .describe(
        "The ISO year, as the reader gave it. Send it only when the reader named a year.",
      ),
    monthCode: z
      .string()
      .max(8)
      .optional()
      .describe("The month code, such as M07L. Only with day other."),
    dayOfMonth: z
      .string()
      .max(8)
      .optional()
      .describe("The day of the lunar month. Only with day other."),
    preset: presetArg,
  })
  .refine(
    (a) =>
      a.day === "other" ||
      (a.monthCode === undefined && a.dayOfMonth === undefined),
    { message: 'Send monthCode and dayOfMonth only with day "other".' },
  );

/**
 * Four Moon Days Planner: a calendar and its lunar year, or a preset id. The year is passed as
 * typed and the library judges it.
 */
export const showFourMoonDaysPlannerInput = z
  .object({
    calendar: z
      .enum(["khmer-lunar", "lao-lunar", "thai-lunar"])
      .optional()
      .describe("The calendar of the country the reader named."),
    year: z
      .string()
      .max(16)
      .optional()
      .describe("The lunar year of that calendar, not an ISO year."),
    preset: presetArg,
  })
  .refine(
    (a) =>
      a.preset !== undefined ||
      (a.calendar !== undefined && a.year !== undefined),
    { message: "Send calendar and year, or a preset." },
  );

/**
 * Buddhist Year Check: an optional ISO date and an optional preset id. Every key is the permalink
 * key. With neither, the widget reads today.
 */
export const showBuddhistYearCheckInput = z.object({
  date: z
    .string()
    .max(32)
    .optional()
    .describe(
      "The ISO date the reader named. Send none when they ask about today.",
    ),
  preset: presetArg,
});

/* The Zoroastrian tools. Every key is the permalink key. */
export const showOneFestivalThreeDatesInput = z.object({
  festival: z
    .string()
    .max(32)
    .optional()
    .describe(
      "navroz, khordad-sal, tirgan, mehergan or zarthosht-diso; other for a day given by month and day.",
    ),
  month: z
    .string()
    .max(8)
    .optional()
    .describe("A month code, M01 to M13, when the reader named a month."),
  day: z
    .union([z.number().int(), z.string().max(8)])
    .optional()
    .describe("The day of that month."),
  year: z
    .union([z.number().int(), z.string().max(8)])
    .optional()
    .describe("The ISO year the reader asked about."),
  preset: presetArg,
});

export const showDaysBeforeNewYearInput = z.object({
  year: z
    .union([z.number().int(), z.string().max(8)])
    .optional()
    .describe("The ISO year the reader asked about."),
  preset: presetArg,
});

export const showBirthdayBySunriseInput = z.object({
  date: z
    .string()
    .max(32)
    .optional()
    .describe("The ISO date of the birth, as the clock showed it."),
  sunrise: z
    .enum(["after", "before"])
    .optional()
    .describe(
      "Whether the birth was after or before sunrise. Ask the reader; never guess it.",
    ),
  first: z
    .union([z.number().int(), z.string().max(8)])
    .optional()
    .describe("The first birthday to show, as its number: 46 is the 46th."),
  overflow: z
    .enum(["constrain", "reject"])
    .optional()
    .describe(
      "For a day a year lacks: constrain uses the last day, reject gives no date.",
    ),
  preset: presetArg,
});

/**
 * Bangla Rule Split: an optional ISO date and an optional preset id. Every key is the permalink
 * key. With neither, the widget reads today.
 */
export const showBanglaRuleSplitInput = z.object({
  date: z
    .string()
    .max(32)
    .optional()
    .describe(
      "The ISO date the reader named. Send none when they ask about today.",
    ),
  preset: presetArg,
});

/**
 * One Day, Three Readings: an optional ISO date and an optional preset id. Every key is the
 * permalink key. With neither, the widget reads today.
 */
export const showOneDayThreeMonthNamesInput = z.object({
  date: z
    .string()
    .max(32)
    .optional()
    .describe(
      "The ISO date the reader named. Send none when they ask about today.",
    ),
  preset: presetArg,
});

/**
 * Bikram Sambat Date Check: a Bikram Sambat year, month and day, or an ISO date, and an optional
 * second ISO date to count the years to. Every key is the permalink key. Text is passed as typed
 * and the library judges it, so the schema checks shape only.
 */
export const showBikramSambatDateCheckInput = z.object({
  year: z
    .union([z.number().int(), z.string().max(8)])
    .optional()
    .describe("The Bikram Sambat year."),
  month: z
    .string()
    .max(8)
    .optional()
    .describe(
      "The Bikram Sambat month as its code, M01 (Vaishakh) to M12 (Chaitra); Poush is M09.",
    ),
  day: z
    .union([z.number().int(), z.string().max(8)])
    .optional()
    .describe("The day of the Bikram Sambat month."),
  date: z
    .string()
    .max(32)
    .optional()
    .describe(
      "An ISO date to read in Bikram Sambat. Send it or year, month and day, never both.",
    ),
  until: z
    .string()
    .max(32)
    .optional()
    .describe(
      "A second ISO date, to count the years to in this calendar. Send it only when the reader asks how long.",
    ),
  preset: presetArg,
});

/**
 * When Each Solar Month Begins: one ISO day, read in five solar calendars with where their months
 * start. Every key is the permalink key.
 */
export const showWhenEachSolarMonthBeginsInput = z.object({
  date: z
    .string()
    .max(32)
    .optional()
    .describe(
      "An ISO date in the month the reader named. Send none when they ask about today.",
    ),
  preset: presetArg,
});

/**
 * India and Nepal, Day by Day: one ISO day, read in the Hindu lunisolar calendar and in Nepal Sambat.
 * Every key is the permalink key.
 */
export const showIndiaAndNepalDayByDayInput = z.object({
  date: z
    .string()
    .max(32)
    .optional()
    .describe(
      `An ISO date from ${NEPAL_SAMBAT_RANGE.first} to ${NEPAL_SAMBAT_RANGE.last}, when the reader named one.`,
    ),
  preset: presetArg,
});

/**
 * Pawukon Cycle Map: the date whose cycle is shown, and up to two week days to mark, each as a
 * week and its day number. Every key is the permalink key; the library judges the date.
 */
export const showPawukonCycleMapInput = z.object({
  date: z
    .string()
    .max(32)
    .optional()
    .describe(
      "An ISO date inside the cycle to show, when the reader named one.",
    ),
  first: z
    .string()
    .max(16)
    .optional()
    .describe(
      "A week day to mark, such as triwara:3 for Kajeng or pancawara:5 for Kliwon.",
    ),
  second: z
    .string()
    .max(16)
    .optional()
    .describe("A second week day; both must fall on a day for it to match."),
  preset: presetArg,
});

export const showGalunganAcrossTheYearsInput = z.object({
  wuku: z
    .number()
    .int()
    .min(1)
    .max(30)
    .optional()
    .describe(
      "The week of the Balinese Pawukon, 1 Sinta to 30 Watugunung. Galungan is 11.",
    ),
  dayOfWeek: z
    .number()
    .int()
    .min(1)
    .max(7)
    .optional()
    .describe(
      "The ISO day of the week, 1 Monday to 7 Sunday. Galungan is 3, Wednesday.",
    ),
  firstYear: z
    .union([z.number(), z.string().max(16)])
    .optional()
    .describe("The first of the eight ISO years, when the reader named one."),
  preset: presetArg,
});

/**
 * Ten Weeks Side by Side: an optional ISO date and an optional preset id. Every key is the
 * permalink key. With neither, the widget reads today.
 */
export const showTenWeeksSideBySideInput = z.object({
  date: z
    .string()
    .max(32)
    .optional()
    .describe(
      "The ISO date the reader named. Send none when they ask about today.",
    ),
  preset: presetArg,
});

/**
 * Balinese Birthday: an ISO birth date, whether the birth was before sunrise, the date to show
 * returns from and an optional preset id. Every key is the permalink key.
 */
export const showBalineseBirthdayInput = z.object({
  birth: z
    .string()
    .max(32)
    .optional()
    .describe(
      "The ISO birth date, only when the reader typed it. Never guess one.",
    ),
  beforeSunrise: z
    .boolean()
    .optional()
    .describe("Whether the reader said the birth was before sunrise."),
  from: z
    .string()
    .max(32)
    .optional()
    .describe(
      "The ISO date to show returns from, when the reader named one. Today otherwise.",
    ),
  preset: presetArg,
});

/**
 * Javanese Month Starts: a Javanese year, the month shown, an announced start the reader typed for
 * one Islamic month, or a preset id, with one crescent rule of the reader's own. Every key is the
 * permalink key.
 */
export const showJavaneseMonthStartsInput = z.object({
  preset: presetArg,
  year: crescentArg(16, "The Javanese year"),
  month: crescentArg(8, "The Javanese month code shown, M01 (Sura) to M12"),
  announced: crescentArg(
    16,
    "The first day of one Islamic month as the reader typed it, ISO date",
  ),
  announcedMonth: crescentArg(
    8,
    "The Javanese month code the typed date belongs to; the month shown if omitted",
  ),
  ...crescentShape,
});

/**
 * The Eight-Year Windu: a Javanese year and an optional preset id.
 * Every key is the permalink key. The library judges the year.
 */
export const showEightYearWinduInput = z.object({
  year: z
    .union([z.number().int(), z.string().max(8)])
    .optional()
    .describe(
      "The Javanese year the reader named. Send none when they ask about this year.",
    ),
  preset: presetArg,
});

/**
 * Weton Wheel: a birth date and whether it was after sunset, or a weekday with a pasaran, the date
 * to search from and an optional preset id. Every key is the permalink key.
 */
export const showWetonWheelInput = z.object({
  birth: z
    .string()
    .max(32)
    .optional()
    .describe(
      "The ISO birth date, only when the reader typed it. Never guess one.",
    ),
  afterSunset: z
    .boolean()
    .optional()
    .describe("Whether the reader said the birth was after sunset."),
  weekday: z
    .number()
    .int()
    .min(1)
    .max(7)
    .optional()
    .describe("The weekday of a weton named by the reader, 1 for Monday."),
  pasaran: z
    .number()
    .int()
    .min(1)
    .max(5)
    .optional()
    .describe(
      "The pasaran of that weton: 1 Legi, 2 Pahing, 3 Pon, 4 Wage, 5 Kliwon.",
    ),
  from: z
    .string()
    .max(32)
    .optional()
    .describe(
      "The ISO date to search from, when the reader named one. Today otherwise.",
    ),
  preset: presetArg,
});

/**
 * One Day, Two Kurup: an ISO date and an optional preset id. Every key is the permalink key.
 */
export const showOneDayTwoKurupInput = z.object({
  date: z
    .string()
    .max(32)
    .optional()
    .describe(
      "The ISO date the reader named. Send none when they ask about today.",
    ),
  preset: presetArg,
});

/**
 * Printed Bangla Date Check: a Bangla date as a paper writes it, the ISO date beside it if there
 * is one, and an optional preset id. Every key is the permalink key. Text is passed as typed and
 * the library judges it, so the schema checks shape only.
 */
export const showPrintedBanglaDateCheckInput = z.object({
  year: z
    .union([z.number().int(), z.string().max(8)])
    .optional()
    .describe("The Bangla year the paper writes."),
  monthCode: z
    .string()
    .max(8)
    .optional()
    .describe(
      `The Bangla month the paper writes, as its code: ${MONTHS.map((m) => monthText(m.code)).join(", ")}.`,
    ),
  day: z
    .union([z.number().int(), z.string().max(8)])
    .optional()
    .describe("The day of the Bangla month the paper writes."),
  date: z
    .string()
    .max(32)
    .optional()
    .describe(
      "The ISO date the paper writes beside the Bangla date. Send none when it writes none.",
    ),
  preset: presetArg,
});

/**
 * Printed Nanakshahi Date Check: a Nanakshahi date as a paper writes it, the ISO date beside it
 * if there is one, and an optional preset id. Every key is the permalink key. Text is passed as
 * typed and the library judges it, so the schema checks shape only.
 */
export const showPrintedNanakshahiDateCheckInput = z.object({
  year: z
    .union([z.number().int(), z.string().max(8)])
    .optional()
    .describe("The Nanakshahi year the paper writes."),
  monthCode: z
    .string()
    .max(8)
    .optional()
    .describe(
      `The Nanakshahi month the paper writes, as its code: ${NANAKSHAHI_MONTHS.map((m) => m.text).join(", ")}.`,
    ),
  day: z
    .union([z.number().int(), z.string().max(8)])
    .optional()
    .describe("The day of the Nanakshahi month the paper writes."),
  date: z
    .string()
    .max(32)
    .optional()
    .describe(
      "The ISO date the paper writes beside the Nanakshahi date. Send none when it writes none.",
    ),
  preset: presetArg,
});

/** What every anniversary tool takes besides its calendar's year and day. */
const anniversaryLaterFields = {
  later: z
    .union([z.number().int(), z.string().max(1)])
    .optional()
    .describe("How many years later to ask about, 1 to 4."),
  overflow: z
    .enum(["constrain", "reject"])
    .optional()
    .describe(
      "What a day the later year lacks becomes: constrain for the month's last day, reject for no date.",
    ),
  preset: presetArg,
};

/**
 * Bangla Anniversary Dates: a Bangla month and day, a first year, and how many years on to ask
 * about. Every key is the permalink key. Text is passed as typed and the library judges it.
 */
export const showBanglaAnniversaryDatesInput = z.object({
  year: z
    .union([z.number().int(), z.string().max(8)])
    .optional()
    .describe("The first Bangla year the reader gave."),
  monthCode: z
    .string()
    .max(8)
    .optional()
    .describe(
      `The Bangla month as its code: ${MONTHS.map((m) => monthText(m.code)).join(", ")}.`,
    ),
  day: z
    .union([z.number().int(), z.string().max(8)])
    .optional()
    .describe("The day of the Bangla month."),
  ...anniversaryLaterFields,
});

/**
 * Where 29 February Goes: a year, or a preset that holds one. Text is passed as typed and the
 * library judges it.
 */
export const showWhere29FebruaryGoesInput = z.object({
  year: z
    .union([z.number().int(), z.string().max(8)])
    .optional()
    .describe("The year the reader gave."),
  preset: presetArg,
});

/**
 * Nanakshahi Dates Across Years: a Nanakshahi month and day, a first year, and how many years on
 * to ask about. Every key is the permalink key. Text is passed as typed and the library judges it.
 */
export const showNanakshahiDatesAcrossYearsInput = z.object({
  year: z
    .union([z.number().int(), z.string().max(8)])
    .optional()
    .describe("The first Nanakshahi year the reader gave."),
  monthCode: z
    .string()
    .max(8)
    .optional()
    .describe(
      `The Nanakshahi month as its code: ${NANAKSHAHI_MONTHS.map((m) => m.text).join(", ")}.`,
    ),
  day: z
    .union([z.number().int(), z.string().max(8)])
    .optional()
    .describe("The day of the Nanakshahi month."),
  ...anniversaryLaterFields,
});

/**
 * Waxing and Waning Dates: a calendar and a day written by its fortnight (year, month code,
 * waxing or waning, fortnight day) or an ISO date, and an optional preset id. Every key is the permalink
 * key. The schema is one object, not a union, so the tool's input schema keeps a root `type:
 * "object"` and a call that carries only a preset is valid; `from` says which fields count. Text
 * is passed as typed and the library judges it, so the schema checks shape only.
 */
export const showWaxingAndWaningDatesInput = z.object({
  calendar: z
    .enum(
      FORTNIGHT_CALENDARS.map((c) => c.id) as [
        FortnightCalendarId,
        ...FortnightCalendarId[],
      ],
    )
    .optional()
    .describe(
      "The calendar: burmese, khmer-lunar, lao-lunar or thai-lunar. Send it only when the reader named one; never guess it from a name or a place.",
    ),
  from: z
    .enum(["fortnight", "iso"])
    .optional()
    .describe(
      "Which way to read: fortnight (year, monthCode, half and fortnightDay give the ISO date) or iso (date gives how the day is written). Send it only when the reader named a direction.",
    ),
  year: z
    .string()
    .max(16)
    .optional()
    .describe(
      "The lunar year of the chosen calendar, as the reader gave it. Send it only when the reader named a year.",
    ),
  monthCode: z
    .string()
    .max(8)
    .optional()
    .describe(
      "The month code, such as M12 or M03L, as the reader gave it. Send it only when the reader named a month.",
    ),
  half: z
    .enum(["waxing", "waning"])
    .optional()
    .describe(
      "waxing or waning. A full moon day is waxing 15 and a new moon day is waning 14 or 15. Send it only when the reader named a half.",
    ),
  fortnightDay: z
    .string()
    .max(8)
    .optional()
    .describe(
      "The day within the half, as the reader gave it. Send it only when the reader named one.",
    ),
  date: z
    .string()
    .max(32)
    .optional()
    .describe(
      "An ISO date, YYYY-MM-DD, to write by its fortnight. Send it only when the reader named a date.",
    ),
  preset: presetArg,
});

/**
 * Losar and Tsagaan Sar: an optional chosen year and an optional preset id. Every key is the
 * permalink key; `from` is the first of the 24 years shown, when a link moved it. Text is passed
 * as typed and the tool judges it, so the schema checks shape only.
 */
export const showLosarAndTsagaanSarInput = z.object({
  year: z
    .string()
    .max(16)
    .optional()
    .describe("The year to open, as the reader gave it. Never default one."),
  from: z
    .string()
    .max(16)
    .optional()
    .describe("The first of the 24 years shown. Send it only when asked."),
  to: z
    .string()
    .max(16)
    .optional()
    .describe(
      "The last year of a span the reader asks about, at most 23 after from.",
    ),
  preset: presetArg
    .optional()
    .describe("same-day, one-day-apart, month-apart or leap-first."),
});

/**
 * The shape of a tool on one printed month: a calendar, a year, a month code and a number for the
 * day, and an optional preset id. Every key is the permalink key. Text is passed as typed and the
 * library judges it, so the schema checks shape only.
 */
const printedMonthInput = (describe: { month: string; day: string }) =>
  z.object({
    calendar: z
      .enum(["tibetan", "mongolian"])
      .optional()
      .describe(
        "tibetan (the Phugpa calendar) or mongolian (New Genden). Send it only when the reader named one.",
      ),
    year: z
      .string()
      .max(16)
      .optional()
      .describe("The year, as the reader gave it. Never default one."),
    month: z.string().max(8).optional().describe(describe.month),
    day: z.string().max(8).optional().describe(describe.day),
    preset: presetArg,
  });

/** Skipped and Repeated Days: `day` is the civil day of the month. */
export const showSkippedAndRepeatedDaysInput = printedMonthInput({
  month:
    "The month code, such as M09 or M06L, as the reader gave it. Never default one.",
  day: "The civil day of the month by count from 1, not the printed number. Send it only when the reader named one.",
});

/** Almanac Year Grid: `month` and `day` are the chosen cell's code and printed number. */
export const showAlmanacYearGridInput = printedMonthInput({
  month:
    "The month code of the chosen cell, such as M09 or M06L, as the reader gave it. Never default one.",
  day: "The printed day number of the chosen cell, 1 to 30. Send it only when the reader named one.",
});

/** Prompt copy, kept beside the schemas so the two cannot drift. */
export const DOX_TOOL_DOCS: {
  name: DoxToolName;
  purpose: string;
  when: string;
  args: string;
}[] = [
  {
    name: "showGlobe",
    purpose:
      "A rotating globe centred on one zone, with live clocks for every zone beside it.",
    when: "the reader asks what time it is somewhere, or where a zone is",
    args: "zone (one IANA id to centre on)",
  },
  {
    name: "showDstInspector",
    purpose:
      "An interactive inspector for a zone's DST transitions in a given year, scrubbable minute by minute.",
    when: "the reader asks what happens to a specific local time across a DST change — a gap or an overlap",
    args: "zone (IANA id), year (1900-2100), preset (gap|overlap|normal|fixed), disambiguation, offset",
  },
  {
    name: "showIntervalVisualizer",
    purpose:
      "Two time intervals on a shared timeline, with their intersection, union, difference and XOR.",
    when: "the reader asks how two time ranges relate — overlap, gaps, combining them",
    args: "aStart, aEnd, bStart, bEnd — ISO date-times. Include a zone when the reader named one (2024-10-27T09:00:00+00:00[Europe/London]); a plain 2024-10-27T09:00:00 is fine when they did not, and is read as UTC.",
  },
  {
    name: "showConverterBench",
    purpose:
      "A converter showing one instant across two zones and every supported format.",
    when: "the reader asks to convert a specific time between two zones, or how it formats",
    args: "value (ISO date-time; a plain 2024-03-15T14:30:00 is read as UTC), from (IANA id), to (IANA id), locale (optional BCP-47 tag)",
  },
  {
    name: "showDwellLedger",
    purpose:
      "A dwell drawn on a zone's real local-day grid: the elapsed hours, and every local calendar day the dwell touched, counted by dwellTime.",
    when: "the reader asks how long something sat somewhere, or how many days a dwell, stay, layover or visit counts",
    args: "entry, exit (ISO date-times; a plain 2024-06-15T23:00:00 is read as wall time in zone), zone (IANA id the days are counted in), compareZone (optional second IANA id, to show the same instants counted elsewhere)",
  },
  {
    name: "showFreeTimeLedger",
    purpose:
      "A container's free time and demurrage drawn on the terminal's real local-day grid: the free days, the expiry, the chargeable days and their dates, counted by freeTimeExpiry and chargeableDays.",
    when: "the reader asks when free time ends, how many days of demurrage or detention are due, which dates are charged, or how the start-day convention or a working-day tariff changes the answer",
    args: "clockStart, clockEnd (ISO date-times; a plain 2024-06-14T15:00:00 is read as wall time in zone), freeDays (whole number), firstDay (eventDay | nextDay: whether the event day is free day one; ask if the reader did not say), basis (calendar | working: how free days are counted), chargeBasis (calendar | working: how days after free time are charged; many tariffs count both in calendar days, and where free time is in working days most charge calendar days after it, some working days only; ask if the reader did not say), zone (the terminal's IANA id), weekend (optional ISO weekday numbers, working basis), holidays (optional ISO dates, working basis), tiers (optional last chargeable-day ordinal of each band)",
  },
  {
    name: "showBillingDeadlines",
    purpose:
      "The deadline chain around a demurrage or detention invoice on a day strip: the last date to issue it, to dispute it and to resolve the dispute, each counted in calendar days by billingTimeline, with every window a number the reader supplies.",
    when: "the reader asks for the last date to issue, dispute or resolve a demurrage or detention invoice, or whether an invoice or dispute date falls on or before such a deadline",
    args: "anchorOn (ISO date the issue window counts from: the last date a charge accrued, or for a re-bill the issuance date of the invoice received), invoiceIssuedOn (optional ISO date), requestReceivedOn (optional ISO date; needs invoiceIssuedOn), issueDays, disputeDays, resolutionDays (whole numbers of calendar days from the reader's tariff or contract; never assume them: ask if the reader did not say), agreedResolutionOn (optional ISO date the parties agreed). Dates only: reduce a date-time to the billing party's local date.",
  },
  {
    name: "showDeliveryScheduler",
    purpose:
      "A multi-leg journey — truck, ship, rail — chained by scheduleDelivery into one ETA, with every handoff an exact instant, each arrival shown in the zone it lands in, and a missed connection shown as null.",
    when: "the reader asks when a multi-leg or multi-modal shipment arrives, or what local time each leg lands at across a DST change or the Date Line",
    args: "legs (1 to 4, in travel order): departure (ISO date-time with an offset or a bracketed zone; required on the first leg; on a later leg only when it has a scheduled departure), duration (ISO 8601 time units such as PT46H or P11D; no months or years), timeZone (IANA id where the leg arrives), dwellAfter (optional handling time at the handoff after the leg), mode (optional tag such as truck, ship or rail). startTimeZone (optional IANA id a zoneless first departure is read in). Never invent a zone: ask if the reader did not name one.",
  },
  {
    name: "showConnectionChecker",
    purpose:
      "One handoff checked by scheduleDelivery: an arriving leg, the handling time at the port (the minimum connect time) and a scheduled onward departure, made or missed, beside the naive check of the times as printed.",
    when: "the reader asks whether cargo or a passenger makes a scheduled onward departure after a handoff with a given handling time",
    args: "inboundDeparture (ISO date-time with an offset or a bracketed zone), inboundDuration (ISO 8601 time units), portZone (IANA id of the handoff), handlingMinutes (whole minutes, 0 to 240; ask if the reader did not say), onwardDeparture (the scheduled departure, with a bracketed zone, e.g. 2024-03-31T14:00:00[Europe/Amsterdam]), onwardDuration and onwardZone (optional)",
  },
  {
    name: "showTimetableReader",
    purpose:
      "A transport timetable's printed local departure times read as exact instants through scheduleDelivery's startTimeZone, marking a time the clock shows twice (the earlier instant) or never (the later instant).",
    when: "the reader asks which instant a printed timetable, schedule or listed service departure time means, such as a service listed at 02:30, especially on a night the clocks change",
    args: "startTimeZone (IANA id the timetable is printed in), departures (1 to 4 wall times as printed, e.g. 2024-10-27T02:30:00, with no offset), offsets (optional, one per departure, to pick a pass), duration (the run time, ISO 8601 time units), timeZone (IANA id where it arrives)",
  },
  {
    name: "showCrossingClock",
    purpose:
      "A crossing — a canal transit, a strait passage, a border queue — timed by crossingTime: the exact elapsed hours, with the entry and exit read on the clock of the zone that administers it.",
    when: "the reader asks how long a crossing, transit or passage between two logged times really took, how long someone who entered at one time and left at another actually spent, or what the entry and exit read on one zone's clock, especially across a DST change",
    args: "entry, exit (ISO date-times; a plain 2024-03-10T00:00 is read as wall time in targetZone), targetZone (IANA id of the clock the crossing is read on)",
  },
  {
    name: "showCutoffStack",
    purpose:
      "A sailing's whole stack of cut-offs, computed by cutoffSchedule against one departure, earliest first, on a day timeline with closed days shaded and each cut-off a weekend or holiday rolled drawn where it landed and where it would have been.",
    when: "the reader asks when each of several deadlines or cut-offs before a sailing, flight or loading closes, or how a weekend or holiday moves them",
    args: "anchor (the event the cut-offs count back from: an instant, Z or an offset such as +02:00, with no zone name after it), timeZone (IANA id of the terminal's clock), cutoffs (1 to 4, each a name, an offset as an ISO 8601 duration such as P2D or PT48H, and an optional atLocalTime such as 17:00), weekend (optional ISO weekday numbers of closed days, 6 and 7 for Saturday and Sunday), holidays (optional ISO dates, up to 5), roll (preceding, following, modifiedPreceding, modifiedFollowing or none; required whenever weekend or holidays are given: there is no default, so ask which way a cut-off on a closed day moves). Never invent a zone.",
  },
  {
    name: "showCutoffRuler",
    purpose:
      'One departure\'s "N days before" read three ways by cutoffAt on one exact-time axis: N calendar days (P2D), N × 24 exact hours (PT48H), and N days before at a fixed local time, with any DST change between them marked.',
    when: "the reader asks whether N days before an event is the same as N × 24 hours before, or where a days-before cut-off lands across a DST change",
    args: "anchor (an instant, Z or an offset such as +02:00, with no zone name after it), timeZone (IANA id of the clock the cut-off is read on), days (whole days, 1 to 7), atLocalTime (the local time of day for the pinned reading, e.g. 17:00)",
  },
  {
    name: "showCutoffCountdown",
    purpose:
      "A cut-off compared with a moment by isPastCutoff and timeToCutoff: the time left, or how late as a negative duration, with the cut-off counted as passed at the deadline itself.",
    when: "the reader asks whether a cut-off, deadline or gate-in that closed has passed at a given time, or how much time is left or how late they are",
    args: "cutoff (a zoned date-time as cutoffAt writes it: an offset, then the zone name in brackets, e.g. 2024-06-12T17:00:00+02:00[Europe/Amsterdam]), now (optional instant, Z or an offset, with no zone name after it; omit it to use the reader's own clock), timeZone (IANA id of the clock both are shown on)",
  },
  {
    name: "showPunctualityBoard",
    purpose:
      "Planned and actual times judged by scheduleDeviation, classifyPunctuality and punctualityRate on one axis, with the tolerance band drawn and draggable: each deviation in exact time, early, on time or late with both edges outside, and the on-time rate.",
    when: "the reader asks whether an arrival or departure was late, early or on time, by how much, or what share of several was on time under a tolerance",
    args: "pairs (1 to 6, each a planned and an actual instant, Z or an offset such as +01:00, with no zone name after it), late (the late tolerance as an ISO 8601 duration such as PT15M or P1D; required: there is no default, so ask for it), early (optional early tolerance; without it an early arrival is on time), compareLate (optional second late tolerance to compare side by side, such as PT120M against PT60M)",
  },
  {
    name: "showEtaDrift",
    purpose:
      "Planned, estimated, requested and actual timestamps of one event plotted by when each was recorded: the best available pick from bestAvailable with its class beside the naive latest-recorded pick, and how far the estimate moved from estimateDrift, against an optional tolerance.",
    when: "the reader asks which of several planned, estimated, requested or actual times to show for an arrival or event, or how far an ETA or estimate moved between revisions",
    args: "events (1 to 6, each a classifier PLN, EST, REQ or ACT, an at time and a recordedAt time, both instants, Z or an offset, with no zone name after it), tolerance (optional ISO 8601 duration such as PT8H; exceedsTolerance is true only when the drift is greater than it)",
  },
  {
    name: "showDepartureBoard",
    purpose:
      "A timetable on a time rail with the arrival as a draggable marker and the minimum connection as a hatched bar: the departure nextDeparture says the arrival can make, beside the naive pick with no connection time, with a service window's end excluded and a link to hand the result to the Delivery Scheduler.",
    when: "the reader asks which departure from a timetable, or from a service every N minutes, an arrival can still make after a connection or boarding time",
    args: "after (the arrival: ISO date-time with an offset or a bracketed zone written with its offset), departures (1 to 6 departures, each with an offset) or headway with from and to (a service every headway, an ISO 8601 duration such as PT20M, from the first departure up to but never at to), minimumConnection (optional ISO 8601 duration such as PT45M), onwardDuration and onwardZone (optional: the next leg's duration and the IANA id of its destination, to hand the result to the Delivery Scheduler). Give either departures or headway, from and to.",
  },
  {
    name: "showZonePlanner",
    purpose:
      "Several zones pinned side by side on one slider: every pinned clock moves together, each says whether it is in daylight saving at that instant, and a clock change that falls inside the shift is named on the zone it affects. A button jumps to the next change among the zones shown.",
    when: "the reader asks what time it is in several places at once, or wants to find or propose a meeting time across zones, or asks which of their zones changes clocks first",
    args: "zones (1 to 8 IANA ids, in the order to show them), time (optional UTC instant ending in Z, such as 2026-03-08T06:45:00Z, that the slider shifts from; omit it to start at now, rounded forward to the next 5 minutes). Never invent a zone.",
  },
  {
    name: "showDtmDecoder",
    purpose:
      "A UN/EDIFACT DTM segment or value decoded against its 2379 format code: classifyEdifactDtmFormat names the kind (date, time, local date-time, date-time with offset, date period or date-time period), the parser of that kind reads it, and the tool shows whether the offset is stated or not, the instant an offsetless value names in each zone the reader chooses, and the value written back by the matching formatter.",
    when: "the reader asks what a UN/EDIFACT DTM segment, value or 2379 format code such as 203, 303 or 718 means, whether it carries an offset, or what instant it names",
    args: "input (a whole DTM segment such as DTM+137:202406151430:203' or the bare value such as 202406151430; at most 64 characters), format (the 2379 format code; needed with a bare value), zone1 to zone4 (optional IANA ids to read an offsetless value in; only zones the reader named: never choose one from a port, a place, a partner or an abbreviation).",
  },
  {
    name: "showX12TimeReader",
    purpose:
      "An X12 date, time and time code read by parseX12DateAndTime, classifyX12TimeCode and x12TimeCodeOffset or x12TimeCodeZone (elements 373, 337 and 623, as AT7, G62 and DTM carry them): whether the offset is stated or not, the instant once a stated offset or a zone the reader picks fixes it, and the date and time written back by formatX12Date and formatX12TimeElement, in the form the time was sent. A DTP value (a 1250 qualifier and an element 1251 value) is classified by classifyX12DateTimePeriodFormat and read by the parser of its kind.",
    when: "the reader asks what an X12 date, time or time code means, what a 623 time code such as ET, LT, UT or 13 states, what instant the date, time and time code of an AT7, G62 or DTM name, or what a DTP value under a 1250 qualifier such as D8, RD8 or DTS means",
    args: "date (element 373 as sent, such as 20240615; leave out when only a time is sent), time (element 337 as sent, such as 1430; leave out when only a date is sent), timeCode (optional element 623 time code such as ET, LT, UT or 13, exactly as sent), zone, zone2, zone3 and zone4 (optional IANA ids to read a local time in; only zones the reader named: never choose one from the time code, a place or a partner), format and value (a DTP value: the 1250 qualifier such as RD8, and the element 1251 value such as 20240615-20240620).",
  },
  {
    name: "showDemurrageClock",
    purpose:
      "A container's events and the four clocks that run between them, each read by demurrageClock: which two events bound demurrage, detention, storage and the merged clock, drawn as half-open bars under one rail of events over the terminal's local days, and a link to count the chosen clock's days in the Free Time Ledger.",
    when: "the reader asks which events a demurrage, detention, storage or combined clock runs between, or how detention differs from demurrage",
    args: "events (1 to 6 of { type, at }: type is one of discharged, available, gatedOut, emptyReturned, emptyReleased, gatedIn, loaded; at is an ISO instant with Z or an offset and no zone name after it: never a bare local time), scope (demurrage | detention | storage | combined), direction (import | export: required, and never guessed from the events; ask if the reader did not say), startEvent (optional, discharged | available: where an import demurrage, storage or combined clock starts), zone (optional IANA id of the terminal, only when the reader named one: it sets the day columns and the local times, and is not an argument of demurrageClock)",
  },
  {
    name: "showBlDateStamp",
    purpose:
      "A moment and the place of an event, and the calendar date bolTimestamp gives for it, the date a bill of lading carries, set against the UTC date and up to three other calendars and drawn as lanes of local days on one time axis, with a slider that moves the moment.",
    when: "the reader asks what date goes on a bill of lading, or why a B/L date differs from a UTC timestamp",
    args: "value (the moment: an ISO instant with Z or an offset and no zone name after it: never a bare local time), event (shippedOnBoard | received | issue: the DCSA fields shippedOnBoardDate, receivedForShipmentDate and issueDate), timeZone (the place of the event as the reader named it: an IANA id or a UTC offset such as +08:00; never guessed from a port or a city), zone2, zone3 and zone4 (optional other calendars to set beside it, each an IANA id or an offset), latest (optional YYYY-MM-DD, the latest date allowed, the reader's own date)",
  },
  {
    name: "showEpcisEventReader",
    purpose:
      "The two required time fields of a GS1 EPCIS 2.0 event, eventTime and eventTimeZoneOffset, read by parseEpcisEvent: whether the offset is stated, the instant, the offset and the local time at the event, the same moment on a UTC day rail and a local day rail with the two dates compared, and the fields written back by formatEpcisEvent, with a link to read the moment as a shipped on board date.",
    when: "the reader asks what a GS1 EPCIS eventTime and eventTimeZoneOffset mean, what local time an EPCIS event happened at, or why an event needs both fields",
    args: "eventTime (as the reader gave it, such as 2024-06-15T23:30:00Z; at most 64 characters), eventTimeZoneOffset (as the reader gave it, such as +02:00; leave it out when the reader gave none: never fill it, and never assume UTC)",
  },
  {
    name: "showJourneySplit",
    purpose:
      "A multi-leg journey's hours sorted two ways on one scale, in the order they happen and gathered into moving and waiting: multimodalETA gives the ETA, the moving time and the waiting time, scheduleDelivery the instant each leg leaves and arrives, and diffUtcAsDuration each wait, split into the handling the reader stated and the wait for a scheduled departure, with a link to open the same legs in the Delivery Scheduler.",
    when: "the reader asks how much of a multi-leg journey is moving and how much is waiting, or what the total transit and dwell of a multimodal move are",
    args: "legs (1 to 4, in travel order): departure (ISO date-time with an offset or a bracketed zone; required on the first leg; on a later leg only when it has a scheduled departure), duration (ISO 8601 time units such as PT46H or P11D; no months or years), timeZone (IANA id where the leg arrives), dwellAfter (optional handling time at the hand-off after the leg), mode (optional tag such as truck, ship or rail). startTimeZone (optional IANA id a zoneless first departure is read in). Never invent a zone: ask if the reader did not name one.",
  },
  {
    name: "showGnssWeekDecoder",
    purpose:
      "Decode a satellite week number and time of week to UTC on every rollover era, read a RINEX navigation-file week, or turn a UTC instant into each counter's week, time of week and era, with each system's offset from UTC.",
    when: "the reader asks what UTC instant a GPS, Galileo, BeiDou, QZSS or NavIC week number and time of week is, about a week rollover or which era a week belongs to, about a RINEX navigation-file week, or about the offset between UTC and a satellite system's time at an instant",
    args: "mode is broadcast, rinex or utc. Pass counter (for example GPS-LNAV), week, timeOfWeekSeconds and either rolloverEra (digits or rolling) or rolloverNotBefore (the date a receiver counts from) as the reader gave them; never pick an era for them. system names a RINEX record's system. utc is an ISO 8601 instant.",
  },
  {
    name: "showSatelliteClockConverter",
    purpose:
      "Show one instant on every satellite clock and on TAI, with each clock's lead over UTC on that date.",
    when: "the reader asks what a GPS, Galileo, BeiDou, QZSS, GLONASS or NavIC clock or TAI reads at an instant, how far a satellite clock is from UTC, or to convert a time-scale string to UTC",
    args: "value exactly as the reader gave it: a UTC instant or a string ending in TAI, GPS, GAL, BDT, QZS, GLO or IRN",
  },
  {
    name: "showGnssRolloverChecker",
    purpose:
      "Check when a receiver whose firmware counts weeks from a build date, or fixes the rollover era, starts reporting wrong dates, for any satellite week counter, with the next wrap of every counter.",
    when: "the reader asks about a GNSS week rollover, whether a receiver is affected, when the next rollover is, or why a receiver reports a date about 19.6 years early",
    args: "counter as named (for example IRN-LNAV); firmwareNotBefore when the reader gives a build or release date, firmwareEra as digits when they give an era; date only when the reader names one",
  },
  {
    name: "showLeapSecondTimeline",
    purpose:
      "Show every leap second UTC has had on a timeline, TAI - UTC at a date, the leap seconds between two dates, and whether a 23:59:60 was really inserted.",
    when: "the reader asks how many leap seconds there are or were between dates, what TAI - UTC was on a date, whether a 23:59:60 timestamp is real, or when leap seconds end",
    args: "date (for TAI - UTC), check (a timestamp to test for a 23:59:60), from and to (the span to count): dates exactly as the reader gave them; send only what they named",
  },
  {
    name: "showElapsedVsClock",
    purpose:
      "Compare the clock difference between two UTC instants with the seconds that really passed, and list the leap seconds between them.",
    when: "the reader asks how many seconds really passed between two UTC times, why a duration across a leap second is a second short, or how to measure elapsed time across 23:59:60",
    args: "start and end: both instants exactly as the reader gave them",
  },
  {
    name: "showStoredTimeAudit",
    purpose:
      "Check stored RFC 9557 strings that carry both an offset and a zone, show whether each still names one instant under this browser's time zone rules, and every reading it allows when it does not",
    when: "Call when the reader asks to audit saved or stored zoned values and what is wrong with them, why a stored zoned time no longer parses or resolves, whether a stored offset still matches its zone, what happens to stored future events after a time zone rule change, or how Temporal's `offset` option reads such a string",
    args: "values: the reader's strings exactly as given, one per line, each with an offset or `Z` and a bracketed zone; never invent or correct one. line: optional, which line to draw",
  },
  {
    name: "showHolidayRuleBuilder",
    purpose:
      "Build a holiday calendar from rules (fixed dates, dates in another calendar, a weekday of a month, days from Easter, listed dates), and show which rule closed which day of a year, with the day a rule is moved from and to.",
    when: "the reader asks how a set of holiday rules becomes closed days, where a holiday moves when it falls on a weekend, or how the order of rules changes the result",
    args: "rules (the reader's rules exactly as given, each with a name and a kind; leave an observance out unless the reader gave one), weekend (ISO weekdays, 1 Monday to 7 Sunday), year, zone. Pass only rules, dates and policies the reader gave. Never supply a place's holidays or its observance policy from memory. A rule moved by its policy closes only its observed day. To close both days, list the rule twice, once with no policy.",
  },
  {
    name: "showObservanceComparator",
    purpose:
      "Compare observance policies side by side: where each of one to three holidays is observed, year by year, under up to four policies the reader gave.",
    when: "the reader asks how a holiday moves when it falls on a weekend, or where two policies disagree on the same date",
    args: "holidays (month and day), years (from and to), weekend (ISO weekdays), policies (the reader's own, as weekday to shift; a comparison needs two, so given one the widget adds a column from its preset and says so, and you say the added column is not the reader's), year (the row to open). Pass only rules, dates and policies the reader gave. Never supply a place's holidays or its observance policy from memory. Policies are the reader's; never name a place's policy.",
  },
  {
    name: "showMovingFeasts",
    purpose:
      "Show Easter Sunday by the Gregorian and the Julian computus in a year, the days around it, and the n-th weekday of a month.",
    when: "the reader asks when Easter falls, how far apart the two Easters are, or which date the third Monday or last Sunday of a month is",
    args: "year; offsets (days from Easter, only ones the reader named, each one of -46, -2, 0, 1, 39, 49 and 50; for any other, say so instead of calling); month, weekday (1 Monday to 7 Sunday) and n (1 to 5, -1 to -5 or last) for a weekday of a month. Pass only rules, dates and policies the reader gave. Never supply a place's holidays or its observance policy from memory.",
  },
  {
    name: "showCanadaClockChange",
    purpose:
      "Check whether a device or server has current time zone data for the clock changes that apply from 2026: a table of four zones' correct offsets beside the reader's browser, a check-mark or cross verdict for the reader's browser with what to do, a command to test the reader's own servers, a card on how gmt finds and repairs saved events, the 2026 and 2027 clock changes, live clocks, a map of the zones with the last and next change for each, and a Did your saved events move? form, pre-filled with an example and run on load, that reads up to 25 pasted saved events and says which are out of date and what to do about each.",
    when: "Call when the reader asks whether their runtime, server or browser still applies an old clock change, whether its time zone data is current, or what a zone's next clock change is",
    args: "zone: optional, one IANA id from the checker's list to pin on the map (never a province or a place name).",
  },
  {
    name: "showDurationParserBench",
    purpose:
      "Read a duration string people write (`2h 30m`, `1.5h`, `3 days`) under GMT's published grammar, and show the ISO 8601 duration, the compact form, the locale words, and why `1m` is a minute and `P1M` a month.",
    when: "the reader asks what a duration string such as `30s`, `1m`, `7d` or `1.5h` means, whether `m` is a minute or a month, how to parse a timeout or config duration, or why writing laytime as `3 days` is not always 72 hours",
    args: "text: the reader's string exactly as given, never corrected; locale: only when the reader names one.",
  },
  {
    name: "showIdTimestampDecoder",
    purpose:
      "Read the creation time inside a UUID (v1, v6, v7), ULID, ObjectId, KSUID or Snowflake ID.",
    when: "Call when the reader asks when an ID was created, what time a UUIDv7 or ULID holds, why two Snowflake IDs decode to different dates, or which epoch an ID format counts from.",
    args: "id: exactly as the reader gave it, never corrected or reformatted. epochMs, shift, timestampBits: only the values the reader gave for a Snowflake layout; never supply a service's layout from memory.",
  },
  {
    name: "showColumnTimestampBridge",
    purpose:
      "Show one instant as a Parquet INT96, an Arrow int64 timestamp and a protobuf Timestamp, and decode stored values back.",
    when: "Call when the reader asks how to convert a timestamp to or from Parquet INT96, Arrow or protobuf, why an Arrow timestamp is off by hours, why protobuf nanos are positive before 1970, or how a protobuf Duration differs.",
    args: "mode (encode | decode; optional, taken from the fields). Encode needs value (an ISO instant or a zoneless wall time); decode needs at least one stored value: julianDay and nanosOfDay (or bytes, 24 hex digits; int96Form record | bytes is optional), int64, seconds and nanos, or durSeconds and durNanos. Never send both value and a stored value. Also unit (second | millisecond | microsecond | nanosecond), zone (the Arrow column's IANA id; leave out for a zoneless column) and duration (ISO, optional). Send values exactly as the reader gave them.",
  },
  {
    name: "showMoroccoClockChange",
    purpose:
      "Check whether a device or server has time zone data 2026c or later, which keeps Morocco and Western Sahara on UTC+00 all year from 20 September 2026: a table of the two zones' correct offsets beside the reader's browser at two moments, a check-mark or cross verdict with what to do, a command to test the reader's own servers, the minimum release of each runtime, the clock changes old and new data disagree about, a card on how gmt finds and repairs saved events, the 2026 and 2027 clock changes, two live clocks, a map of the zones with the last and next change for each, and a Did your saved events move? form, pre-filled with an example and run on load, that reads up to 25 pasted saved events and says which are out of date and what to do about each.",
    when: "Call when the reader asks whether their runtime, server or browser still shows Morocco, Casablanca, El Aaiun or Western Sahara an hour ahead, whether its time zone data has the 2026 Morocco change, or what a Moroccan zone's clock change is",
    args: "zone: optional, one IANA id from the checker's map list to pin (never a country or a place name)",
  },
  {
    name: "showCronInAZone",
    purpose:
      "Show one cron line on the night a zone's clocks change, under both documented rules side by side: what crontab(5) matches and what a running cron daemon does, with the next twelve runs under each.",
    when: "Call when the reader asks whether a cron job runs, runs twice or is skipped when the clocks change, what happens to a `30 2 * * *` job in spring, or how a Kubernetes CronJob or GitHub Actions schedule behaves across a clock change.",
    args: 'line: the cron line exactly as the reader wrote it, never corrected; zone: an IANA id, only when the reader named it; year: required, a whole year from 1900 to 2100; change: the year\'s first ("1") or second ("2") clock change in time order; after: optional instant for the lists. The tool shows both rules and there is no default to pick.',
  },
  {
    name: "showLeapDayBirthday",
    purpose:
      "Show a yearly date with no year, such as a birthday on 29 February, as the stored --MM-DD, how it reads in a locale and the date it falls on in each of eight years, marking the years the library moves it and showing two alternatives beside its answer: the year pasted onto the string, and a 1 March policy.",
    when: "Call when the reader asks what happens to a 29 February birthday or anniversary in a year with no 29 February, how to store a birthday or another date that repeats every year, or how a month-day differs from a date. Pass only the date the reader gave; never infer a birth date or a locale from a name or a place.",
    args: "value: required, the date exactly as the reader gave it (--MM-DD, MM-DD, a date or a date-time); year: optional whole year, the first of eight, only when the reader named one; locale: optional BCP 47 tag, only when the reader named a language.",
  },
  {
    name: "showExpiryCalculator",
    purpose:
      "Show one length of time, such as one year, as the four forms a receiver wants: a cookie Max-Age in seconds, an Expires date, a JWT exp and a signed-URL time, from a date or from now, with a table of the next twelve monthly starts that shows when a hard-coded number of seconds is wrong.",
    when: "Call when the reader asks how many seconds a Max-Age or token lifetime is, what exp or Expires to set for a length of time, or why a hard-coded 31536000 is wrong. Pass only the length and the start the reader gave; none means now.",
    args: "amount: required, a whole number; unit: required, one of years, months, weeks, days, hours, minutes; start: optional UTC instant, only when the reader named one (none means now, and a negative amount needs a start).",
  },
  {
    name: "showDatabaseTimestampReader",
    purpose:
      "Read a date or time value a database driver returned, and name the gmt call for it.",
    when: "Call when the reader pastes a value from PostgreSQL, MySQL, SQL Server, Oracle, SQLite, MongoDB, DynamoDB, Redis, Couchbase, Cassandra, ScyllaDB or Neo4j and asks what it means or which gmt function reads it. Pass only a form the reader's database and type select; never infer the session time zone from a place, a server or a vendor default. For an id (UUID, ObjectId, timeuuid), use showIdTimestampDecoder instead.",
    args: "form: required, the id of the form the reader's database and type select; value, and value2 or value3 when the form has more fields: exactly as the reader gave them, never trimmed or corrected; zone: only for MySQL TIMESTAMP, and only when the reader named the session time zone.",
  },
  {
    name: "showTai64nLogReader",
    purpose:
      "Read TAI64, TAI64N and TAI64NA labels from daemontools, multilog or s6 logs as UTC instants, with the TAI reading and TAI minus UTC for each line.",
    when: "Call when the reader pastes or asks about a TAI64 / TAI64N / TAI64NA label or a daemontools, multilog or s6 log line starting with `@4000…`, or asks why such a label reads 37 (or 27) seconds off, or what time a label such as @4000000037c219bf2ef02e94 is. Pass the lines exactly as given.",
    args: "values: required, the log lines exactly as the reader gave them, one per line, at most 12 lines read; line: optional, the 1-based line to draw; instant: optional UTC instant, only when the reader named one to write as a label.",
  },
  {
    name: "showTerrestrialTimeStack",
    purpose:
      "Show one instant on UTC, TAI, TT and TCG, with TAI − UTC, TT − TAI and TCG − TT as one stack, and how TCG − TT grows over the years.",
    when: "the reader asks about Terrestrial Time (TT) or Geocentric Coordinate Time (TCG), what time argument an ephemeris needs, how far TT is from UTC or TAI, how far TCG has drifted from TT, or to convert a TT or TCG string to UTC",
    args: "value exactly as the reader gave it: a UTC instant or a string ending in TAI, TT or TCG",
  },
  {
    name: "showFixTimestampReader",
    purpose:
      "Read a FIX UTCTimestamp as an instant, the precision its digit count states and whether its second 60 is an inserted leap second, and write one instant at second, millisecond, microsecond, nanosecond and picosecond precision.",
    when: "the reader asks what a FIX message time, UTCTimestamp, SendingTime or TransactTime value means, whether it is valid, how fine its fraction is, whether a second 60 in it is real, or how to write an instant at milli-, micro-, nano- or picosecond precision",
    args: "stamp: optional, the FIX UTCTimestamp exactly as the reader gave it, never trimmed or corrected; instant: optional, an instant with Z or an offset to write at the five precisions, only when the reader gave one.",
  },
  {
    name: "showHl7TimestampReader",
    purpose:
      "An HL7 v2 date-time (a DTM, or a TS with its degree of precision after ^) read by parseHL7: its kind, precision and offset; a value with no offset read in the zones the reader picks with resolveLocal, beside the instant a parser that assumes UTC gets; and the value written back by formatHL7 at each precision.",
    when: "the reader asks what an HL7 v2 DTM or TS value means, what instant an HL7 time with no offset names, what a TS degree of precision such as ^L or ^D does, or how to write an instant as an HL7 DTM",
    args: "value (the HL7 date-time exactly as the reader gave it, such as 20240615103000 or 199904011200^L; at most 64 characters; never corrected, and never given an offset the reader did not send), zone1 to zone4 (optional IANA ids to read a value with no offset in; only zones the reader named: never choose one from a facility, a place, a vendor or an abbreviation, because the value states none).",
  },
  {
    name: "showSsimDateReader",
    purpose:
      "Read an IATA SSIM DDMMMYY date with a window you state, beside the locale pattern parser, and write a date back.",
    when: "Call when the reader asks about SSIM or airline schedule dates such as 01JAN26, a month code read in the wrong language, or which century a two-digit year means in a schedule. Pass only what the reader gave: never a yearWindow they did not state, never a locale inferred from a place, never an upper-cased value.",
    args: 'value: the SSIM text exactly as the reader gave it, at most 16 characters, never trimmed or upper-cased; yearWindow: only when the reader stated one, a first year from 0 to 9900 or "rolling"; locale: a BCP 47 tag, only when the reader named one, passed to the pattern comparison alone; date: an ISO date to write back. Give value or date.',
  },
  {
    name: "showReportTimeResolver",
    purpose:
      "Resolve a METAR, SPECI or TAF time group against a reference you state, and read NOTAM items B) and C) in a window you state.",
    when: "the reader asks about METAR or TAF times such as 302350Z, which month a report belongs to, what NOTAM item B) or C) times mean, or what EST or PERM means in a NOTAM",
    args: 'group: the METAR, SPECI or TAF time group exactly as the reader gave it, at most 16 characters, never trimmed or upper-cased; reference: only when the reader stated one, an instant exactly as given, and never fill in now; itemB, itemC: the NOTAM items exactly as given, at most 16 characters each; yearWindow: only when the reader stated one, a first year from 0 to 9900 or "rolling"; metarPreset, notamPreset: only when the reader named a case.',
  },
  {
    name: "showJulianDayCounter",
    purpose:
      "Write one instant as a two-part Julian Date, a single Julian Date, a Modified Julian Date and seconds since J2000.0 on UTC, TAI, TT or TCG, read each back to UTC, and show where a JD day begins against the MJD day and the calendar day.",
    when: "the reader asks for a Julian Date, Modified Julian Date or seconds since J2000 for a time, which scale a JD is on, why a JD day starts at noon, or to convert a JD or MJD back to UTC",
    args: "value: exactly as the reader gave it, never corrected. read and scale only when the reader named them; never guess a scale.",
  },
  {
    name: "showDoublePrecisionMeter",
    purpose:
      "Measure how far a single Julian Date, a Modified Julian Date and seconds since J2000.0 drift from the instant they encode, against the exact two-part Julian Date, at the reader's year and across 1972 to 9999.",
    when: "the reader asks how precise a Julian Date stored in one number is, why a JD loses microseconds, whether to store JD, MJD or seconds since J2000, or why two-part JDs exist",
    args: "value: exactly as the reader gave it. scale only when the reader named one.",
  },
  {
    name: "showCcsdsTimeCodeDecoder",
    purpose:
      "Read a CCSDS 301.0-B-4 ASCII time code (Code A calendar date or Code B day of year) into an instant, show whether its second 60 is an inserted leap second, and write an instant back as both codes at a chosen number of fraction digits.",
    when: "the reader asks what a CCSDS time code such as 2016-366T23:59:60.5Z means, whether it is Code A or Code B, what day 366 or a second 60 is, why a code was refused, or how an instant is written as a CCSDS ASCII code. Pass only what the reader gave.",
    args: 'code: the time code exactly as the reader gave it, at most 64 characters, never trimmed or upper-cased; instant: an instant to write as both codes, at most 64 characters; digits: "auto" or "0" to "9", only when the reader named a number of fraction digits.',
  },
  {
    name: "showCodeBDayRuler",
    purpose:
      "Show what one CCSDS Code B day of the year number is as a calendar date in two years, with each year's twelve months drawn on one scale, so the shift after the leap day and the missing day 366 in a common year are visible.",
    when: "the reader asks which date a day-of-year number such as day 61 is, why a Code B date moves by a day in a leap year, whether a year has a day 366, or how Code B and Code A dates line up across years",
    args: "year and compareYear: whole years from 1 to 9999, only when the reader named them; day: a whole day number from 1 to 366, only when the reader named one. Never guess a year.",
  },
  {
    name: "showFhirDateChecker",
    purpose:
      "A FHIR R4 date, dateTime or instant value checked by isValidFHIR and FHIR's own published patterns, with the reason each type refuses it; what the value names (a year, month or day as a span of calendar dates, a moment as one instant); and the value written back by formatFHIR at each precision.",
    when: "the reader asks whether a value is a valid FHIR date, dateTime or instant, why a FHIR value such as 2024-06 or 2024-02-30 is or is not accepted, what a FHIR month or year means, whether a FHIR time needs seconds and an offset, or how to write a FHIR value at a coarser precision",
    args: "value (the FHIR value exactly as the reader gave it, such as 2024-06 or 2015-02-07T13:28:17-05:00; at most 64 characters; never corrected, never padded to a day or a midnight, and never given an offset the reader did not send).",
  },
  {
    name: "showSwiftValueDateReader",
    purpose:
      "Reads a SWIFT MT value date (YYMMDD, field 30 or 32A) with parseSwiftDate and shows the century SWIFT's rule gives, or the T50 refusal; writes an ISO date back with formatSwiftDate.",
    when: "the reader asks which year a two-digit SWIFT value date means, why a value date is refused, or how to write a date as YYMMDD for SWIFT",
    args: "value (six digits as sent), date (an ISO date to write)",
  },
  {
    name: "showGtfsTimeReader",
    purpose:
      "Reads a GTFS stop time (such as 25:35:00) with parseGtfsTime and shows the whole days past the service day and the seconds left over that it gives, beside what a clock-time check does with the same text; writes seconds and days back with formatGtfsTime. A line points to the GTFS Service Day Clock for the instant on a date.",
    when: "the reader asks whether a GTFS time such as 25:35:00 or 24:00:00 is valid or still part of the service day, why a stop time past midnight is refused by a clock-time check, how many days past the service day a time is, or how to write a GTFS time back",
    args: "value (a GTFS time exactly as the reader gave it, at most 16 characters, never trimmed or repaired), seconds (the written time less whole days, in seconds, as typed), dayOverflow (whole days past the service day, as typed). Each is a string; give at least one. Never pass a zone or a date.",
  },
  {
    name: "showUsSunshineProtectionAct",
    purpose:
      "Show a map of US time zones as the tz data has them today: which change their clocks and which keep the same time all year. A second view shows each state's adopted position on ending the clock changes, dated, a panel of what the national proposal would do, and one of the other national proposals. Below both: what research and the tz maintainers say about a change, each with its source, and programmatic implications computed from the site build's tz data.",
    when: "Call when the reader asks which US states or zones change their clocks, which keep one time all year, which states want daylight or standard time all year, what would happen if the US stopped changing clocks, or how a change would affect saved times, or what a rule change does to stored instants, zone names, daylight-saving checks or calendar invitations.",
    args: "view: { kind: today, zone?: one IANA id from the page's zone list } or { kind: proposals, state?: a two-letter state or territory code }. Never a place name.",
  },
  {
    name: "showGtfsServiceDayClock",
    purpose:
      "Turns a GTFS service date, stop time and agency_timezone into the instant GTFS means, with gtfsToInstant (noon minus 12 hours of the service day), beside the instant that adding the time to local midnight gives. On a clock-change date the two differ by the size of the change, an hour in most zones, and the day rail marks the change. A date whose noon is skipped or repeated has no anchor and reads NO SIGNAL.",
    when: "the reader asks what instant or local time a GTFS stop time is on a service date, why a feed is off on a clock-change day, whether GTFS times count from midnight, or what 00:00:00 or a time past 24:00:00 means on such a day",
    args: "serviceDate (YYYYMMDD or YYYY-MM-DD as given), time (a GTFS time as given), timeZone (an IANA name or offset as given), or preset. Never resolve an agency or stop to a zone; ask for agency_timezone.",
  },
  {
    name: "showPtpClockConverter",
    purpose:
      "Reads a PTP (IEEE 1588) timestamp, TAI seconds and nanoseconds, with ptpToUtc and the currentUtcOffset the grandmaster announces, beside the same count read with no offset; checks the announced offset against the leap-second table with taiMinusUtc; writes a UTC instant back with utcToPtp.",
    when: "the reader asks what UTC time a PTP or IEEE 1588 timestamp is, how TAI differs from UTC, what currentUtcOffset or a grandmaster's announced offset does, why sensor or device time is 37 seconds off, or how to write a UTC instant as a PTP timestamp",
    args: "seconds (the PTP whole seconds as typed), nanoseconds (as typed), offset (the announced currentUtcOffset in seconds, as typed; there is no default), instant (a UTC instant to write, at most 64 characters, never repaired). Each is a string. To read give seconds, nanoseconds and offset; to write give instant, with offset if known.",
  },
  {
    name: "showGtfsTripBoard",
    purpose:
      "Reads one trip's stop_times.txt rows, with stop_timezone from stops.txt, a service date and agency_timezone, and shows for each stop the instant gtfsToInstant gives, the platform clock's reading of it, the wrong reading you get by passing stop_timezone to gtfsToInstant, and each leg's length. A stop whose clocks and elapsed time disagree is marked, and a date whose noon is skipped has no anchor and reads NO SIGNAL.",
    when: "the reader asks about a whole trip, or whether a stop's stop_timezone differs from the agency's, which stops a wrong zone moves and by how much, how long a leg really takes across a zone border or a clock change, or what a trip's times mean as instants",
    args: "stopTimes (the CSV exactly as given, at most 2,000 characters; it needs a header line naming stop_id, arrival_time and departure_time, and may name stop_timezone), date (YYYYMMDD or YYYY-MM-DD as given), zone (agency_timezone as given), or preset. Never resolve a stop or an agency to a zone; ask for stop_timezone and agency_timezone.",
  },
  {
    name: "showScheduleChecker",
    purpose:
      "Reads an OperatingSchedule pasted as JSON and an interval, and says whether the schedule is refused, closed in the interval or open in it. Shows isValidOperatingSchedule beside operatingIntervals, which gives [] for a closed schedule and for a refused one, and names the parts the library refuses on their own. Open time comes from operatingTimeBetween.",
    when: "the reader asks whether an opening-hours schedule is closed or broken, why a schedule returns no hours, why operatingIntervals returns [], whether isValidOperatingSchedule accepts a schedule, or which part of a schedule is refused",
    args: "schedule (the schedule's JSON exactly as given, at most 8,000 characters), start and end (the interval, as given, never defaulted; ask when missing), or preset. Never repair the JSON or pick a zone.",
  },
  {
    name: "showOpeningHoursBoard",
    purpose:
      "Edits an OperatingSchedule and draws one local week of its open intervals with two instant handles. Reads isOpenAt, nextOpenAt, nextCloseAt, operatingTimeBetween and addOperatingTime for the instants, and operatingIntervals as the bars. A refused schedule shows Schedule refused across every readout, marks the refused rows and links to the Operating Schedule Checker.",
    when: "the reader asks about open hours, when a desk or shop opens or closes, an SLA counted in open hours, open time between two instants, or names isOpenAt, nextOpenAt, nextCloseAt, operatingTimeBetween, addOperatingTime or operatingIntervals",
    args: "schedule (JSON exactly as given, at most 8,000 characters) or preset; from, to, weekOf, duration (open time to add) and within (a horizon), as given; disambiguation. Never default an instant, repair the JSON or pick a zone.",
  },
  {
    name: "showLunarNewYearFinder",
    purpose:
      "Finds the Gregorian date of Chinese New Year and Korean Seollal for a year, with the weekday, the year's leap month and the length of each lunar month, all computed by GMT. Sets the browser's own Temporal beside GMT for that year and can check every year of the slider against it.",
    when: "the reader asks when Chinese New Year, Lunar New Year, Spring Festival or Seollal falls in a year, which year has a leap month, whether a browser's Temporal agrees with GMT on a lunar date, or names the chinese or dangi calendar",
    args: "year (a whole year, as given), calendar (chinese or dangi, as given) or preset. Never default a year the reader did not name.",
  },
  {
    name: "showCalendarConverter",
    purpose:
      "Converts an ISO date to another calendar and shows the string GMT writes, the year, month code, day and era in that calendar, the date as text in a locale, and the date built back from its fields, beside the browser's own Temporal.",
    when: "the reader asks what a date is, or which date it falls on, in the Hebrew, Persian, Islamic, Japanese era, Buddhist, Ethiopic, Chinese, Korean, Vietnamese or Burmese calendar, or asks for a date's month code or era",
    args: "date (an ISO date, as given), calendar (one calendar id, as given), locale or preset. Never supply a calendar the reader did not name.",
  },
  {
    name: "showLunarBirthday",
    purpose:
      "Shows a birthday kept in the Chinese, Korean, Vietnamese, Burmese, Khmer, Lao, Thai, Tibetan or Mongolian calendar across eight years: the exact date, and addDate's constrain and reject answers for a missing leap month or day, all computed by GMT.",
    when: "the reader gives a birth date and asks for a lunar or leap-month birthday, or what adding years does to a missing month or day",
    args: "birth (an ISO date, as given), calendar (chinese, dangi, vietnamese, burmese, khmer-lunar, lao-lunar, thai-lunar, tibetan or mongolian), year (the first of eight), locale or preset. Never guess the calendar, or default a birth date the reader did not name.",
  },
  {
    name: "showCalendricalConverter",
    purpose: `Shows an ISO date in calendars Temporal has no id for (${calendarNames()}): a lane per calendar across its ISO year, and each one's fields, locale text where there is one and date built back, all computed by GMT.`,
    when: "the reader asks which Julian or Revised Julian calendar date a date is, when Orthodox Christmas falls, the Julian 29 February, an Armenian, Baháʼí, Bikram Sambat, Nanakshahi, Vietnamese, Burmese, Khmer, Lao, Thai, Tibetan or Mongolian date (starting from an ISO date), Tết or a leap month, or names a convertDateTo function for one of these",
    args: "date (an ISO date, as given), locale or preset. Never default a date the reader did not name.",
  },
  {
    name: "showCalendricalBench",
    purpose: `Runs one add or subtract sum in plain ISO and in the ${calendarNames()} calendars: each result, how it reads, the difference measured back and whether it differs from ISO, all computed by GMT.`,
    when: "the reader asks about adding a year, a month or days in the Julian calendar, a month end or 29 February, what overflow reject changes, the Armenian year end, the Baháʼí extra days, a Bikram Sambat sum, a Nanakshahi sum, month end or one month after a date, a Vietnamese, Burmese, Khmer, Lao or Thai leap month, a skipped Tibetan or Mongolian day, or names an addDateIn or diffDateAsDurationIn function for one of these",
    args: "start (an ISO date, as given), op, years, months, weeks, days (as typed), overflow, unit, locale or preset. Never default a start date or an amount the reader did not name.",
  },
  {
    name: "showCalendarLagRuler",
    purpose:
      "Shows how many days the Julian and Revised Julian calendars sit from ISO on 1 January of a year, and the ISO days where that lag steps, with a lane per calendar that reads every year from 2000 years either side of the reader's own, all computed by GMT.",
    when: "the reader asks how many days behind ISO the Julian calendar is, why it is 13 days, when the difference becomes 14 days, when the Revised Julian calendar stops matching ISO, or names diffDate against buildDateFromJulianCalendarYear",
    args: "year (as given) or preset. Never default a year the reader did not name.",
  },
  {
    name: "showFixedFeastFinder",
    purpose:
      "Shows where one month code and day land in the Gregorian, Julian and Revised Julian calendars for a chosen year and fifty years either side, including years where it lands twice or not at all.",
    when: "the reader asks which ISO day is Julian Christmas, what 7 January is, whether a feast date moves between calendars, a year with no such day, or names buildDateFromJulianCalendarYear.",
    args: "monthCode, day, year (as given), locale or preset. Never default a month, day or year the reader did not name.",
  },
  {
    name: "showNineteenDayYear",
    purpose:
      "Shows one Baháʼí year as rows of month codes with its extra days marked, a day slider, and for the chosen day its Baháʼí date, its ISO date and the sunset the day starts at, all computed by GMT.",
    when: "the reader asks how the Baháʼí year is built, how many days it has, how long the extra days are, what month code the extra days take, what ISO date a Baháʼí day falls on, or names convertDateToBahaiCalendar or buildDateFromBahaiCalendarYear",
    args: "year, day (the day of the year), locale (as given) or preset. Never default a year or a day the reader did not name.",
  },
  {
    name: "showTwinBirthdaysFinder",
    purpose:
      "Shows the Birth of the Báb and the Birth of Baháʼuʼlláh, two consecutive days, for a chosen Baháʼí year and four years either side on one axis, with a work calendar checked for the day before, both days and the day after, all computed by GMT.",
    when: "the reader asks when the birth of the Báb or of Baháʼuʼlláh falls in a year, or wants a work calendar closed on them, or names birthOfTheBab or birthOfBahaullah. The input is a Baháʼí (Badíʿ) year: the two days of ISO year 2026 are in Baháʼí year 183, and a reader who gives an ISO year goes in isoYear.",
    args: "year (a Baháʼí year), isoYear, weekend (6,7 or 5,6 or 7), locale (as given) or preset. Never default a year or a weekend the reader did not name.",
  },
  {
    name: "showSunsetDaySwitch",
    purpose:
      "Shows which Baháʼí (Badíʿ) day a local moment is in, given the sunset time of that day: a figure of two civil days split at sunset, the day and the date it ends at sunset on, and a comparison with reading the local date alone, all computed by GMT.",
    when: "the reader asks which Baháʼí day a moment is in, whether the Baháʼí day has changed after sunset, or what the Baháʼí date is in the evening, or names isBeforeTime with convertDateToBahaiCalendar. The reader must give the sunset time for their place: ask for it, never supply or guess one.",
    args: "moment (a date, time and zone as given), sunset (HH:MM as given) or preset. Never default a moment or a sunset time the reader did not name; with no sunset the tool opens waiting for one.",
  },
  {
    name: "showLunarCalendarsCompared",
    purpose:
      "Shows the Vietnamese and the Chinese lunar calendars side by side for one ISO year: the day each calendar's New Year falls on, how many days apart they are, each calendar's leap month, the days they read differently, and the nearest years where they differ.",
    when: "the reader asks whether Tết and Chinese New Year are the same day, why the Vietnamese and Chinese calendars differ, which year the New Years fall on different days, or when the two calendars last had different leap months.",
    args: "year (as given) or preset. Never default a year the reader did not name.",
  },
  {
    name: "showLunarAnniversaryDates",
    purpose:
      "Starts from a lunar month and day and shows the ISO date each of the Vietnamese and the Chinese calendars gives it in eight consecutive years, how many days apart the two are, and a year without that day as no date.",
    when: "the reader asks which day a lunar date falls on each year, when the 20th of the eighth lunar month is, a lunar anniversary or death anniversary date, whether a leap month or day 30 exists in a year, or why the two calendars give different days. A question that starts from a birth date stays with showLunarBirthday.",
    args: "monthCode, day, year (as given) or preset. Never default a month, day or year the reader did not name.",
  },
  {
    name: "showLunarWallCalendar",
    purpose:
      "Shows one month as a wall calendar with the Vietnamese lunar date on every day, marks lunar day 1 and day 15, and can add the Chinese date and hatch the days the two calendars read differently.",
    when: "the reader asks what the lunar date is on each day of a month, which day of a month is the new moon or near the full moon, a month of Vietnamese or Chinese lunar dates, or which days of a month the two calendars disagree on. A single date stays with showCalendricalConverter.",
    args: "date (as given), compare or preset. Never default a date the reader did not name.",
  },
  {
    name: "showNewYearInsideTagu",
    purpose:
      "Shows the first two months of a Burmese lunar year as two rows of days, with the days that still print the old year marked, the day the printed year changes, and for a cursor day its lunar year, its printed year (solarYear) and its ISO date, all computed by GMT.",
    when: "the reader asks which Burmese year to store or print for a date, why year and solarYear differ, what year is printed on a day in M01 or M02, when the printed year changes, or names convertDateToBurmeseCalendar, buildDateFromBurmeseCalendarYear or solarYear.",
    args: "year (a lunar year, as given), day (counted from M01 1, as given) or preset. Never default a year or a day the reader did not name.",
  },
  {
    name: "showWatatYearMap",
    purpose:
      "Shows a window of Burmese years as rows of nineteen, each marked common, watat (the extra month) or big watat (the extra month and the extra day), and for a chosen year its month lengths and days in the year, all computed by GMT.",
    when: "the reader asks which Burmese years have the extra month or the extra day, which years are watat or leap, how long a Burmese year is, where the intercalary Waso month falls, or how the leap years run.",
    args: "firstYear (the first year of the window, as given), year (the chosen year, as given) or preset. Never default a year the reader did not name.",
  },
  {
    name: "showWaxingAndWaningDates",
    purpose:
      "Finds the ISO date of a Burmese, Khmer, Lao or Thai day written by its fortnight (month code, waxing or waning, fortnight day, in a lunar year), or writes an ISO date by its fortnight, and draws the month as a waxing row and a waning row with the full and new moon days marked, all computed by GMT.",
    when: "the reader asks which date a Burmese, Khmer, Lao or Thai lunar day like waxing 5 is, which day is a full or new moon, or how a date is written by fortnight, lazan or lagwe.",
    args: "calendar (burmese, khmer-lunar, lao-lunar or thai-lunar), from (fortnight or iso), year, monthCode, half, fortnightDay, date (as given) or preset. Never default one the reader did not name.",
  },
  {
    name: "showLentWindow",
    purpose:
      "Shows the window between two Burmese lunar dates, such as M04 day 15 to M07 day 15, in eight years: the ISO dates move, the length stays, and a year with the extra month M03L reads M04 as month 5. All computed by GMT.",
    when: "the reader asks for the dates of Buddhist Lent or Vassa in several years, the Waso or Thadingyut full moon, how long a window between two Burmese dates is, or whether to key a Burmese date by month or monthCode.",
    args: "firstYear, year (as given), start and end (monthCode and day, as given) or preset. Never default a year, month or day the reader did not name.",
  },
  {
    name: "showMayaCorrelationSplit",
    purpose:
      "Shows one ISO date or Maya Long Count read under two correlation constants, with the day shift between the two readings, all computed by GMT.",
    when: "the reader asks how two Maya correlations differ, what ISO date a Long Count is under a correlation, or names convertDateToMayaLongCount or buildDateFromMayaLongCount",
    args: "from (date or long-count), value, a, b (as given) or preset. Never default a correlation or a value the reader did not name.",
  },
  {
    name: "showCalendarRoundFinder",
    purpose:
      "Finds the latest Tzolkʼin, Haabʼ and Calendar Round on or before a date, and shows every date that carries the same pair in one Calendar Round, all computed by GMT.",
    when: "the reader asks when a Tzolkʼin and Haabʼ pair last fell, which date carries a Calendar Round, or names buildDateFromMayaTzolkin, buildDateFromMayaHaab or buildDateFromMayaCalendarRound",
    args: "tzNumber, tzName, haabMonth, haabDay, onOrBefore, correlation (as given) or preset. Never default a pair, a date or a correlation the reader did not name.",
  },
  {
    name: "showLongCountOdometer",
    purpose:
      "Five Maya Long Count drums. Each place steps up or down by the days it is worth, and the library does the arithmetic.",
    when: "a reader asks to add or subtract a baktun, katun, tun, winal or kin, or how places carry",
    args: "preset, longCount, correlation (as given). Never default a Long Count or a correlation the reader did not name.",
  },
  {
    name: "showMayaTwinWheels",
    purpose:
      "Turns the Tzolkʼin and Haabʼ rings across one Calendar Round to show why a pair repeats, all computed by GMT.",
    when: "the reader asks why a Tzolkʼin and Haabʼ pair repeats only every 18,980 days, or how the two Maya cycles turn together",
    args: "end, correlation (as given), day (from 0) or preset. Never default a correlation the reader did not name.",
  },
  {
    name: "showWinter2033Split",
    purpose:
      "Shows one day, or one lunar date, of the Japanese lunisolar calendar under the three resolutions of the 2033 leap month.",
    when: "Use for the date of a Japanese lunar month (kyūreki) or its rokuyō between August 2033 and March 2034, such as the 15th of the 8th month of 2033, or for why Japan has more than one answer.",
    args: "Report all three answers. Never recommend a resolution and never say one is official.",
  },
  {
    name: "showRokuyoDayFinder",
    purpose:
      "Lists the days of one ISO year that have a rokuyō the reader names.",
    when: "the reader wants every taian, butsumetsu, tomobiki, sensho, senbu or shakko day of a year, or those on one weekday",
    args: "Pass rokuyo only when the reader named it; otherwise open the tool without it. Do not suggest a name, a weekday or a date. Never call a day lucky, unlucky, good or bad.",
  },
  {
    name: "showRokuyoCalendar",
    purpose:
      "Shows the rokuyō of every day of one ISO month, under all three resolutions of the 2033 leap-month question.",
    when: "the reader asks for the rokuyō of a date or a month",
    args: "date or preset. Pass only a date the reader gave. Report the name only. Never say that a day is lucky or unlucky. Where the answers differ, report every one with its resolution.",
  },
  {
    name: "showHolyDayAcrossThreeCalendars",
    purpose:
      "Shows the date of Makha, Visakha, Asalha or another lunar day of one year in Cambodia (Khmer calendar), Laos (Lao) and Thailand (Thai), with the days between them, all computed by GMT. An answer names all three countries and says: Each country announces its own holy days. This is not an official calendar.",
    when: "the reader asks when Makha, Visakha, Asalha, Meak Bochea, Visak Bochea, Makha Bucha, Visakha Bucha or Asalha Bucha is in Cambodia, Laos or Thailand, or whether they share the date. Never pick a country from a name or a place.",
    args: "day (makha, visakha, asalha or other), year (the ISO year, as given) or preset; monthCode and dayOfMonth only with day other. Never default a day or a year the reader did not name.",
  },
  {
    name: "showFourMoonDaysPlanner",
    purpose:
      "Lists the waxing 8, full moon, waning 8 and last day of every month of one Khmer, Lao or Thai lunar year as ISO dates, all computed by GMT. An answer says: Each country announces its own holy days. This is not an official calendar.",
    when: "the reader asks for the full moon, half moon or four moon days of a Khmer, Lao or Thai lunar year. A question that names no country is answered by asking which one.",
    args: "calendar (khmer-lunar, lao-lunar or thai-lunar) and year, the lunar year, or preset. A Khmer year number is one more than the Thai or Lao number for the same days. Never default a calendar or a year the reader did not name.",
  },
  {
    name: "showBuddhistYearCheck",
    purpose:
      "Reads the Buddhist year number of one day in Cambodia (Khmer lunar calendar), Laos (Lao lunar calendar) and Thailand (Thai lunar calendar) and in the software calendar id buddhist, all computed by GMT. Cambodia's number changes the day after the full moon of the sixth month, Laos's at the mid-April solar New Year, Thailand's on 1 January. An answer states the country beside each number.",
    when: "the reader asks which Buddhist year a day or today is in Cambodia, Laos or Thailand, or why two Buddhist year numbers differ.",
    args: "date (ISO) when the reader named a day, or preset. With neither the tool reads today.",
  },
  {
    name: "showSameLunarDay",
    purpose:
      "Adds one to twelve months to a Tibetan or Mongolian lunar date and shows where each lands: the day number kept, printed twice, or skipped and moved, all computed by GMT.",
    when: "the reader keeps the same Tibetan or Mongolian lunar day every month (such as day 10 or day 25), asks for those dates across a year, or what happens in a month that skips or repeats the number.",
    args: "calendar, start (an ISO date, as given), overflow (only when the reader wants a month without the number refused) or preset. Never default a date or a calendar the reader did not name.",
  },
  {
    name: "showSkippedAndRepeatedDays",
    purpose:
      "Shows which day numbers a Tibetan or Mongolian lunar month leaves out or prints twice, and the date of each, with the numbers 1 to 30 drawn against the month's civil days, all computed by GMT.",
    when: "the reader asks why a Tibetan or Mongolian lunar day number does not exist or appears twice, which date a day number of a month is, or which numbers a month skips.",
    args: "calendar, year, month (a code), day (civil day by count) as given, or preset. Never default a calendar, year or month the reader did not name.",
  },
  {
    name: "showLosarAndTsagaanSar",
    purpose:
      "Shows in which years Losar (the Tibetan Phugpa calendar) and Tsagaan Sar (the Mongolian New Genden calendar) fall on different days and how far apart, 24 years at a time, all computed by GMT.",
    when: "the reader asks whether Losar and Tsagaan Sar are the same day, how far apart they are in a year, or in which years they differ.",
    args: "year (as given) or preset; from and to for a span of at most 24 years. Never default a year the reader did not name.",
  },
  {
    name: "showAlmanacYearGrid",
    purpose:
      "Shows a whole Tibetan or Mongolian lunar year as one grid of months by numbers 1 to 30, with every skipped and twice-printed number marked and the year's totals, all computed by GMT.",
    when: "the reader asks how many lunar numbers a Tibetan or Mongolian year skips or prints twice, which month is its leap month and whether it comes before or after its namesake, or to see the whole lunar year.",
    args: "calendar, year, month (a code) and day (the printed number) as given, or preset. Never default a calendar or a year the reader did not name.",
  },
  {
    name: "showBanglaRuleSplit",
    purpose:
      "Reads one ISO day in Bangladesh's Bangla calendar under all three of its rules (1988, 1994 and 2019), all computed by GMT, and shows which parts of the ISO year they disagree on.",
    when: "the reader asks for the Bangla date of an ISO day in Bangladesh, or why one day has two Bangla dates there.",
    args: "date (ISO) when the reader named a day, or preset. With neither the tool reads today. Report all three rules. Never choose or recommend a rule.",
  },
  {
    name: "showPrintedBanglaDateCheck",
    purpose:
      "Gives the ISO date of a Bangla date printed on a paper of Bangladesh under each of the calendar's three rules (1988, 1994 and 2019), all computed by GMT, and says which rules give the ISO date printed beside it.",
    when: "the reader has a Bangla date of Bangladesh and asks which ISO date it is, or whether it matches an ISO date written beside it.",
    args: "year, monthCode (M01 to M12) and day as the paper writes them, date (the ISO date beside them, when there is one), or preset. Send only values the reader gave. Report all three rules. Never choose or recommend a rule. Never say that a document is false or wrongly dated.",
  },
  {
    name: "showBanglaAnniversaryDates",
    purpose:
      "Gives the ISO date of one Bangla month and day of Bangladesh in eight Bangla years under each of the calendar's three rules (1988, 1994 and 2019), and what one to four years after the first of them lands on, all computed by GMT.",
    when: "the reader asks on which ISO dates a Bangla day of Bangladesh, such as 1 Boishakh, comes back over several years, or what a year or more after a date in that calendar is.",
    args: "year (the first Bangla year), monthCode (M01 to M12), day, later (1 to 4), overflow (constrain or reject), or preset. Send only values the reader gave. Report all three rules. Never choose or recommend a rule.",
  },
  {
    name: "showCrescentMonthStarts",
    purpose:
      "Shows the twelve month starts of one Islamic year under several crescent-visibility rules, the Umm al-Qura calendar and the tabular calendar side by side, with the gap between them, all computed by GMT.",
    when: "the reader asks why two calendars using a crescent rule begin Ramadan or another month differently, when a month starts under given values, or how crescent rules compare with Umm al-Qura.",
    args: "preset, or year, month (a code) and the reader's own altitude, elongation, frames and place as given. Never assume a rule or a place the reader did not name.",
  },
  {
    name: "showAnnouncedMonthStart",
    purpose:
      "Shows whether an Islamic month's announced first day can replace the computed one under a crescent-visibility rule, and which months then start on another day or run another length, all computed by GMT.",
    when: "the reader says a month, such as Ramadan or Shawwal, was announced or sighted on another day than computed, and asks what that changes or how to pass it.",
    args: "preset, or year, month (a code), announced (ISO date), before (the month before's announced ISO date, only if the reader gave it) and the reader's own values as given. Never invent an announced date.",
  },
  {
    name: "showRamadanAcrossYears",
    purpose:
      "Shows the first and last day of month M09, Ramadan, in eight Islamic years under one crescent-visibility rule, its length and how many days earlier it starts each year, all computed by GMT.",
    when: "the reader asks when Ramadan or M09 falls over several years, how it moves through the ISO year, or which ISO year has it twice.",
    args: "preset, or firstYear (an Islamic year) and the reader's own altitude, elongation, frames and place as given. Never assume a rule or a place the reader did not name.",
  },
  {
    name: "showCrescentThresholdMap",
    purpose:
      "Maps the date one Islamic month starts at one place for every pair of least altitude and least elongation, and shows the date for one pair, all computed by GMT.",
    when: "the reader asks how much the choice of a 3\u00b0 or 5\u00b0 altitude, or a 6.4\u00b0 or 8\u00b0 elongation, matters for a month, or how far a value can move before the month starts on another day.",
    args: "preset, or year, month (a code) and the reader's own altitude, elongation, frames and place as given. Never assume a rule or a place the reader did not name. An edge on the map is not a measurement of the Moon that evening.",
  },
  {
    name: "showOneDayThreeMonthNames",
    purpose:
      "Reads one ISO day in the Hindu lunisolar calendar three ways (Shaka year with months ending at the new moon, Vikram year with months ending at the full moon, Vikram year from Kartika), all computed by GMT, and shows where the month name and the year number differ.",
    when: "the reader asks what month or year a day is in the Hindu lunisolar calendar, or why two almanacs give different months or years for the same day.",
    args: "date (ISO) when the reader named a day, or preset. With neither the tool reads today. Report all three readings. Never choose or recommend one.",
  },
  {
    name: "showBikramSambatDateCheck",
    purpose:
      "Turns a Bikram Sambat date into an ISO date or back, with how long each month of that year is and what the answer rests on, all computed by GMT.",
    when: "the reader has a Bikram Sambat (BS, Nepali) date, as on a document, asks what a BS date such as one in Poush is in the Gregorian calendar, or asks what an ISO date is in Bikram Sambat.",
    args: "year, month (code) and day, or date (ISO), never both; until (ISO) to count years; or preset. A predicted date must be called a prediction.",
  },
  {
    name: "showWhenEachSolarMonthBegins",
    purpose:
      "Reads one ISO day in five solar calendars (Bengali of West Bengal, Bikram Sambat of Nepal, Malayalam, Odia, Tamil) and shows where each calendar's months start in that ISO month and year, all computed by GMT.",
    when: "the reader asks when a solar month starts in India or Nepal, when the Tamil, Bengali, Malayalam, Odia or Nepali month or new year begins, or what one ISO date is in those calendars.",
    args: "date (ISO) when the reader named a day or month, or preset. With neither the tool reads today. A predicted Nepal date must be called a prediction. Never recommend one calendar.",
  },
  {
    name: "showIndiaAndNepalDayByDay",
    purpose: `Reads one civil day in the Hindu lunisolar calendar and in Nepal Sambat, over the whole Nepal Sambat month, and finds every day from ${NEPAL_SAMBAT_RANGE.first} to ${NEPAL_SAMBAT_RANGE.last} on which the printed half or lunar day differs, all computed by GMT.`,
    when: "the reader asks whether India and Nepal print the same lunar day or tithi on a date, on which days they differ, or how long a Nepal Sambat year such as 1148 is.",
    args: "date (ISO) if a day was named, or preset; with neither it opens on 2025-12-20. Nepal Sambat 1148 has no length from the library: say why. Call a predicted Nepal day a prediction. Neither calendar is wrong.",
  },
  {
    name: "showOneFestivalThreeDates",
    purpose:
      "Gives the ISO date and weekday a Zoroastrian festival or day has in one ISO year under the Shahenshahi, Kadmi and Fasli calendars, and charts where it falls from 1800 to 2200, all computed by GMT.",
    when: "the reader asks when Navroz, Khordad Sal or another Zoroastrian, Parsi or Iranian community day falls, or why one festival has three dates.",
    args: "festival (or month and day) and year as the reader gave them, or preset. Report all three calendars. Never choose or recommend one, and say that a community may celebrate on another day.",
  },
  {
    name: "showDaysBeforeNewYear",
    purpose:
      "Gives the Gatha days that end a year of the Shahenshahi, Kadmi and Fasli calendars, with the new year after them, for one ISO year, and shows which calendar has a sixth day, all computed by GMT.",
    when: "the reader asks about the Gathas, the five or six days before a Zoroastrian, Parsi or Iranian community new year, month code M13, or whether a Zoroastrian calendar has a leap day.",
    args: "year as the reader gave it, or preset. Report all three calendars. Never choose or recommend one, and say that a community may celebrate on another day.",
  },
  {
    name: "showBirthdayBySunrise",
    purpose:
      "Gives the Zoroastrian date of a birth under the Shahenshahi, Kadmi and Fasli calendars, taking the day before for a birth before sunrise, with eight birthdays of it, all computed by GMT.",
    when: "the reader asks for a Zoroastrian, Parsi or Iranian community birthday, or about a birth at night or before sunrise.",
    args: "date (ISO) and sunrise as the reader gave them, first for a birthday number, or preset. If the reader did not say whether the birth was before or after sunrise, ask; never guess. Report all three calendars and choose none.",
  },
  {
    name: "showPrintedNanakshahiDateCheck",
    purpose:
      "Gives the ISO date of a Nanakshahi date printed on a paper, in the Nanakshahi calendar of 2003, computed by GMT, and says whether that calendar gives the ISO date printed beside it.",
    when: "the reader has a Nanakshahi date, not an ISO date, and asks which ISO date it is, or whether it matches an ISO date written beside it.",
    args: "year, monthCode (M01 to M12) and day as the paper writes them, date (the ISO date beside them, when there is one), or preset. Send only values the reader gave. Say that this is the calendar of 2003 and that another calendar published under the same name since 2010 is not computed. Never give a date in that other calendar. Never say that a document is false or wrongly dated.",
  },
  {
    name: "showNanakshahiDatesAcrossYears",
    purpose:
      "Gives the ISO date and weekday of the same day, such as 1 Chet or 23 Poh, in each of eight years of the Nanakshahi calendar of 2003, and what one to four years later lands on, all computed by GMT.",
    when: "the reader asks on which date or weekday a Nanakshahi day falls in the next few years or over several years, or what a year or more after a Nanakshahi date is.",
    args: "year (the first Nanakshahi year), monthCode (M01 to M12), day, later (1 to 4), overflow (constrain or reject), or preset. Send only values the reader gave. Say that this is the calendar of 2003 and that another calendar published under the same name since 2010 is not computed. Never give a date in that other calendar. Name an observance only when the reader does or a preset holds it.",
  },
  {
    name: "showWhere29FebruaryGoes",
    purpose:
      "Shows which day 29 February of one leap year is in the calendars with solar or fixed-length months that GMT computes, and which days after it each calendar names differently from the year before.",
    when: "the reader asks what 29 February is in several calendars, or what a leap year does to dates in them. For one date in all calendars use the converter; for a birthday on 29 February use the leap-day birthday tool.",
    args: "year, or preset. Send only a year the reader gave. Report every calendar. Never call one a reference.",
  },
  {
    name: "showPawukonCycleMap",
    purpose:
      "Draws one whole cycle of the Balinese Pawukon calendar, 30 wuku by seven weekdays, and marks every day on which up to two chosen week days fall, all read from GMT.",
    when: "the reader asks when Kajeng Kliwon, Tumpek or another Balinese week day falls, how often two Pawukon week days meet, or which wuku a date is in.",
    args: "date (ISO) if a day was named, first and second as week:day such as triwara:3 and pancawara:5, or preset. Never call a day lucky or unlucky.",
  },
  {
    name: "showGalunganAcrossTheYears",
    purpose:
      "Lists every date on which Galungan, or any other wuku and weekday of the Balinese Pawukon, falls in eight ISO years, as a calendar of months with a row a year, all read from GMT.",
    when: "the reader asks when Galungan, Kuningan, Saraswati, Pagerwesi or Tumpek Landep falls in coming years, or how often a Pawukon day falls in a year.",
    args: "wuku (1 to 30) and dayOfWeek (ISO, 1 to 7) for a named day, firstYear if a year was named, or preset. Never call a day lucky or unlucky.",
  },
  {
    name: "showTenWeeksSideBySide",
    purpose:
      "Draws two weeks of the Balinese Pawukon calendar with a row for each of its ten weeks, of one to ten days, and names all ten values of one day, all read from GMT.",
    when: "the reader asks for a date in the Balinese calendar, its names in the ten weeks, or why one week holds a number for several days.",
    args: "date (ISO) if a day was named, or preset. Never call a day lucky or unlucky.",
  },
  {
    name: "showBalineseBirthday",
    purpose:
      "Lists the next four returns of a person's Balinese birthday, the same day of the 210-day Pawukon, beside their calendar birthdays in the same stretch, all read from GMT. It does not work out sunrise.",
    when: "the reader asks when a Balinese birthday or otonan comes round, or which Pawukon day a birth date is.",
    args: "birth (ISO) only if the reader typed it, beforeSunrise, from, or preset. Never call a day lucky or unlucky.",
  },
  {
    name: "showJavaneseMonthStarts",
    purpose:
      "Shows the first day of each month of one Javanese year by the Asapon count, the Aboge count and an Islamic crescent rule, and what a start the reader types for one Islamic month moves, all computed by GMT.",
    when: "the reader asks which day a Javanese month such as Pasa or Sawal 1959 begins on by either count and a crescent rule, or what an announced start of an Islamic month moves.",
    args: "preset, or year (Javanese), month (a code), announced (ISO date, only if the reader gave one), announcedMonth and the reader's own values as given. Never invent an announced date. Name both counts and prefer neither.",
  },
  {
    name: "showEightYearWindu",
    purpose:
      "Shows the eight years of a Javanese windu: the weton each begins on under the two counts, Asapon and Aboge, and the months of each year, all read from GMT.",
    when: "the reader asks about a windu, or which weton a Javanese new year falls on.",
    args: "year (Javanese) if one was named, or preset. Name both counts and prefer neither.",
  },
  {
    name: "showWetonWheel",
    purpose:
      "Gives the Javanese weton, a weekday with one of five pasaran, of a birth date or a chosen pair, the dates with it on both sides of a date and the returns to come, all read from GMT. It does not work out sunset.",
    when: "the reader asks for a weton, when a weton such as Tuesday Kliwon comes next, or which pasaran a date has.",
    args: "birth (ISO) only if the reader typed it, afterSunset, or weekday and pasaran, then from, or preset. Never call a day lucky or unlucky.",
  },
  {
    name: "showOneDayTwoKurup",
    purpose:
      "Reads one day under the two counts of the Javanese calendar, Asapon and Aboge, with its weton and the days round it named in both, all read from GMT.",
    when: "the reader asks how Asapon and Aboge date a day, or what a Javanese date is in the other count.",
    args: "date (ISO) if a day was named, or preset. Name both counts and prefer neither.",
  },
];

/**
 * The tools the model is actually offered — which is to say, the ones the
 * client can actually mount.
 *
 * **This is the parity contract, and it exists because the alternative is Dox
 * lying to the reader.** A tool defined above but absent from the widget
 * registry is one the model will happily call and the panel cannot show: the
 * answer promises a DST inspector and the transcript says the widget is not in
 * this build. Offering only what can be mounted makes that unreachable.
 *
 * Every schema above stays defined regardless, so a tool can be added here in
 * one line as its widget lands. `widget-registry.test.ts` asserts this list and
 * the registry's keys are the same set, so the two cannot drift — adding a tool
 * here without registering its widget fails the suite rather than reaching a
 * reader.
 *
 * Every tool is enabled, every one backed by a registered widget.
 */
export const ENABLED_TOOL_NAMES = [
  "showGlobe",
  "showConverterBench",
  "showIntervalVisualizer",
  "showDstInspector",
  "showDwellLedger",
  "showFreeTimeLedger",
  "showBillingDeadlines",
  "showDeliveryScheduler",
  "showConnectionChecker",
  "showTimetableReader",
  "showCrossingClock",
  "showCutoffStack",
  "showCutoffRuler",
  "showCutoffCountdown",
  "showPunctualityBoard",
  "showEtaDrift",
  "showDepartureBoard",
  "showZonePlanner",
  "showDtmDecoder",
  "showX12TimeReader",
  "showDemurrageClock",
  "showBlDateStamp",
  "showEpcisEventReader",
  "showJourneySplit",
  "showGnssWeekDecoder",
  "showSatelliteClockConverter",
  "showGnssRolloverChecker",
  "showLeapSecondTimeline",
  "showElapsedVsClock",
  "showStoredTimeAudit",
  "showHolidayRuleBuilder",
  "showObservanceComparator",
  "showMovingFeasts",
  "showCanadaClockChange",
  "showDurationParserBench",
  "showIdTimestampDecoder",
  "showColumnTimestampBridge",
  "showMoroccoClockChange",
  "showCronInAZone",
  "showLeapDayBirthday",
  "showExpiryCalculator",
  "showDatabaseTimestampReader",
  "showTai64nLogReader",
  "showTerrestrialTimeStack",
  "showFixTimestampReader",
  "showHl7TimestampReader",
  "showSsimDateReader",
  "showReportTimeResolver",
  "showJulianDayCounter",
  "showDoublePrecisionMeter",
  "showCcsdsTimeCodeDecoder",
  "showCodeBDayRuler",
  "showFhirDateChecker",
  "showSwiftValueDateReader",
  "showGtfsTimeReader",
  "showUsSunshineProtectionAct",
  "showGtfsServiceDayClock",
  "showGtfsTripBoard",
  "showPtpClockConverter",
  "showScheduleChecker",
  "showOpeningHoursBoard",
  "showLunarNewYearFinder",
  "showCalendarConverter",
  "showLunarBirthday",
  "showCalendricalConverter",
  "showCalendricalBench",
  "showCalendarLagRuler",
  "showFixedFeastFinder",
  "showNineteenDayYear",
  "showTwinBirthdaysFinder",
  "showSunsetDaySwitch",
  "showLunarCalendarsCompared",
  "showLunarAnniversaryDates",
  "showLunarWallCalendar",
  "showNewYearInsideTagu",
  "showWatatYearMap",
  "showWaxingAndWaningDates",
  "showLentWindow",
  "showMayaCorrelationSplit",
  "showCalendarRoundFinder",
  "showLongCountOdometer",
  "showMayaTwinWheels",
  "showWinter2033Split",
  "showRokuyoDayFinder",
  "showRokuyoCalendar",
  "showHolyDayAcrossThreeCalendars",
  "showFourMoonDaysPlanner",
  "showBuddhistYearCheck",
  "showSameLunarDay",
  "showSkippedAndRepeatedDays",
  "showLosarAndTsagaanSar",
  "showAlmanacYearGrid",
  "showBanglaRuleSplit",
  "showOneDayThreeMonthNames",
  "showPrintedBanglaDateCheck",
  "showBanglaAnniversaryDates",
  "showCrescentMonthStarts",
  "showAnnouncedMonthStart",
  "showRamadanAcrossYears",
  "showCrescentThresholdMap",
  "showBikramSambatDateCheck",
  "showWhenEachSolarMonthBegins",
  "showIndiaAndNepalDayByDay",
  "showOneFestivalThreeDates",
  "showDaysBeforeNewYear",
  "showBirthdayBySunrise",
  "showPrintedNanakshahiDateCheck",
  "showNanakshahiDatesAcrossYears",
  "showWhere29FebruaryGoes",
  "showPawukonCycleMap",
  "showGalunganAcrossTheYears",
  "showTenWeeksSideBySide",
  "showBalineseBirthday",
  "showJavaneseMonthStarts",
  "showEightYearWindu",
  "showWetonWheel",
  "showOneDayTwoKurup",
] as const satisfies readonly DoxToolName[];

/** Prompt copy for the offered tools only. */
export const ENABLED_TOOL_DOCS = DOX_TOOL_DOCS.filter((doc) =>
  (ENABLED_TOOL_NAMES as readonly DoxToolName[]).includes(doc.name),
);
