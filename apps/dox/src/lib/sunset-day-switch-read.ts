/**
 * What the library says about a local moment and a sunset time, for the Sunset Day Switch: which
 * Badíʿ day the moment is in. The library takes a date, never a moment, so this reads the moment
 * apart (`parseDateFromZoned`, `parseTimeFromZoned`, `parseTimeZoneFromZoned`), tests the time of
 * day against the sunset (`isBeforeTime`, `areTimesEqual`), and asks for the Badíʿ date of the
 * local date, or of the next one once the sun has set.
 *
 * The sunset time is the reader's own: the library does not work out sunset, and this module
 * supplies none. Text that is no time is the refusal of the sunset (`isValidTime` is asked first,
 * because `isBeforeTime` answers false for text that is no time, which would read as "after").
 *
 * No DOM. The WebMCP tool calls the same functions as the mount.
 */
import type { CalendricalCall } from "./calendrical-adapter-types";
import type { BahaiLib } from "./bahai-lib";
import { fieldOf, readCall } from "./calendrical-calls";
import { loadBahaiLib } from "./bahai-lib";
import { GMT_MODULES } from "./gmt-modules";
import { pickTyped } from "./gmt-pick";
import { literal } from "./literal";
import type { SunsetState } from "./sunset-day-switch";
import { WidgetLoadError } from "./widget-mount";

type CompareModule = typeof import("@northguild/gmt/plain/compare");
type ValidateModule = typeof import("@northguild/gmt/plain/validate");
type ZonedParseModule = typeof import("@northguild/gmt/zoned/parse");

/** The library the Sunset Day Switch reads with. */
export type SunsetLib = BahaiLib &
  Pick<CompareModule, "isBeforeTime" | "areTimesEqual"> &
  Pick<ValidateModule, "isValidTime"> &
  Pick<
    ZonedParseModule,
    "parseDateFromZoned" | "parseTimeFromZoned" | "parseTimeZoneFromZoned"
  >;

export async function loadSunsetLib(): Promise<SunsetLib> {
  try {
    const [bahai, compare, validate, zoned] = await Promise.all([
      loadBahaiLib(),
      GMT_MODULES["plain/compare"](),
      GMT_MODULES["plain/validate"](),
      GMT_MODULES["zoned/parse"](),
    ]);
    return {
      ...bahai,
      ...pickTyped<CompareModule, "isBeforeTime" | "areTimesEqual">(compare, [
        "isBeforeTime",
        "areTimesEqual",
      ]),
      ...pickTyped<ValidateModule, "isValidTime">(validate, ["isValidTime"]),
      ...pickTyped<
        ZonedParseModule,
        "parseDateFromZoned" | "parseTimeFromZoned" | "parseTimeZoneFromZoned"
      >(zoned, [
        "parseDateFromZoned",
        "parseTimeFromZoned",
        "parseTimeZoneFromZoned",
      ]),
    };
  } catch (cause) {
    throw cause instanceof WidgetLoadError ? cause : new WidgetLoadError(cause);
  }
}

// ---------------------------------------------------------------------------
// Facts
// ---------------------------------------------------------------------------

/** A printed call; the sunset tests answer yes or no beside the library's texts. */
type Call = CalendricalCall<string | boolean>;

/** A moment taken apart: its local date, its local time, its zone, and where it falls in the day. */
export interface Moment {
  localDate: string;
  localTime: string;
  timeZone: string;
  /** Minutes after local midnight, for drawing; read from the library's own `HH:MM:SS`. */
  minutes: number;
}

/** A Badíʿ day as the library reads it, and the ISO date whose daytime it ends at sunset on. */
export interface BadiDay {
  year: number;
  monthCode: string;
  day: number;
  dayOfYear: number;
  /** `183 M15 9`. */
  code: string;
  /** The ISO date the library was asked about. */
  iso: string;
}

/** Where the moment is against the sunset. */
export type Phase = "before" | "at" | "after";

interface Refused {
  kind: "refused";
  /** Which input the library refused. */
  of: "moment" | "sunset";
  calls: readonly Call[];
}

interface Awaiting {
  kind: "awaiting";
  moment: Moment;
  calls: readonly Call[];
}

interface Read {
  kind: "read";
  moment: Moment;
  /** Minutes after local midnight the sunset falls at. */
  sunsetMinutes: number;
  phase: Phase;
  /** The day the moment is in, or `null` when the library has no date for it. */
  shown: BadiDay | null;
  /** The ISO date the shown day ends at sunset on. */
  endsOn: string;
  /** The day after the local date, as the library reads it: the second day on the lane. */
  next: BadiDay | null;
  /** The day the local date alone reads as, or `null` when the library has no date for it. */
  local: BadiDay | null;
  calls: readonly Call[];
}

export type SunsetFacts = Refused | Awaiting | Read;

/** The most lines a reading prints: the moment taken apart (3), the sunset test (3), the local read, the equal-time test, the next date and its read. */
export const MAX_CALL_LINES = 9;

/** `HH:MM[:SS[.fff]]` as minutes after midnight. Text the library has already judged to be a time. */
function minutesOf(time: string): number {
  const [h = "0", m = "0", s = "0"] = time.split(":");
  return Number(h) * 60 + Number(m) + Number(s) / 60;
}

function badiRead(
  lib: BahaiLib,
  iso: string,
): { day: BadiDay | null; call: Call } {
  const read = lib.adapters.bahai.read(iso);
  if (read.kind === "refused") {
    return { day: null, call: { call: read.call, result: "" } };
  }
  const { fields } = read;
  const monthCode = fieldOf(fields, "monthCode");
  const day = Number(fieldOf(fields, "day"));
  const year = Number(fieldOf(fields, "year"));
  return {
    day: {
      year,
      monthCode,
      day,
      dayOfYear: Number(fieldOf(fields, "dayOfYear")),
      code: `${year} ${monthCode} ${day}`,
      iso,
    },
    call: readCall(read),
  };
}

/** Takes the moment apart; `calls` holds the three answers, and `moment` is `null` when any is `""`. */
function takeApart(
  lib: SunsetLib,
  text: string,
): { moment: Moment | null; calls: Call[] } {
  const localDate = lib.parseDateFromZoned(text);
  const localTime = lib.parseTimeFromZoned(text);
  const timeZone = lib.parseTimeZoneFromZoned(text);
  const calls: Call[] = [
    { call: `parseDateFromZoned(${literal(text)})`, result: localDate },
    { call: `parseTimeFromZoned(${literal(text)})`, result: localTime },
    { call: `parseTimeZoneFromZoned(${literal(text)})`, result: timeZone },
  ];
  const whole = localDate !== "" && localTime !== "" && timeZone !== "";
  return {
    moment: whole
      ? { localDate, localTime, timeZone, minutes: minutesOf(localTime) }
      : null,
    calls,
  };
}

/**
 * The reading of `state`. An unreadable moment or sunset is `refused`; a moment with no sunset
 * yet is `awaiting`, which is not a refusal. Exactly at the sunset is the new day: equal times
 * take the branch after sunset, and the seconds of the moment count.
 */
export function sunsetFacts(lib: SunsetLib, state: SunsetState): SunsetFacts {
  const { moment, calls } = takeApart(lib, state.moment);
  if (moment === null) return { kind: "refused", of: "moment", calls };
  const sunset = state.sunset.trim();
  if (sunset === "") return { kind: "awaiting", moment, calls };

  const valid = lib.isValidTime(sunset);
  calls.push({ call: `isValidTime(${literal(sunset)})`, result: valid });
  if (!valid) return { kind: "refused", of: "sunset", calls };

  const before = lib.isBeforeTime(moment.localTime, sunset);
  calls.push({
    call: `isBeforeTime(${literal(moment.localTime)}, ${literal(sunset)})`,
    result: before,
  });
  const sunsetMinutes = minutesOf(sunset);
  const local = badiRead(lib, moment.localDate);
  calls.push(local.call);
  const equal = before ? false : lib.areTimesEqual(moment.localTime, sunset);
  if (!before) {
    calls.push({
      call: `areTimesEqual(${literal(moment.localTime)}, ${literal(sunset)})`,
      result: equal,
    });
  }
  const nextDate = lib.plain.addDate(moment.localDate, { days: 1 });
  calls.push({
    call: `addDate(${literal(moment.localDate)}, ${literal({ days: 1 })})`,
    result: nextDate,
  });
  const next = badiRead(lib, nextDate);
  calls.push(next.call);
  return {
    kind: "read",
    moment,
    sunsetMinutes,
    phase: before ? "before" : equal ? "at" : "after",
    shown: before ? local.day : next.day,
    endsOn: before ? moment.localDate : nextDate,
    local: local.day,
    next: next.day,
    calls,
  };
}

/** Every call the reading made, in order: what the frame and the tools print. */
export const callsOf = (facts: SunsetFacts): readonly Call[] => facts.calls;
