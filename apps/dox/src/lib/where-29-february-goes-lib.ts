/**
 * The library Where 29 February Goes calls, and its lanes: one per calendar whose months are
 * solar or of fixed length, in the registry's order, then one per Bangla rule. A calendar added
 * to the registry with one of those kinds is a lane with no edit here.
 */
import { CALENDAR_FACTS, type CalendarFactId } from "~/data/calendar-facts";
import { RULE_LABELS } from "~/data/bangla-calendar";
import { loadBanglaLib, type BanglaLib } from "./bangla-lib";
import { banglaDateText, RULES, ruleRow } from "./bangla-reader";
import { CALENDRICAL_CALENDARS } from "./calendrical-calendars";
import type { CalendricalKind } from "./calendrical-kinds";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";
import { readingResult, type Call } from "./calendrical-text";
import { GMT_MODULES } from "./gmt-modules";
import { pickTyped } from "./gmt-pick";
import { literal } from "./literal";
import type { PublishedLimit } from "./published-limit";
import { WidgetLoadError } from "./widget-mount";

type Validate = typeof import("@northguild/gmt/plain/validate");

/** The kinds whose months follow no Moon, so a date can keep its month from year to year. */
const SOLAR_KINDS: ReadonlySet<CalendricalKind> = new Set([
  "gregoryMonth",
  "fixedMonth",
  "solarMonth",
]);

export interface LeapLib {
  calendrical: CalendricalLib;
  bangla: BanglaLib["bangla"];
  isLeapYear: Validate["isLeapYear"];
  isValidDate: Validate["isValidDate"];
  lanes: readonly LeapLane[];
}

/** A calendar's date on one ISO day, as far as this tool reads it. */
export interface LaneDate {
  /** `year monthCode day`, such as `555 M12 18`. */
  text: string;
  year: number;
  monthCode: string;
  day: number;
  daysInMonth: number;
  daysInYear: number;
}

export interface LeapLane {
  id: string;
  label: string;
  published: PublishedLimit | null;
  /** The calendrical module that reads it; none for a Bangla rule. */
  module?: string;
  /** `date` is `null` where the calendar has no date for the day. */
  read(lib: LeapLib, iso: string): { date: LaneDate | null; call: Call };
}

/** What a lane takes from a registry row. */
interface RegistryRow {
  id: string;
  label: string;
  kind: CalendricalKind;
  module: string;
}

const registryLane = ({ id, label, module }: RegistryRow): LeapLane => ({
  id,
  label,
  module,
  published: CALENDAR_FACTS[id as CalendarFactId]?.published ?? null,
  read(lib, iso) {
    const adapters = lib.calendrical.adapters as unknown as Record<
      string,
      CalendricalLib["adapters"][keyof CalendricalLib["adapters"]]
    >;
    const reading = adapters[id]!.read(iso);
    if (reading.kind === "refused") {
      return { date: null, call: { call: reading.call, result: "" } };
    }
    const value = (key: string): string => {
      const field = reading.fields.find((f) => f.key === key);
      if (field === undefined) throw new Error(`${id} reads no ${key}.`);
      return field.value;
    };
    const parts = {
      year: Number(value("year")),
      monthCode: value("monthCode"),
      day: Number(value("day")),
    };
    return {
      date: {
        ...parts,
        text: banglaDateText(parts),
        daysInMonth: Number(value("daysInMonth")),
        daysInYear: Number(value("daysInYear")),
      },
      call: { call: reading.call, result: readingResult(reading.fields) },
    };
  },
});

const banglaLane = (rule: (typeof RULES)[number]): LeapLane => ({
  id: ruleRow(rule),
  label: `Bangla, ${RULE_LABELS[rule]}`,
  published: null,
  read(lib, iso) {
    const date = lib.bangla.convertDateToBanglaCalendar(iso, rule);
    return {
      date: date && { ...date, text: banglaDateText(date) },
      call: {
        call: `convertDateToBanglaCalendar(${literal(iso)}, ${literal(rule)})`,
        result: date,
      },
    };
  },
});

export const lanesOf = (rows: readonly RegistryRow[]): readonly LeapLane[] => [
  ...rows.filter((row) => SOLAR_KINDS.has(row.kind)).map(registryLane),
  ...RULES.map(banglaLane),
];

export const LANES = lanesOf(CALENDRICAL_CALENDARS);

export async function loadLeapLib(): Promise<LeapLib> {
  try {
    const [calendrical, bangla, validate] = await Promise.all([
      loadCalendricalLib(),
      loadBanglaLib(),
      GMT_MODULES["plain/validate"](),
    ]);
    return {
      calendrical,
      bangla: bangla.bangla,
      ...pickTyped<Validate, "isLeapYear" | "isValidDate">(validate, [
        "isLeapYear",
        "isValidDate",
      ]),
      lanes: LANES,
    };
  } catch (cause) {
    throw cause instanceof WidgetLoadError ? cause : new WidgetLoadError(cause);
  }
}
